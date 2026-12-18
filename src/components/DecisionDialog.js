import React, { useEffect, useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Typography } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { PublishedComponent, TextAreaInput, TextInput, useModulesManager, useTranslations } from "@openimis/fe-core";
import { addDays, MODULE_NAME, todayIso } from "../constants";

/**
 * Confirms a decision on an application. Return and reject need remarks. Approve needs the health facility of
 * openIMIS the application belongs to: a renewal, upgrade... already carries its code, a new listing is linked to a
 * facility chosen here. Approve also sets the contract period of the facility in openIMIS: proposed from its current
 * contract (a new listing or a renewal starts the day after the current contract ends, or today; an upgrade, new
 * services or a change of name keep the current period).
 */
const proposedContract = (application) => {
  const start = application?.hfContractStart || null;
  const end = application?.hfContractEnd || null;
  const keeps = !["N", "R"].includes(application?.applicationType);
  if (keeps && start && end) return { start, end };
  const today = todayIso();
  return { start: end && end >= today ? addDays(end, 1) : today, end: null };
};

const DecisionDialog = ({ decision, application, submitting, error, onConfirm, onClose }) => {
  const modulesManager = useModulesManager();
  const { formatMessage, formatDateFromISO } = useTranslations(MODULE_NAME, modulesManager);
  const [remarks, setRemarks] = useState("");
  const [healthFacility, setHealthFacility] = useState(null);
  const [contract, setContract] = useState({ start: null, end: null });

  useEffect(() => {
    setRemarks("");
    setHealthFacility(null);
    setContract(proposedContract(application));
  }, [decision?.action]);

  if (!decision) return null;
  const approving = decision.action === "approve";
  const knownCode = application?.hfCode || "";
  const hfCode = knownCode || healthFacility?.code || "";
  // the backend takes the code of the application or of the facility account of the applicant; it is chosen here only
  // for a facility that has neither (a new listing), and the backend says so when it is missing or does not match
  const contractValid = !!contract.start && !!contract.end && contract.end > contract.start;
  const canConfirm = !submitting && (!decision.remarks || !!remarks.trim()) && (!approving || contractValid);
  const current = application?.hfContractEnd
    ? `${application.hfContractStart ? formatDateFromISO(application.hfContractStart) : "?"} – ${formatDateFromISO(
        application.hfContractEnd,
      )}`
    : formatMessage("contract.noneInImis");

  return (
    <Dialog open onClose={submitting ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{formatMessage(`staff.action.${decision.action}`)}</DialogTitle>
      <DialogContent>
        {approving && (
          <Box mb={2}>
            {knownCode ? (
              <TextInput module={MODULE_NAME} label="profile.hfCode" value={knownCode} readOnly />
            ) : (
              <>
                <PublishedComponent
                  pubRef="location.HealthFacilityPicker"
                  value={healthFacility}
                  withNull
                  onChange={(v) => setHealthFacility(v)}
                />
                <Typography variant="caption" color="textSecondary">
                  {formatMessage("staff.decide.hfCodeHint")}
                </Typography>
              </>
            )}
          </Box>
        )}
        {approving && (
          <Box mb={2}>
            <Typography variant="subtitle2">{formatMessage("contract.period")}</Typography>
            <Typography variant="caption" color="textSecondary" display="block" gutterBottom>
              {`${formatMessage("contract.current")}: ${current}`}
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <PublishedComponent
                  pubRef="core.DatePicker"
                  module={MODULE_NAME}
                  label="contract.start"
                  value={contract.start}
                  required
                  onChange={(v) => setContract({ ...contract, start: v || null })}
                />
              </Grid>
              <Grid item xs={6}>
                <PublishedComponent
                  pubRef="core.DatePicker"
                  module={MODULE_NAME}
                  label="contract.end"
                  value={contract.end}
                  required
                  onChange={(v) => setContract({ ...contract, end: v || null })}
                />
              </Grid>
            </Grid>
            <Typography variant="caption" color={contract.start && contract.end && !contractValid ? "error" : "textSecondary"}>
              {formatMessage(contract.start && contract.end && !contractValid ? "contract.endAfterStart" : "contract.hint")}
            </Typography>
          </Box>
        )}
        <TextAreaInput
          module={MODULE_NAME}
          label="staff.remarks"
          value={remarks}
          required={!!decision.remarks}
          onChange={(v) => setRemarks(v || "")}
        />
        {decision.remarks && (
          <Typography variant="caption" color="textSecondary">
            {formatMessage("staff.remarksRequired")}
          </Typography>
        )}
        {error && (
          <Box mt={2}>
            <Alert severity="error">{error.message || error.detail || String(error)}</Alert>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          {formatMessage("staff.cancel")}
        </Button>
        <Button
          color="primary"
          variant="contained"
          disabled={!canConfirm}
          onClick={() => onConfirm(decision, remarks.trim(), approving ? hfCode : null, approving ? contract : null)}
        >
          {formatMessage("staff.confirm")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DecisionDialog;
