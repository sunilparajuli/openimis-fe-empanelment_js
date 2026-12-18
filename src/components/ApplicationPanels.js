import React from "react";
import {
  Chip, Grid, Link, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { withTheme, withStyles } from "@material-ui/core/styles";
import { combine, TextInput, useModulesManager, useTranslations } from "@openimis/fe-core";
import { MODULE_NAME, STATUS_COLORS } from "../constants";
import { isExpired } from "./FacilitySearcher";

const styles = (theme) => ({
  paper: theme.paper.paper,
  paperHeader: theme.paper.header,
  item: { padding: theme.spacing(1) },
  alert: { margin: theme.spacing(1) },
});

// [field, label]: the profile of the facility as the applicant filled it in
const PROFILE = [
  ["name", "profile.name"],
  ["hfCode", "profile.hfCode"],
  ["applicantEmail", "staff.applicant"],
  ["applicantPhone", "auth.phone"],
  ["provinceName", "profile.province"],
  ["districtName", "profile.district"],
  ["localLevelName", "profile.localLevel"],
  ["ward", "profile.ward"],
  ["contactNumber", "profile.contactNumber"],
  ["officialEmail", "profile.officialEmail"],
  ["focalPersonName", "profile.focalPersonName"],
  ["focalPersonPhone", "profile.focalPersonPhone"],
  ["panNumber", "profile.panNumber"],
  ["approvedBeds", "profile.approvedBeds"],
  ["bankName", "profile.bankName"],
  ["bankBranchName", "profile.bankBranch"],
  ["bankAccountName", "profile.bankAccountName"],
  ["bankAccountNumber", "profile.bankAccountNumber"],
];

const ReadOnly = ({ classes, label, value, md = 3 }) => (
  <Grid item xs={12} sm={6} md={md} className={classes.item}>
    <TextInput module={MODULE_NAME} label={label} value={value ?? ""} readOnly />
  </Grid>
);

/** Head panel of the application form: the application and the profile of the facility (read only for HIB). */
const _ApplicationMasterPanel = ({ classes, edited }) => {
  const modulesManager = useModulesManager();
  const { formatMessage, formatDateFromISO } = useTranslations(MODULE_NAME, modulesManager);
  if (!edited) return null;
  const missing = (edited.checklist || []).filter((c) => c.required && !c.uploaded);
  return (
    <Grid container>
      <Grid item xs={12} className={classes.item}>
        <Chip color={STATUS_COLORS[edited.status]} label={formatMessage(`status.${edited.status}`)} />
      </Grid>
      {edited.reviewerRemarks && (
        <Grid item xs={12}>
          <Alert severity="info" className={classes.alert}>
            <b>{formatMessage("wizard.remarks")}:</b> {edited.reviewerRemarks}
          </Alert>
        </Grid>
      )}
      {missing.length > 0 && (
        <Grid item xs={12}>
          <Alert severity="warning" className={classes.alert}>
            <b>{formatMessage("staff.missingDocs")}:</b> {missing.map((c) => c.name_en).join("; ")}
          </Alert>
        </Grid>
      )}
      <ReadOnly classes={classes} label="wizard.applicationNo" value={edited.applicationNo} />
      <ReadOnly classes={classes} label="staff.category" value={formatMessage(`category.${edited.category}`)} />
      <ReadOnly classes={classes} label="staff.applicationType" value={formatMessage(`type.${edited.applicationType}`)} />
      <ReadOnly
        classes={classes}
        label="staff.submitted"
        value={edited.submittedAt ? formatDateFromISO(edited.submittedAt) : ""}
      />
      {PROFILE.map(([field, label]) => (
        <ReadOnly key={field} classes={classes} label={label} value={edited[field]} />
      ))}
    </Grid>
  );
};

/** The documents the applicant uploaded, with their validity. */
const _ApplicationDocumentsPanel = ({ classes, edited }) => {
  const modulesManager = useModulesManager();
  const { formatMessage, formatDateFromISO } = useTranslations(MODULE_NAME, modulesManager);
  if (!edited) return null;
  return (
    <Paper className={classes.paper}>
      <Grid container className={classes.paperHeader}>
        <Grid item xs={12} className={classes.item}>
          <Typography variant="h6">{formatMessage("staff.documents")}</Typography>
        </Grid>
      </Grid>
      {edited.documents.length === 0 ? (
        <Typography className={classes.item} color="textSecondary">
          {formatMessage("facilities.noDocuments")}
        </Typography>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{formatMessage("staff.documentType")}</TableCell>
              <TableCell>{formatMessage("staff.file")}</TableCell>
              <TableCell align="right">{formatMessage("staff.size")}</TableCell>
              <TableCell>{formatMessage("documents.validUntil")}</TableCell>
              <TableCell>{formatMessage("staff.details")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {edited.documents.map((d) => (
              <TableRow key={d.uuid}>
                <TableCell>{d.typeName}</TableCell>
                <TableCell>
                  <Link href={d.downloadUrl} target="_blank" rel="noopener noreferrer">
                    {d.originalName}
                  </Link>
                </TableCell>
                <TableCell align="right">{Math.round((d.size || 0) / 1024)} KB</TableCell>
                <TableCell>
                  {d.validUntil ? formatDateFromISO(d.validUntil) : ""}
                  {isExpired(d) && (
                    <Chip size="small" color="secondary" label={formatMessage("facilities.expired")} style={{ marginLeft: 8 }} />
                  )}
                </TableCell>
                <TableCell>
                  {Object.entries(d.extra || {})
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(" · ")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Paper>
  );
};

/** What happened to the application: submissions and decisions. */
const _ApplicationHistoryPanel = ({ classes, edited }) => {
  const modulesManager = useModulesManager();
  const { formatMessage, formatDateTimeFromISO } = useTranslations(MODULE_NAME, modulesManager);
  if (!edited) return null;
  return (
    <Paper className={classes.paper}>
      <Grid container className={classes.paperHeader}>
        <Grid item xs={12} className={classes.item}>
          <Typography variant="h6">{formatMessage("wizard.history")}</Typography>
        </Grid>
      </Grid>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{formatMessage("staff.date")}</TableCell>
            <TableCell>{formatMessage("staff.status")}</TableCell>
            <TableCell>{formatMessage("staff.reviewer")}</TableCell>
            <TableCell>{formatMessage("staff.remarks")}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {edited.events.map((e, i) => (
            <TableRow key={i}>
              <TableCell>{e.createdAt ? formatDateTimeFromISO(e.createdAt) : ""}</TableCell>
              <TableCell>{e.toStatus ? formatMessage(`status.${e.toStatus}`) : ""}</TableCell>
              <TableCell>{e.reviewerName || ""}</TableCell>
              <TableCell>{e.remarks || ""}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
};

const enhance = combine(withTheme, withStyles(styles));
export const ApplicationMasterPanel = enhance(_ApplicationMasterPanel);
export const ApplicationDocumentsPanel = enhance(_ApplicationDocumentsPanel);
export const ApplicationHistoryPanel = enhance(_ApplicationHistoryPanel);
