import React, { useEffect, useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { PublishedComponent, TextAreaInput, TextInput, useModulesManager, useTranslations } from "@openimis/fe-core";
import { MODULE_NAME } from "../constants";

/**
 * Confirms a decision on an application. Return and reject need remarks. Approve needs the health facility of
 * openIMIS the application belongs to: a renewal, upgrade... already carries its code, a new listing is linked to a
 * facility chosen here.
 */
const DecisionDialog = ({ decision, application, submitting, error, onConfirm, onClose }) => {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  const [remarks, setRemarks] = useState("");
  const [healthFacility, setHealthFacility] = useState(null);

  useEffect(() => {
    setRemarks("");
    setHealthFacility(null);
  }, [decision?.action]);

  if (!decision) return null;
  const approving = decision.action === "approve";
  const knownCode = application?.hfCode || "";
  const hfCode = knownCode || healthFacility?.code || "";
  // the backend takes the code of the application or of the facility account of the applicant; it is chosen here only
  // for a facility that has neither (a new listing), and the backend says so when it is missing or does not match
  const canConfirm = !submitting && (!decision.remarks || !!remarks.trim());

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
          onClick={() => onConfirm(decision, remarks.trim(), approving ? hfCode : null)}
        >
          {formatMessage("staff.confirm")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DecisionDialog;
