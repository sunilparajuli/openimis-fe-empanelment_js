import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Paper, Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { withTheme, withStyles } from "@material-ui/core/styles";
import { combine, ProgressOrError, TextInput, useModulesManager, useTranslations } from "@openimis/fe-core";
import { fetchHfAccess, generateHfAccess, resetHfPassword } from "../actions";
import { hasRight, MODULE_NAME, RIGHT_HEALTH_FACILITY_EDIT } from "../constants";

const styles = (theme) => ({
  paper: theme.paper.paper,
  paperHeader: theme.paper.header,
  item: { padding: theme.spacing(1) },
});

const errorOf = (response, field) => {
  const payload = response?.payload;
  if (response?.error) return payload?.message || String(payload);
  if (payload?.errors?.length) return payload.errors[0].message;
  const result = payload?.data?.[field];
  return result && !result.success ? result.message : null;
};

/**
 * Contributed to the health facility page (`location.HealthFacility`): the login of the facility on the empanelment
 * portal. Staff who may edit a health facility generate it or reset its password; the password is shown once and is
 * handed to the facility by the staff member (no notification is sent).
 */
const HealthFacilityAccessPanel = ({ classes, edited }) => {
  const modulesManager = useModulesManager();
  const dispatch = useDispatch();
  const { formatMessage, formatMessageWithValues, formatDateTimeFromISO } = useTranslations(MODULE_NAME, modulesManager);
  const rights = useSelector((s) => s.core?.user?.i_user?.rights) || [];
  const { fetchingHfAccess, hfAccess, errorHfAccess, submittingHfAccess } = useSelector((s) => s.empanelment);
  const canEdit = hasRight(rights, RIGHT_HEALTH_FACILITY_EDIT);
  const code = edited?.code;
  const exists = !!edited?.uuid && !!code;

  const [dialog, setDialog] = useState(null); // "generate" | "reset"
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const [issued, setIssued] = useState(null); // { email, password } shown once
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (exists && canEdit) dispatch(fetchHfAccess(code));
  }, [exists, canEdit, code]);

  if (!exists || !canEdit) return null;

  const close = () => {
    setDialog(null);
    setError(null);
  };

  const run = async () => {
    setError(null);
    const field = dialog === "generate" ? "generateEmpanelmentHfAccess" : "resetEmpanelmentHfPassword";
    const response = await dispatch(
      dialog === "generate" ? generateHfAccess(code, email, edited?.name) : resetHfPassword(code),
    );
    const failure = errorOf(response, field);
    if (failure) {
      setError(failure);
      return;
    }
    const result = response.payload.data[field];
    setDialog(null);
    setCopied(false);
    setIssued({ email: result.email, password: result.password });
    dispatch(fetchHfAccess(code));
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
    <Paper className={classes.paper}>
      <Grid container className={classes.paperHeader}>
        <Grid item xs={12} className={classes.item}>
          <Typography variant="h6">{formatMessage("hfAccess.title")}</Typography>
          <Typography variant="body2" color="textSecondary">
            {formatMessage("hfAccess.hint")}
          </Typography>
        </Grid>
      </Grid>
      <Grid container alignItems="center" className={classes.item}>
        <ProgressOrError progress={fetchingHfAccess} error={errorHfAccess} />
        {hfAccess && !hfAccess.exists && (
          <>
            <Grid item className={classes.item}>
              <Typography>{formatMessage("hfAccess.none")}</Typography>
            </Grid>
            <Grid item className={classes.item}>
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
          </>
        )}
        {hfAccess && hfAccess.exists && (
          <>
            <Grid item className={classes.item}>
              <Typography>
                {formatMessage("hfAccess.loginEmail")}: <b>{hfAccess.email}</b>
              </Typography>
              {hfAccess.mustChangePassword && (
                <Typography variant="caption" color="textSecondary" component="div">
                  {formatMessage("hfAccess.mustChange")}
                </Typography>
              )}
              {hfAccess.accessChangedAt && (
                <Typography variant="caption" color="textSecondary" component="div">
                  {formatMessage("hfAccess.changedAt")}: {formatDateTimeFromISO(hfAccess.accessChangedAt)}
                </Typography>
              )}
            </Grid>
            <Grid item className={classes.item}>
              <Button variant="outlined" color="primary" onClick={() => setDialog("reset")}>
                {formatMessage("hfAccess.reset")}
              </Button>
            </Grid>
          </>
        )}
      </Grid>

      <Dialog open={!!dialog} onClose={submittingHfAccess ? undefined : close} maxWidth="xs" fullWidth>
        <DialogTitle>{dialog && formatMessage(`hfAccess.${dialog}.title`)}</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>{dialog && formatMessage(`hfAccess.${dialog}.message`)}</Typography>
          {dialog === "generate" && (
            <>
              <TextInput
                module={MODULE_NAME}
                label="hfAccess.email"
                type="email"
                required
                value={email}
                onChange={(v) => setEmail(v || "")}
              />
              <Typography variant="caption" color="textSecondary">
                {formatMessage("hfAccess.email.hint")}
              </Typography>
            </>
          )}
          {error && (
            <Box mt={2}>
              <Alert severity="error">{error}</Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={submittingHfAccess}>
            {formatMessage("hfAccess.cancel")}
          </Button>
          <Button
            color="primary"
            variant="contained"
            onClick={run}
            disabled={submittingHfAccess || (dialog === "generate" && !email.trim())}
          >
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
            issued && (
              <Alert severity="info">{formatMessageWithValues("hfAccess.issued.linked", { email: issued.email })}</Alert>
            )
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
    </Paper>
  );
};

export default combine(withTheme, withStyles(styles))(HealthFacilityAccessPanel);
