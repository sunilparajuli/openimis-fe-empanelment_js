import React, { useState } from "react";
import { Box, Button, Chip, TextField, Typography } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useTranslations } from "@openimis/fe-core";
import PublicLayout from "../components/PublicLayout";
import { api } from "../api";

export default function TrackPage() {
  const { formatMessage } = useTranslations("empanelment");
  const [form, setForm] = useState({ application_no: "", email: "" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const search = async (e) => {
    e.preventDefault();
    setResult(null);
    setError(null);
    try {
      const qs = `application_no=${encodeURIComponent(form.application_no.trim())}&email=${encodeURIComponent(form.email.trim())}`;
      setResult(await api(`track/?${qs}`, { auth: false }));
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <PublicLayout title={formatMessage("track.title")} width="sm">
      <form onSubmit={search}>
        <Box display="flex" flexDirection="column" style={{ gap: 16 }}>
          <TextField required label={formatMessage("track.applicationNo")} value={form.application_no}
            onChange={(e) => setForm({ ...form, application_no: e.target.value })} />
          <TextField required type="email" label={formatMessage("track.email")} value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Button type="submit" variant="contained" color="primary">{formatMessage("track.search")}</Button>
          {error && <Alert severity="error">{error}</Alert>}
        </Box>
      </form>
      {result && (
        <Box mt={3}>
          <Typography variant="subtitle1">{result.name}</Typography>
          <Typography variant="body2" color="textSecondary">{result.application_no}</Typography>
          <Box my={1}><Chip color="primary" label={formatMessage(`status.${result.status}`)} /></Box>
          {result.reviewer_remarks && (
            <Alert severity="info">
              <b>{formatMessage("wizard.remarks")}:</b> {result.reviewer_remarks}
            </Alert>
          )}
        </Box>
      )}
    </PublicLayout>
  );
}
