import React, { useCallback, useEffect, useState } from "react";
import {
  Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Link, Paper, TextField,
  Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useSelector } from "react-redux";
import { useTranslations, useHistory, useParams } from "@openimis/fe-core";
import { staffGraphql } from "../api";
import { RIGHT_EMPANELMENT_DECIDE, ROUTE_STAFF_APPLICATIONS, ROUTE_STAFF_FACILITIES } from "../constants";

const QUERY = `query($uuid: UUID!) {
  empanelmentApplication(uuid: $uuid) {
    uuid applicationNo applicationType category status name hfCode applicantEmail applicantPhone reviewerRemarks
    provinceName districtName localLevelName ward contactNumber officialEmail focalPersonName focalPersonPhone panNumber
    bankName bankBranchName bankAccountName bankAccountNumber approvedBeds submittedAt
    problems checklist
    documents { uuid typeCode typeName originalName size validUntil extra downloadUrl }
    events { action toStatus reviewerName remarks createdAt }
  }
}`;

const MUTATION = `mutation($uuid: UUID!, $action: String!, $remarks: String) {
  decideEmpanelmentApplication(uuid: $uuid, action: $action, remarks: $remarks) { success message }
}`;

// action -> statuses it is offered in, and whether remarks are required
const ACTIONS = [
  { action: "start_review", from: ["S"], remarks: false, color: "primary" },
  { action: "approve", from: ["U"], remarks: false, color: "primary" },
  { action: "return", from: ["S", "U"], remarks: true },
  { action: "reject", from: ["U"], remarks: true, color: "secondary" },
];

const PROFILE = [
  ["applicantEmail", "staff.applicant"], ["hfCode", "profile.hfCode"], ["provinceName", "profile.province"],
  ["districtName", "profile.district"], ["localLevelName", "profile.localLevel"], ["ward", "profile.ward"],
  ["contactNumber", "profile.contactNumber"], ["officialEmail", "profile.officialEmail"],
  ["focalPersonName", "profile.focalPersonName"], ["focalPersonPhone", "profile.focalPersonPhone"],
  ["panNumber", "profile.panNumber"], ["bankName", "profile.bankName"], ["bankBranchName", "profile.bankBranch"], ["bankAccountName", "profile.bankAccountName"],
  ["bankAccountNumber", "profile.bankAccountNumber"], ["approvedBeds", "profile.approvedBeds"],
];

const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);

