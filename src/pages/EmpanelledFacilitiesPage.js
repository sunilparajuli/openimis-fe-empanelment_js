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
import FacilitySearcher from "../components/FacilitySearcher";
import { MODULE_NAME } from "../constants";

const styles = (theme) => ({
  page: theme.page,
});

/** HIB staff: the empanelled health facilities, each once (its last approved application). */
const EmpanelledFacilitiesPage = ({ classes, history }) => {
  const modulesManager = useModulesManager();
  const dispatch = useDispatch();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  const module = useSelector((s) => s.core?.savedPagination?.module);

  useEffect(() => {
    if (module !== MODULE_NAME) dispatch(clearCurrentPaginationPage());
  }, [module]);

  // opened on the facility route, so the back button of the application returns to this list
  const open = (application, newTab = false) =>
    historyPush(modulesManager, history, "empanelment.route.facility", [application.uuid], newTab);

  return (
    <div className={classes.page}>
      <Helmet title={formatMessage("facilities.title")} />
      <FacilitySearcher cacheFiltersKey="empanelmentFacilitiesPageFiltersCache" onDoubleClick={open} />
    </div>
  );
};

export default combine(withTheme, withStyles(styles), withHistory)(EmpanelledFacilitiesPage);
