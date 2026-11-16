import React, { useCallback, useEffect, useState } from "react";
import {
  Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, TextField, Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useSelector } from "react-redux";
import { useTranslations } from "@openimis/fe-core";
import { staffGraphql } from "../api";
import { RIGHT_HEALTH_FACILITY_EDIT } from "../constants";

const QUERY = `query($c: String!) {
  empanelmentHfAccess(hfCode: $c) { exists email facilityName mustChangePassword accessChangedAt }
}`;
const GENERATE = `mutation($c: String!, $e: String!, $n: String) {
  generateEmpanelmentHfAccess(hfCode: $c, email: $e, facilityName: $n) { success message email password }
}`;
const RESET = `mutation($c: String!) {
  resetEmpanelmentHfPassword(hfCode: $c) { success message email password }
}`;

/**
 * Contributed to the health facility page (`location.HealthFacility`): the login of the facility on the empanelment
 * portal. Staff who may edit a health facility generate it or reset its password; the password is shown once and is
 * handed to the facility by the staff member (no notification is sent).
 */
export default function HealthFacilityAccessPanel({ edited }) {
  const { formatMessage } = useTranslations("empanelment");
  const rights = useSelector((s) => s.core?.user?.i_user?.rights) || [];
  const canEdit = rights.map(String).includes(String(RIGHT_HEALTH_FACILITY_EDIT));
  const code = edited?.code;
  const exists = !!edited?.uuid && !!code;

  const [access, setAccess] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null); // "generate" | "reset"
  const [email, setEmail] = useState("");
  const [issued, setIssued] = useState(null); // { email, password } shown once
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!exists || !canEdit) return;
    try {
      setError(null);
      setAccess((await staffGraphql(QUERY, { c: code })).empanelmentHfAccess);
    } catch (e) {
      setError(e.message);
    }
  }, [exists, canEdit, code]);

  useEffect(() => {
    load();
  }, [load]);

  if (!exists || !canEdit) return null;

  const close = () => {
    setDialog(null);
    setError(null);
  };

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const data =
        dialog === "generate"
          ? (await staffGraphql(GENERATE, { c: code, e: email, n: edited?.name || "" })).generateEmpanelmentHfAccess
          : (await staffGraphql(RESET, { c: code })).resetEmpanelmentHfPassword;
      if (!data.success) {
        setError(data.message);
        return;
      }
      setDialog(null);
      setCopied(false);
      setIssued({ email: data.email, password: data.password });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(issued.password);
      setCopied(true);
    } catch (e) {
      /* the clipboard can be blocked: the password is shown on screen */
    }
  };

  return (
    <Box mt={2} p={2} component="section">
      <Typography variant="h6" gutterBottom>
        {formatMessage("hfAccess.title")}
      </Typography>
      <Typography variant="body2" color="textSecondary" gutterBottom>
        {formatMessage("hfAccess.hint")}
      </Typography>
      {error && !dialog && <Alert severity="error">{error}</Alert>}
      {access === null && !error && <CircularProgress size={20} />}
      {access && !access.exists && (
        <Grid container alignItems="center" spacing={2}>
          <Grid item>
            <Typography>{formatMessage("hfAccess.none")}</Typography>
          </Grid>
          <Grid item>
            <Button
              variant="contained"
              color="primary"
              onClick={() => {
                setEmail(edited?.email || "");
                setDialog("generate");
              }}
            >
              {formatMessage("hfAccess.generate")}
            </Button>
          </Grid>
        </Grid>
      )}
      {access && access.exists && (
        <Grid container alignItems="center" spacing={2}>
          <Grid item>
            <Typography>
              {formatMessage("hfAccess.loginEmail")}: <b>{access.email}</b>
            </Typography>
            {access.mustChangePassword && (
              <Typography variant="caption" color="textSecondary" component="div">
                {formatMessage("hfAccess.mustChange")}
              </Typography>
            )}
            {access.accessChangedAt && (
              <Typography variant="caption" color="textSecondary" component="div">
                {formatMessage("hfAccess.changedAt")}: {new Date(access.accessChangedAt).toLocaleString()}
              </Typography>
            )}
          </Grid>
          <Grid item>
            <Button variant="outlined" color="primary" onClick={() => setDialog("reset")}>
              {formatMessage("hfAccess.reset")}
            </Button>
          </Grid>
        </Grid>
      )}

      <Dialog open={!!dialog} onClose={busy ? undefined : close} maxWidth="xs" fullWidth>
        <DialogTitle>{dialog && formatMessage(`hfAccess.${dialog}.title`)}</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>{dialog && formatMessage(`hfAccess.${dialog}.message`)}</Typography>
          {dialog === "generate" && (
            <TextField
              fullWidth
              required
              type="email"
              label={formatMessage("hfAccess.email")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              helperText={formatMessage("hfAccess.email.hint")}
            />
          )}
          {error && (
            <Box mt={2}>
              <Alert severity="error">{error}</Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={busy}>
            {formatMessage("hfAccess.cancel")}
          </Button>
          <Button color="primary" variant="contained" onClick={run} disabled={busy || (dialog === "generate" && !email)}>
            {formatMessage("hfAccess.confirm")}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!issued} maxWidth="xs" fullWidth>
        <DialogTitle>{formatMessage("hfAccess.issued.title")}</DialogTitle>
        <DialogContent>
          {issued && issued.password ? (
            <>
              <Alert severity="warning">{formatMessage("hfAccess.issued.once")}</Alert>
              <Box mt={2}>
                <Typography>
                  {formatMessage("hfAccess.loginEmail")}: <b>{issued.email}</b>
                </Typography>
                <Typography component="div">
                  {formatMessage("hfAccess.password")}:{" "}
                  <b style={{ fontFamily: "monospace", fontSize: "1.2em", userSelect: "all" }}>{issued.password}</b>
                </Typography>
              </Box>
              <Box mt={1}>
                <Typography variant="caption" color="textSecondary">
                  {formatMessage("hfAccess.issued.handOver")}
                </Typography>
              </Box>
            </>
          ) : (
            issued && <Alert severity="info">{formatMessage("hfAccess.issued.linked", { email: issued.email })}</Alert>
          )}
        </DialogContent>
        <DialogActions>
          {issued && issued.password && (
            <Button onClick={copy}>{copied ? formatMessage("hfAccess.copied") : formatMessage("hfAccess.copy")}</Button>
          )}
          <Button color="primary" variant="contained" onClick={() => setIssued(null)}>
            {formatMessage("hfAccess.done")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
