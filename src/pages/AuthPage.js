import React, { useState } from "react";
import { Box, Button, Tab, Tabs, TextField } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useTranslations, useHistory } from "@openimis/fe-core";
import PublicLayout from "../components/PublicLayout";
import { api, setSession } from "../api";
import { ROUTE_APPLICATIONS } from "../constants";

export default function AuthPage() {
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  const [tab, setTab] = useState(0);
  const [form, setForm] = useState({ email: "", password: "", facility_name: "", phone: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await api(tab === 0 ? "login/" : "register/", {
        method: "POST",
        auth: false,
        body: tab === 0 ? { email: form.email, password: form.password } : form,
      });
      setSession({
        token: data.token, email: data.email, facility_name: data.facility_name,
        must_change_password: !!data.must_change_password, hf_code: data.hf_code || "",
      });
      history.push(`/${ROUTE_APPLICATIONS}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout width="sm">
      <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(null); }} indicatorColor="primary" variant="fullWidth">
        <Tab label={formatMessage("auth.login")} />
        <Tab label={formatMessage("auth.register")} />
      </Tabs>
      {new URLSearchParams(window.location.search).get("passwordChanged") && (
        <Box mt={2}>
          <Alert severity="success">{formatMessage("auth.passwordChanged")}</Alert>
        </Box>
      )}
      <form onSubmit={submit}>
        <Box mt={2} display="flex" flexDirection="column" style={{ gap: 16 }}>
          {tab === 1 && (
            <TextField required label={formatMessage("auth.facilityName")} value={form.facility_name} onChange={set("facility_name")} />
          )}
          <TextField required type="email" label={formatMessage("auth.email")} value={form.email} onChange={set("email")} autoComplete="email" />
          {tab === 1 && <TextField label={formatMessage("auth.phone")} value={form.phone} onChange={set("phone")} />}
          <TextField
            required
            type="password"
            label={formatMessage("auth.password")}
            helperText={tab === 1 ? formatMessage("auth.passwordHint") : null}
            value={form.password}
            onChange={set("password")}
            autoComplete={tab === 0 ? "current-password" : "new-password"}
          />
          {error && <Alert severity="error">{error}</Alert>}
          <Button type="submit" variant="contained" color="primary" disabled={busy}>
            {formatMessage(tab === 0 ? "auth.submitLogin" : "auth.submitRegister")}
          </Button>
        </Box>
      </form>
    </PublicLayout>
  );
}
