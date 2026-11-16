import React, { useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useTranslations } from "@openimis/fe-core";
import { api } from "../api";

/** The applicant chooses its own password. `forced` (HIB generated or reset the password) cannot be closed. */
export default function ChangePasswordDialog({ open, forced = false, onClose, onDone }) {
  const { formatMessage } = useTranslations("empanelment");
  const [form, setForm] = useState({ old_password: "", new_password: "", repeat: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.repeat) {
      setError(formatMessage("changePassword.mismatch"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("change-password/", {
        method: "POST",
        body: { old_password: form.old_password, new_password: form.new_password },
      });
      setForm({ old_password: "", new_password: "", repeat: "" });
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={forced || busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <form onSubmit={submit}>
        <DialogTitle>{formatMessage("changePassword.title")}</DialogTitle>
        <DialogContent>
          {forced && (
            <Box mb={2}>
              <Alert severity="info">{formatMessage("changePassword.forced")}</Alert>
            </Box>
          )}
          <Box display="flex" flexDirection="column" style={{ gap: 16 }}>
            <TextField required type="password" label={formatMessage("changePassword.current")}
              value={form.old_password} onChange={set("old_password")} autoComplete="current-password" />
            <TextField required type="password" label={formatMessage("changePassword.new")}
              helperText={formatMessage("auth.passwordHint")} value={form.new_password} onChange={set("new_password")}
              autoComplete="new-password" />
            <TextField required type="password" label={formatMessage("changePassword.repeat")}
              value={form.repeat} onChange={set("repeat")} autoComplete="new-password" />
            {error && <Typography color="error" variant="body2">{error}</Typography>}
          </Box>
        </DialogContent>
        <DialogActions>
          {!forced && <Button onClick={onClose} disabled={busy}>{formatMessage("changePassword.cancel")}</Button>}
          <Button type="submit" color="primary" variant="contained" disabled={busy}>
            {formatMessage("changePassword.save")}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
