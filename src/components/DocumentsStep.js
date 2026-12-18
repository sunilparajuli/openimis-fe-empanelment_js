import React, { useMemo, useState } from "react";
import {
  Box, Button, ButtonGroup, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, LinearProgress, MenuItem,
  Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { makeStyles } from "@material-ui/core/styles";
import {
  CheckCircle as CheckCircleIcon,
  CloudUpload as CloudUploadIcon,
  Delete as DeleteIcon,
  RadioButtonUnchecked as MissingIcon,
} from "@material-ui/icons";
import { useTranslations } from "@openimis/fe-core";
import { api } from "../api";

const useStyles = makeStyles((theme) => ({
  section: { marginTop: theme.spacing(3) },
  sectionHeader: { padding: theme.spacing(1, 2), background: theme.palette.grey[100] },
  number: { width: 40, color: theme.palette.text.secondary },
  name: { minWidth: 260 },
  status: { width: "32%" },
  actions: { width: 210, whiteSpace: "nowrap" },
  chip: { marginRight: theme.spacing(0.5), marginTop: theme.spacing(0.5) },
  uploaded: { color: theme.palette.success?.main || "#2e7d32", verticalAlign: "middle", marginRight: 4 },
  missing: { color: theme.palette.text.disabled, verticalAlign: "middle", marginRight: 4 },
  fileName: { wordBreak: "break-all" },
  missingRow: { background: theme.palette.action.hover },
}));

const FILTERS = ["all", "missing", "uploaded"];

const accepts = (item) => (item.excel_only ? ".xlsx,.xls" : ".pdf,.jpg,.jpeg,.png");

/**
 * Upload (or replace) one document: its file and, with it, the values the checklist asks for (validity date, issuing
 * body...). The backend stores the values only together with a file, so they are always entered here, with the file.
 */
function UploadDialog({ uuid, item, doc, onClose, onUploaded }) {
  const { formatMessage } = useTranslations("empanelment");
  const [validUntil, setValidUntil] = useState(doc?.valid_until || "");
  const [extra, setExtra] = useState(doc?.extra || {});
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const needsDate = !!item.valid_until && !!item.required;
  const missingValues =
    (needsDate && !validUntil) || item.fields.some((f) => f.required !== false && !String(extra[f.key] || "").trim());
  const canUpload = !!file && !missingValues && !busy;

  const upload = async () => {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("type_code", item.code);
      form.append("file", file);
      if (validUntil) form.append("valid_until", validUntil);
      form.append("extra", JSON.stringify(extra));
      await api(`applications/${uuid}/documents/`, { method: "POST", form });
      await onUploaded();
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {formatMessage(doc ? "documents.replace" : "documents.upload")}
        <Typography variant="body2" color="textSecondary">
          {item.name_en}
        </Typography>
        <Typography variant="caption" color="textSecondary">
          {item.name_ne}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          {item.valid_until && (
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="date"
                required={needsDate}
                label={formatMessage("documents.validUntil")}
                InputLabelProps={{ shrink: true }}
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                helperText={item.blocking ? formatMessage("documents.blocking") : " "}
              />
            </Grid>
          )}
          {item.fields.map((f) => (
            <Grid item xs={12} sm={6} key={f.key}>
              <TextField
                fullWidth
                size="small"
                required={f.required !== false}
                select={f.type === "choice"}
                type={f.type === "choice" ? "text" : f.type}
                label={f.label}
                InputLabelProps={f.type === "date" ? { shrink: true } : undefined}
                value={extra[f.key] || ""}
                onChange={(e) => setExtra({ ...extra, [f.key]: e.target.value })}
              >
                {f.choices.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          ))}
          <Grid item xs={12}>
            <Box display="flex" alignItems="center" flexWrap="wrap" style={{ gap: 12 }}>
              <Button variant="outlined" color="primary" component="label" startIcon={<CloudUploadIcon />} disabled={busy}>
                {formatMessage("documents.chooseFile")}
                <input
                  hidden
                  type="file"
                  accept={accepts(item)}
                  onChange={(e) => {
                    setFile(e.target.files[0] || null);
                    e.target.value = "";
                  }}
                />
              </Button>
              <Typography variant="body2" color={file ? "textPrimary" : "textSecondary"}>
                {file ? `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)` : formatMessage("documents.noFile")}
              </Typography>
            </Box>
            <Typography variant="caption" color="textSecondary" display="block" style={{ marginTop: 8 }}>
              {item.excel_only ? formatMessage("documents.excelOnly") : formatMessage("documents.hint")}
            </Typography>
            {doc && (
              <Typography variant="caption" color="textSecondary" display="block">
                {formatMessage("documents.replaceHint")}
              </Typography>
            )}
          </Grid>
        </Grid>
        {busy && (
          <Box mt={2}>
            <LinearProgress />
          </Box>
        )}
        {error && (
          <Box mt={2}>
            <Alert severity="error">{error}</Alert>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          {formatMessage("applications.cancel")}
        </Button>
        <Button variant="contained" color="primary" disabled={!canUpload} onClick={upload}>
          {formatMessage(doc ? "documents.replace" : "documents.upload")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function RemoveDialog({ uuid, item, onClose, onRemoved }) {
  const { formatMessage } = useTranslations("empanelment");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`applications/${uuid}/documents/${item.code}/`, { method: "DELETE" });
      await onRemoved();
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{formatMessage("documents.remove")}</DialogTitle>
      <DialogContent>
        <Typography>{formatMessage("documents.removeConfirm")}</Typography>
        <Typography variant="body2" color="textSecondary" style={{ marginTop: 8 }}>
          {item.name_en}
        </Typography>
        {error && (
          <Box mt={2}>
            <Alert severity="error">{error}</Alert>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          {formatMessage("applications.cancel")}
        </Button>
        <Button variant="contained" color="secondary" disabled={busy} onClick={remove}>
          {formatMessage("documents.remove")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function DocumentStatus({ item, doc, classes }) {
  const { formatMessage } = useTranslations("empanelment");
  if (!doc) {
    return (
      <Typography variant="body2" color="textSecondary">
        <MissingIcon fontSize="small" className={classes.missing} />
        {formatMessage("documents.notUploaded")}
      </Typography>
    );
  }
  const values = item.fields
    .filter((f) => doc.extra && doc.extra[f.key])
    .map((f) => `${f.label}: ${doc.extra[f.key]}`);
  return (
    <Box>
      <Typography variant="body2" className={classes.fileName}>
        <CheckCircleIcon fontSize="small" className={classes.uploaded} />
        {doc.original_name}
      </Typography>
      {doc.valid_until && (
        <Typography variant="caption" color="textSecondary" display="block">
          {formatMessage("documents.validUntil")}: {doc.valid_until}
        </Typography>
      )}
      {values.map((v) => (
        <Typography key={v} variant="caption" color="textSecondary" display="block">
          {v}
        </Typography>
      ))}
    </Box>
  );
}

function DocumentsTable({ title, items, docs, offset, readOnly, onUpload, onRemove, classes }) {
  const { formatMessage } = useTranslations("empanelment");
  if (!items.length) return null;
  return (
    <Paper variant="outlined" className={classes.section}>
      <Box className={classes.sectionHeader}>
        <Typography variant="subtitle1">{title}</Typography>
      </Box>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell className={classes.number}>#</TableCell>
            <TableCell className={classes.name}>{formatMessage("documents.document")}</TableCell>
            <TableCell className={classes.status}>{formatMessage("documents.status")}</TableCell>
            {!readOnly && <TableCell className={classes.actions} align="right" />}
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map(({ item, index }) => {
            const doc = docs[item.code];
            return (
              <TableRow key={item.code} className={!doc && item.required ? classes.missingRow : undefined}>
                <TableCell className={classes.number}>{offset + index + 1}</TableCell>
                <TableCell className={classes.name}>
                  <Typography variant="body2">{item.name_en}</Typography>
                  <Typography variant="caption" color="textSecondary" display="block">
                    {item.name_ne}
                  </Typography>
                  {item.excel_only && (
                    <Chip size="small" variant="outlined" className={classes.chip} label={formatMessage("documents.excelOnly")} />
                  )}
                  {item.valid_until && (
                    <Tooltip title={item.blocking ? formatMessage("documents.blocking") : ""}>
                      <Chip
                        size="small"
                        variant="outlined"
                        className={classes.chip}
                        label={formatMessage("documents.hasExpiry")}
                      />
                    </Tooltip>
                  )}
                  {item.fields.length > 0 && (
                    <Chip size="small" variant="outlined" className={classes.chip} label={formatMessage("documents.hasDetails")} />
                  )}
                </TableCell>
                <TableCell className={classes.status}>
                  <DocumentStatus item={item} doc={doc} classes={classes} />
                </TableCell>
                {!readOnly && (
                  <TableCell className={classes.actions} align="right">
                    <Button
                      size="small"
                      variant={doc ? "outlined" : "contained"}
                      color="primary"
                      startIcon={<CloudUploadIcon />}
                      onClick={() => onUpload(item)}
                    >
                      {formatMessage(doc ? "documents.replace" : "documents.upload")}
                    </Button>
                    {doc && (
                      <Tooltip title={formatMessage("documents.remove")}>
                        <Button size="small" color="secondary" onClick={() => onRemove(item)} style={{ minWidth: 0, marginLeft: 4 }}>
                          <DeleteIcon fontSize="small" />
                        </Button>
                      </Tooltip>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Paper>
  );
}

/** The checklist of the category: progress, then the required and the optional documents, each in a table. */
export default function DocumentsStep({ application, readOnly, onChanged }) {
  const classes = useStyles();
  const { formatMessage, formatMessageWithValues } = useTranslations("empanelment");
  const [filter, setFilter] = useState("all");
  const [uploading, setUploading] = useState(null);
  const [removing, setRemoving] = useState(null);

  const docs = useMemo(
    () => Object.fromEntries((application.documents || []).map((d) => [d.type_code, d])),
    [application.documents],
  );
  const checklist = application.checklist || [];
  const required = checklist.filter((i) => i.required);
  const optional = checklist.filter((i) => !i.required);
  const requiredDone = required.filter((i) => docs[i.code]).length;
  const percent = required.length ? Math.round((requiredDone * 100) / required.length) : 100;

  const visible = (list) =>
    list
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => filter === "all" || (filter === "missing" ? !docs[item.code] : !!docs[item.code]));

  return (
    <Box>
      <Paper variant="outlined">
        <Box p={2}>
          <Grid container alignItems="center" spacing={2}>
            <Grid item xs={12} md={7}>
              <Typography variant="subtitle1">
                {formatMessageWithValues("documents.progress", { done: requiredDone, total: required.length })}
              </Typography>
              <LinearProgress variant="determinate" value={percent} style={{ height: 8, borderRadius: 4, marginTop: 8 }} />
              <Typography variant="caption" color="textSecondary" display="block" style={{ marginTop: 8 }}>
                {formatMessage("documents.hint")}
              </Typography>
            </Grid>
            <Grid item xs={12} md={5} style={{ textAlign: "right" }}>
              <ButtonGroup size="small" color="primary">
                {FILTERS.map((f) => (
                  <Button key={f} variant={filter === f ? "contained" : "outlined"} onClick={() => setFilter(f)}>
                    {formatMessage(`documents.filter.${f}`)}
                  </Button>
                ))}
              </ButtonGroup>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      <DocumentsTable
        title={formatMessageWithValues("documents.requiredSection", { count: required.length })}
        items={visible(required)}
        docs={docs}
        offset={0}
        readOnly={readOnly}
        onUpload={setUploading}
        onRemove={setRemoving}
        classes={classes}
      />
      <DocumentsTable
        title={formatMessageWithValues("documents.optionalSection", { count: optional.length })}
        items={visible(optional)}
        docs={docs}
        offset={required.length}
        readOnly={readOnly}
        onUpload={setUploading}
        onRemove={setRemoving}
        classes={classes}
      />
      {visible(required).length === 0 && visible(optional).length === 0 && (
        <Box mt={3}>
          <Alert severity="info">{formatMessage(`documents.empty.${filter}`)}</Alert>
        </Box>
      )}

      {uploading && (
        <UploadDialog
          uuid={application.uuid}
          item={uploading}
          doc={docs[uploading.code]}
          onClose={() => setUploading(null)}
          onUploaded={onChanged}
        />
      )}
      {removing && (
        <RemoveDialog uuid={application.uuid} item={removing} onClose={() => setRemoving(null)} onRemoved={onChanged} />
      )}
    </Box>
  );
}
