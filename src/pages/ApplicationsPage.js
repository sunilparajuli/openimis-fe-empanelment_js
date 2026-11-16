import React, { useCallback, useEffect, useState } from "react";
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Table, TableBody, TableCell,
  TableHead, TableRow, TextField, Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useTranslations, useHistory } from "@openimis/fe-core";
import PublicLayout from "../components/PublicLayout";
import ChangePasswordDialog from "../components/ChangePasswordDialog";
import { api, getSession, setSession } from "../api";
import { APPLICATION_TYPES, CATEGORIES, ROUTE_APPLICATION, ROUTE_AUTH, ROUTE_HOME } from "../constants";

export default function ApplicationsPage() {
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  const session = getSession();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: "", application_type: "N", hf_code: session?.hf_code || "" });

  const load = useCallback(async () => {
    try {
      setItems(await api("applications/"));
    } catch (e) {
      if (e.status === 401) history.replace(`/${ROUTE_AUTH}`);
      else setError(e.message);
    }
  }, [history]);

  useEffect(() => {
    if (!session?.token) history.replace(`/${ROUTE_AUTH}`);
    else load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const create = async () => {
    setError(null);
    try {
      const created = await api("applications/", { method: "POST", body: form });
      history.push(`/${ROUTE_APPLICATION}/${created.uuid}`);
    } catch (e) {
      setError(e.message);
    }
  };

  const mustChange = !!session?.must_change_password;
  const [changingPassword, setChangingPassword] = useState(false);

  const logout = async (to = `/${ROUTE_HOME}`) => {
    try {
      await api("logout/", { method: "POST" });
    } catch (e) {
      /* the session is dropped anyway */
    }
    setSession(null);
    history.push(to);
  };

  const linkedCode = session?.hf_code || "";
  const needsCode = form.application_type !== "N";
  return (
    <PublicLayout
      title={formatMessage("applications.title")}
      actions={
        <>
          <Button color="inherit" size="small" onClick={() => setChangingPassword(true)}>
            {formatMessage("changePassword.open")}
          </Button>
          <Button color="inherit" size="small" onClick={() => logout()}>
            {session?.facility_name ? `${session.facility_name} · ` : ""}
            {formatMessage("auth.logout")}
          </Button>
        </>
      }
    >
      <ChangePasswordDialog
        open={mustChange || changingPassword}
        forced={mustChange}
        onClose={() => setChangingPassword(false)}
        onDone={() => {
          setChangingPassword(false);
          if (mustChange) {
            // the first password change (after HIB generated or reset it): close the dialog and log out, the
            // hospital signs in again with the password it has just chosen
            logout(`/${ROUTE_AUTH}?passwordChanged=1`);
          } else {
            setSession({ ...session, must_change_password: false });
          }
        }}
      />
      {error && <Alert severity="error">{error}</Alert>}
      <Box mb={2}>
        <Button variant="contained" color="primary" onClick={() => setOpen(true)}>
          {formatMessage("applications.new")}
        </Button>
      </Box>
      {items && items.length === 0 && <Typography color="textSecondary">{formatMessage("applications.none")}</Typography>}
      {items && items.length > 0 && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{formatMessage("wizard.applicationNo")}</TableCell>
              <TableCell>{formatMessage("profile.name")}</TableCell>
              <TableCell>{formatMessage("applications.category")}</TableCell>
              <TableCell>{formatMessage("applications.type")}</TableCell>
              <TableCell>{formatMessage("staff.status")}</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((a) => (
              <TableRow key={a.uuid}>
                <TableCell>{a.application_no || formatMessage("applications.draft")}</TableCell>
                <TableCell>{a.name}</TableCell>
                <TableCell>{formatMessage(`category.${a.category}`)}</TableCell>
                <TableCell>{formatMessage(`type.${a.application_type}`)}</TableCell>
                <TableCell><Chip size="small" label={formatMessage(`status.${a.status}`)} /></TableCell>
                <TableCell align="right">
                  <Button size="small" onClick={() => history.push(`/${ROUTE_APPLICATION}/${a.uuid}`)}>
                    {formatMessage("applications.open")}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{formatMessage("applications.new")}</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" style={{ gap: 16 }}>
            <TextField select required label={formatMessage("applications.category")} value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <MenuItem key={c} value={c}>{formatMessage(`category.${c}`)}</MenuItem>)}
            </TextField>
            <TextField select label={formatMessage("applications.type")} value={form.application_type}
              onChange={(e) => setForm({ ...form, application_type: e.target.value })}>
              {APPLICATION_TYPES.map((t) => <MenuItem key={t} value={t}>{formatMessage(`type.${t}`)}</MenuItem>)}
            </TextField>
            {linkedCode ? (
              // the account was given to this health facility by HIB: the code is fixed and the profile is filled in
              <TextField disabled label={formatMessage("applications.hfCode")} helperText={formatMessage("applications.hfCodeLinked")}
                value={linkedCode} />
            ) : (
              needsCode && (
                <TextField required label={formatMessage("applications.hfCode")} helperText={formatMessage("applications.hfCodeHelp")}
                  value={form.hf_code} onChange={(e) => setForm({ ...form, hf_code: e.target.value })} />
              )
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>{formatMessage("applications.cancel")}</Button>
          <Button color="primary" variant="contained" onClick={create} disabled={!form.category || (!linkedCode && needsCode && !form.hf_code.trim())}>
            {formatMessage("applications.create")}
          </Button>
        </DialogActions>
      </Dialog>
    </PublicLayout>
  );
}
