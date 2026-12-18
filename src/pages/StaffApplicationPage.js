import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button } from "@material-ui/core";
import { withTheme, withStyles } from "@material-ui/core/styles";
import {
  combine,
  Form,
  Helmet,
  historyPush,
  ProgressOrError,
  useModulesManager,
  useParams,
  useTranslations,
  withHistory,
} from "@openimis/fe-core";
import { clearApplication, decideApplication, fetchApplication, refreshApplication } from "../actions";
import { ApplicationDocumentsPanel, ApplicationHistoryPanel, ApplicationMasterPanel } from "../components/ApplicationPanels";
import DecisionDialog from "../components/DecisionDialog";
import { DECISIONS, hasRight, MODULE_NAME, RIGHT_EMPANELMENT_DECIDE, ROUTE_STAFF_FACILITY } from "../constants";

const styles = (theme) => ({
  page: theme.page,
});

/** HIB staff: one empanelment application, read only, with the decisions the reviewer may take. */
const StaffApplicationPage = ({ classes, history, match }) => {
  const modulesManager = useModulesManager();
  const dispatch = useDispatch();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const params = useParams();
  const uuid = match?.params?.uuid || params?.uuid;
  const fromFacilities = (match?.path || history.location.pathname).includes(ROUTE_STAFF_FACILITY);
  const rights = useSelector((s) => s.core?.user?.i_user?.rights) || [];
  const { fetchingApplication, application, errorApplication, submittingDecision, errorDecision } = useSelector(
    (s) => s.empanelment,
  );
  const [decision, setDecision] = useState(null);

  useEffect(() => {
    if (uuid) dispatch(fetchApplication(modulesManager, uuid));
    return () => dispatch(clearApplication());
  }, [uuid]);

  const back = () =>
    historyPush(
      modulesManager,
      history,
      fromFacilities ? "empanelment.route.facilities" : "empanelment.route.applications",
    );

  // fresh signed document links for the preview (they are valid a few minutes); answers the application as GraphQL has it
  const refresh = async () => {
    const response = await dispatch(refreshApplication(modulesManager, uuid));
    return response?.payload?.data?.empanelmentApplication || null;
  };

  const confirm = async (d, remarks, hfCode, contract) => {
    const response = await dispatch(decideApplication(uuid, d.action, remarks, hfCode, contract));
    const result = response?.payload?.data?.decideEmpanelmentApplication;
    if (result?.success) setDecision(null);
  };

  const actions =
    application && hasRight(rights, RIGHT_EMPANELMENT_DECIDE)
      ? DECISIONS.filter((d) => d.from.includes(application.status)).map((d) => ({
          button: (
            <Button
              variant={d.action === "approve" || d.action === "start_review" ? "contained" : "outlined"}
              color={d.action === "reject" ? "secondary" : "primary"}
              disabled={submittingDecision}
              onClick={() => setDecision(d)}
            >
              {formatMessage(`staff.action.${d.action}`)}
            </Button>
          ),
          tooltip: formatMessage(`staff.action.${d.action}`),
        }))
      : [];

  return (
    <div className={classes.page}>
      <Helmet
        title={formatMessageWithValues("staff.application.pageTitle", {
          applicationNo: application?.applicationNo || "",
        })}
      />
      <ProgressOrError progress={fetchingApplication} error={errorApplication} />
      {application && (
        <Form
          module={MODULE_NAME}
          edited_id={application.uuid}
          edited={application}
          title="staff.application.title"
          titleParams={{ name: application.name, applicationNo: application.applicationNo }}
          back={back}
          actions={actions}
          HeadPanel={ApplicationMasterPanel}
          Panels={[ApplicationDocumentsPanel, ApplicationHistoryPanel]}
          readOnly
          onRefresh={refresh}
          onEditedChanged={() => {}}
        />
      )}
      <DecisionDialog
        decision={decision}
        application={application}
        submitting={submittingDecision}
        error={errorDecision}
        onConfirm={confirm}
        onClose={() => setDecision(null)}
      />
    </div>
  );
};

export default combine(withTheme, withStyles(styles), withHistory)(StaffApplicationPage);
