import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { withTheme, withStyles } from "@material-ui/core/styles";
import {
  clearCurrentPaginationPage,
  combine,
  Helmet,
  historyPush,
  useModulesManager,
  useTranslations,
  withHistory,
} from "@openimis/fe-core";
import ApplicationSearcher from "../components/ApplicationSearcher";
import { MODULE_NAME } from "../constants";

const styles = (theme) => ({
  page: theme.page,
});

/** HIB staff: the review queue of the empanelment applications. */
const StaffApplicationsPage = ({ classes, history }) => {
  const modulesManager = useModulesManager();
  const dispatch = useDispatch();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  const module = useSelector((s) => s.core?.savedPagination?.module);

  useEffect(() => {
    if (module !== MODULE_NAME) dispatch(clearCurrentPaginationPage());
  }, [module]);

  const open = (application, newTab = false) =>
    historyPush(modulesManager, history, "empanelment.route.application", [application.uuid], newTab);

  return (
    <div className={classes.page}>
      <Helmet title={formatMessage("staff.title")} />
      <ApplicationSearcher cacheFiltersKey="empanelmentApplicationsPageFiltersCache" onDoubleClick={open} />
    </div>
  );
};

export default combine(withTheme, withStyles(styles), withHistory)(StaffApplicationsPage);
