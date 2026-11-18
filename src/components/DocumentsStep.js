import React, { useState } from "react";
import { Box, Button, Chip, Grid, LinearProgress, MenuItem, TextField, Typography } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useTranslations } from "@openimis/fe-core";
import { api } from "../api";

function DocumentRow({ uuid, item, doc, readOnly, onChanged }) {
  const { formatMessage } = useTranslations("empanelment");
  const [validUntil, setValidUntil] = useState(doc?.valid_until || "");
  const [extra, setExtra] = useState(doc?.extra || {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("type_code", item.code);
      form.append("file", file);
      if (validUntil) form.append("valid_until", validUntil);
      form.append("extra", JSON.stringify(extra));
      await api(`applications/${uuid}/documents/`, { method: "POST", form });
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api(`applications/${uuid}/documents/${item.code}/`, { method: "DELETE" });
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box py={1.5} borderBottom="1px solid #e0e0e0">
      <Grid container spacing={1} alignItems="center">
        <Grid item xs={12} md={5}>
          <Typography variant="body2">{item.name_en}</Typography>
          <Typography variant="caption" color="textSecondary">{item.name_ne}</Typography>
          <Box>
            <Chip size="small" color={item.required ? "primary" : "default"}
              label={formatMessage(item.required ? "documents.required" : "documents.optional")} />
            {/* only a document with an expiry date can expire, and only some of them stop the application */}
            {item.valid_until && item.blocking && (
              <Chip size="small" style={{ marginLeft: 4 }} label={formatMessage("documents.blocking")} />
            )}
            {item.excel_only && <Chip size="small" style={{ marginLeft: 4 }} label={formatMessage("documents.excelOnly")} />}
          </Box>
        </Grid>
        <Grid item xs={12} md={5}>
          <Grid container spacing={1}>
            {item.valid_until && (
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" type="date" label={formatMessage("documents.validUntil")}
                  InputLabelProps={{ shrink: true }} disabled={readOnly} value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)} />
              </Grid>
            )}
            {item.fields.map((f) => (
              <Grid item xs={12} sm={6} key={f.key}>
                <TextField fullWidth size="small" select={f.type === "choice"} type={f.type === "choice" ? "text" : f.type}
                  label={f.label} InputLabelProps={f.type === "date" ? { shrink: true } : undefined} disabled={readOnly}
                  value={extra[f.key] || ""} onChange={(e) => setExtra({ ...extra, [f.key]: e.target.value })}>
                  {f.choices.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                </TextField>
              </Grid>
            ))}
          </Grid>
        </Grid>
        <Grid item xs={12} md={2} style={{ textAlign: "right" }}>
          {doc && <Typography variant="caption" display="block" noWrap title={doc.original_name}>✔ {doc.original_name}</Typography>}
          {!readOnly && (
            <>
              <Button size="small" variant="outlined" component="label" disabled={busy}>
                {formatMessage(doc ? "documents.replace" : "documents.upload")}
                <input hidden type="file" accept={item.excel_only ? ".xlsx,.xls" : ".pdf,.jpg,.jpeg,.png"} onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} />
              </Button>
              {doc && <Button size="small" color="secondary" disabled={busy} onClick={remove}>{formatMessage("documents.remove")}</Button>}
            </>
          )}
        </Grid>
      </Grid>
      {busy && <LinearProgress />}
      {error && <Alert severity="error" style={{ marginTop: 8 }}>{error}</Alert>}
    </Box>
  );
}

/** The checklist of the category: one row per document with its validity date and extra values. */
export default function DocumentsStep({ application, readOnly, onChanged }) {
  const { formatMessage } = useTranslations("empanelment");
  const docs = Object.fromEntries((application.documents || []).map((d) => [d.type_code, d]));
  return (
    <Box>
      <Typography variant="caption" color="textSecondary">{formatMessage("documents.hint")}</Typography>
      {application.checklist.map((item) => (
        // the key includes the uploaded file so that the row shows the stored values after an upload
        <DocumentRow key={`${item.code}-${docs[item.code]?.uuid || "none"}`} uuid={application.uuid} item={item}
          doc={docs[item.code]} readOnly={readOnly} onChanged={onChanged} />
      ))}
    </Box>
  );
}