export default function StaffApplicationPage() {
  const { uuid } = useParams();
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  const rights = useSelector((s) => s.core?.user?.i_user?.rights) || [];
  const canDecide = rights.includes(RIGHT_EMPANELMENT_DECIDE) || rights.includes(String(RIGHT_EMPANELMENT_DECIDE));
  const [app, setApp] = useState(null);
  const [error, setError] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await staffGraphql(QUERY, { uuid });
      const a = res.empanelmentApplication;
      if (!a) throw new Error("Application not found.");
      setApp({ ...a, problems: parse(a.problems) || [], checklist: parse(a.checklist) || [] });
    } catch (e) {
      setError(e.message);
    }
  }, [uuid]);
  useEffect(() => { load(); }, [load]);

  const decide = async (spec) => {
    setBusy(true);
    setError(null);
    try {
      const res = await staffGraphql(MUTATION, { uuid, action: spec.action, remarks: remarks.trim() || null });
      if (!res.decideEmpanelmentApplication.success) throw new Error(res.decideEmpanelmentApplication.message);
      setDialog(null);
      setRemarks("");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!app) return <Box p={3}>{error ? <Alert severity="error">{error}</Alert> : <CircularProgress />}</Box>;

  const missingRequired = app.checklist.filter((c) => c.required && !c.uploaded);
  return (
    <Box p={2}>
      <Button size="small" onClick={() => history.push(`/${new URLSearchParams(window.location.search).get("back") === "facilities" ? ROUTE_STAFF_FACILITIES : ROUTE_STAFF_APPLICATIONS}`)}>{formatMessage("staff.back")}</Button>
      <Paper style={{ padding: 16, marginTop: 8 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" style={{ gap: 8 }}>
          <Box>
            <Typography variant="h6">{app.name} · {app.applicationNo}</Typography>
            <Typography variant="body2" color="textSecondary">
              {formatMessage(`category.${app.category}`)} · {formatMessage(`type.${app.applicationType}`)}
            </Typography>
          </Box>
          <Chip color="primary" label={formatMessage(`status.${app.status}`)} />
        </Box>
        {error && <Alert severity="error" style={{ marginTop: 8 }}>{error}</Alert>}
        {app.reviewerRemarks && <Alert severity="info" style={{ marginTop: 8 }}>{app.reviewerRemarks}</Alert>}

        {canDecide && (
          <Box mt={2} display="flex" style={{ gap: 8 }} flexWrap="wrap">
            {ACTIONS.filter((a) => a.from.includes(app.status)).map((a) => (
              <Button key={a.action} variant={a.color ? "contained" : "outlined"} color={a.color} disabled={busy}
                onClick={() => (a.remarks ? (setRemarks(""), setDialog(a)) : decide(a))}>
                {formatMessage(`staff.action.${a.action}`)}
              </Button>
            ))}
          </Box>
        )}

        <Typography variant="subtitle1" style={{ marginTop: 24 }}>{formatMessage("staff.profile")}</Typography>
        <Grid container spacing={2}>
          {PROFILE.map(([field, label]) => (
            <Grid item xs={12} sm={4} key={field}>
              <Typography variant="caption" color="textSecondary">{formatMessage(label)}</Typography>
              <Typography variant="body2">{app[field] ?? "-"}</Typography>
            </Grid>
          ))}
        </Grid>

        <Typography variant="subtitle1" style={{ marginTop: 24 }}>{formatMessage("staff.documents")}</Typography>
        {missingRequired.length > 0 && (
          <Alert severity="warning" style={{ marginBottom: 8 }}>
            <b>{formatMessage("staff.missingDocs")}:</b> {missingRequired.map((c) => c.name_en).join("; ")}
          </Alert>
        )}
        {app.documents.map((d) => {
          const extra = parse(d.extra) || {};
          return (
            <Box key={d.uuid} py={1} borderBottom="1px solid #e0e0e0">
              <Typography variant="body2">
                {d.typeName} — <Link href={d.downloadUrl} target="_blank" rel="noopener noreferrer">{d.originalName}</Link>
                {" "}({Math.round(d.size / 1024)} KB)
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {d.validUntil ? `${formatMessage("documents.validUntil")}: ${d.validUntil}` : ""}
                {Object.entries(extra).map(([k, v]) => ` · ${k}: ${v}`).join("")}
              </Typography>
            </Box>
          );
        })}

        <Typography variant="subtitle1" style={{ marginTop: 24 }}>{formatMessage("wizard.history")}</Typography>
        {app.events.map((e, i) => (
          <Typography key={i} variant="body2" color="textSecondary">
            {new Date(e.createdAt).toLocaleString()} · {formatMessage(`status.${e.toStatus}`)}
            {e.reviewerName ? ` · ${e.reviewerName}` : ""}{e.remarks ? ` · ${e.remarks}` : ""}
          </Typography>
        ))}
      </Paper>

      <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth="sm">
        <DialogTitle>{dialog && formatMessage(`staff.action.${dialog.action}`)}</DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth multiline minRows={3} required label={formatMessage("staff.remarks")}
            helperText={formatMessage("staff.remarksRequired")} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)}>{formatMessage("staff.cancel")}</Button>
          <Button color="primary" variant="contained" disabled={busy || !remarks.trim()} onClick={() => decide(dialog)}>
            {formatMessage("staff.confirm")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
