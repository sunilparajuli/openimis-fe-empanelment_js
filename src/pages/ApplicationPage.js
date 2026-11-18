import React, { useCallback, useEffect, useState } from "react";
import { Box, Button, Chip, CircularProgress, Step, StepLabel, Stepper, Typography } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useTranslations, useHistory, useParams } from "@openimis/fe-core";
import PublicLayout from "../components/PublicLayout";
import ProfileStep from "../components/ProfileStep";
import DocumentsStep from "../components/DocumentsStep";
import { api, getSession } from "../api";
import { ROUTE_APPLICATIONS, ROUTE_AUTH } from "../constants";

const PROFILE_KEYS = [
  "name", "province_id", "district_id", "local_level_id", "province_name", "district_name", "local_level_name", "ward",
  "contact_number", "official_email", "focal_person_name", "focal_person_phone", "pan_number", "bank_id",
  "bank_branch_id", "bank_account_name", "bank_account_number", "approved_beds",
];

export default function ApplicationPage() {
  const { uuid } = useParams();
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  const [application, setApplication] = useState(null);
  const [profile, setProfile] = useState({});
  const [step, setStep] = useState(0);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const a = await api(`applications/${uuid}/`);
      setApplication(a);
      setProfile((p) => (Object.keys(p).length ? p : a));
      return a;
    } catch (e) {
      if (e.status === 401) history.replace(`/${ROUTE_AUTH}`);
      else setError(e.message);
      return null;
    }
  }, [uuid, history]);

  useEffect(() => {
    if (!getSession()?.token) history.replace(`/${ROUTE_AUTH}`);
    else load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!application) {
    return (
      <PublicLayout>
        {error ? <Alert severity="error">{error}</Alert> : <CircularProgress />}
      </PublicLayout>
    );
  }

  const light = ["U", "S", "C"].includes(application.application_type);
  const locked = application.locked;
  const steps = ["profile", "documents", "submit"];

  const saveProfile = async () => {
    const body = {};
    (light ? ["name"] : PROFILE_KEYS).forEach((k) => {
      body[k] = profile[k] ?? (["province_id", "district_id", "local_level_id", "approved_beds", "bank_id", "bank_branch_id"].includes(k) ? null : "");
    });
    setBusy(true);
    setError(null);
    try {
      const a = await api(`applications/${uuid}/`, { method: "PATCH", body });
      setApplication(a);
      setMessage(formatMessage("wizard.saved"));
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const next = async () => {
    setMessage(null);
    if (step === 0 && !locked && !(await saveProfile())) return;
    if (step === 1) await load();
    setStep(step + 1);
  };

  const submit = async () => {
    if (!window.confirm(formatMessage("wizard.submitConfirm"))) return;
    setBusy(true);
    setError(null);
    try {
      setApplication(await api(`applications/${uuid}/submit/`, { method: "POST" }));
      setMessage(formatMessage("wizard.submitted"));
    } catch (e) {
      setError(e.message);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const statusAlert = () => {
    const s = application.status;
    if (s === "R") return <Alert severity="warning">{formatMessage("wizard.returned")}</Alert>;
    if (s === "X") return <Alert severity="error">{formatMessage("wizard.rejected")}</Alert>;
    if (s === "A") return <Alert severity="success">{formatMessage("wizard.approved")}</Alert>;
    if (locked) return <Alert severity="info">{formatMessage("wizard.locked")}</Alert>;
    return null;
  };

  return (
    <PublicLayout
      width="lg"
      title={`${formatMessage(`category.${application.category}`)} · ${formatMessage(`type.${application.application_type}`)}`}
      actions={<Button color="inherit" size="small" onClick={() => history.push(`/${ROUTE_APPLICATIONS}`)}>{formatMessage("applications.title")}</Button>}
    >
      <Box mb={2} display="flex" alignItems="center" style={{ gap: 12 }}>
        <Chip color="primary" label={formatMessage(`status.${application.status}`)} />
        {application.application_no && (
          <Typography variant="body2"><b>{formatMessage("wizard.applicationNo")}:</b> {application.application_no}</Typography>
        )}
      </Box>
      {statusAlert()}
      {application.reviewer_remarks && (
        <Alert severity="info" style={{ marginTop: 8 }}><b>{formatMessage("wizard.remarks")}:</b> {application.reviewer_remarks}</Alert>
      )}

      <Box my={3}>
        <Stepper activeStep={step} nonLinear alternativeLabel>
          {steps.map((s, i) => (
            <Step key={s} completed={false}>
              <StepLabel style={{ cursor: "pointer" }} onClick={() => setStep(i)}>{formatMessage(`wizard.step.${s}`)}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Box>

      {error && <Alert severity="error" style={{ marginBottom: 12 }}>{error}</Alert>}
      {message && <Alert severity="success" style={{ marginBottom: 12 }} onClose={() => setMessage(null)}>{message}</Alert>}

      {step === 0 && !locked && application.prefilled && application.prefilled.length > 0 && (
        <Box mb={2}>
          <Alert severity="info">{formatMessage("wizard.prefilled")}</Alert>
        </Box>
      )}
      {step === 0 && (
        <ProfileStep value={profile} light={light} readOnly={locked}
          onChange={(patch) => setProfile((p) => ({ ...p, ...patch }))} />
      )}
      {step === 1 && <DocumentsStep application={application} readOnly={locked} onChanged={load} />}
      {step === 2 && (
        <Box>
          {locked ? (
            <Typography>{formatMessage("wizard.locked")}</Typography>
          ) : application.problems.length === 0 ? (
            <Alert severity="success">{formatMessage("wizard.complete")}</Alert>
          ) : (
            <Alert severity="warning">
              <b>{formatMessage("wizard.missing")}:</b>
              <ul style={{ margin: 0, paddingLeft: 20 }}>{application.problems.map((p) => <li key={p.code}>{p.message}</li>)}</ul>
            </Alert>
          )}
          {application.events.length > 0 && (
            <Box mt={3}>
              <Typography variant="subtitle2">{formatMessage("wizard.history")}</Typography>
              {application.events.map((e, i) => (
                <Typography key={i} variant="body2" color="textSecondary">
                  {new Date(e.created_at).toLocaleString()} · {formatMessage(`status.${e.to_status}`)}{e.remarks ? ` · ${e.remarks}` : ""}
                </Typography>
              ))}
            </Box>
          )}
        </Box>
      )}

      <Box mt={4} display="flex" justifyContent="space-between">
        <Button disabled={step === 0} onClick={() => setStep(step - 1)}>{formatMessage("wizard.back")}</Button>
        <Box>
          {step === 0 && !locked && (
            <Button style={{ marginRight: 8 }} disabled={busy} onClick={saveProfile}>{formatMessage("wizard.save")}</Button>
          )}
          {step < 2 && <Button variant="contained" color="primary" disabled={busy} onClick={next}>{formatMessage("wizard.next")}</Button>}
          {step === 2 && !locked && (
            <Button variant="contained" color="primary" disabled={busy || application.problems.length > 0} onClick={submit}>
              {formatMessage("wizard.submit")}
            </Button>
          )}
        </Box>
      </Box>
    </PublicLayout>
  );
}
