import React, { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button, Chip, Tooltip } from "@material-ui/core";
import { Tab as TabIcon } from "@material-ui/icons";
import { Searcher, useModulesManager, useTranslations } from "@openimis/fe-core";
import { fetchApplicationSummaries } from "../actions";
import { MODULE_NAME, STATUS_COLORS } from "../constants";
import ApplicationFilters from "./ApplicationFilters";

// cursor paging and sorting, as the other openIMIS searchers send them
export const filtersToQueryParams = (state) => {
  const prms = Object.keys(state.filters)
    .filter((f) => !!state.filters[f].filter)
    .map((f) => state.filters[f].filter);
  if (!state.beforeCursor && !state.afterCursor) prms.push(`first: ${state.pageSize}`);
  if (state.afterCursor) prms.push(`after: "${state.afterCursor}"`, `first: ${state.pageSize}`);
  if (state.beforeCursor) prms.push(`before: "${state.beforeCursor}"`, `last: ${state.pageSize}`);
  if (state.orderBy) prms.push(`orderBy: ["${state.orderBy}"]`);
  return prms;
};

export const facilityLabel = (a) => (a.hfCode ? `${a.name} (${a.hfCode})` : a.name);

/** The review queue of HIB: the submitted applications (drafts are not visible). */
const ApplicationSearcher = ({ cacheFiltersKey, onDoubleClick }) => {
  const modulesManager = useModulesManager();
  const dispatch = useDispatch();
  const { formatMessage, formatMessageWithValues, formatDateFromISO } = useTranslations(MODULE_NAME, modulesManager);
  const { fetchingApplications, fetchedApplications, applications, applicationsPageInfo, errorApplications } =
    useSelector((s) => s.empanelment);

  const fetch = useCallback((prms) => dispatch(fetchApplicationSummaries(modulesManager, prms)), [modulesManager]);

  const headers = () => [
    "wizard.applicationNo",
    "staff.facility",
    "staff.category",
    "staff.applicationType",
    "staff.status",
    "staff.submitted",
    "staff.decided",
    "",
  ];

  // the backend orders on these fields (snake case)
  const sorts = () => [
    ["application_no", true],
    ["name", true],
    ["category", true],
    null,
    ["status", true],
    ["submitted_at", false],
    ["decided_at", false],
  ];

  const itemFormatters = () => [
    (a) => a.applicationNo,
    (a) => facilityLabel(a),
    (a) => formatMessage(`category.${a.category}`),
    (a) => formatMessage(`type.${a.applicationType}`),
    (a) => <Chip size="small" color={STATUS_COLORS[a.status]} label={formatMessage(`status.${a.status}`)} />,
    (a) => (a.submittedAt ? formatDateFromISO(a.submittedAt) : ""),
    (a) => (a.decidedAt ? formatDateFromISO(a.decidedAt) : ""),
    (a) => (
      <Tooltip title={formatMessage("staff.openNewTab")}>
        <Button size="small" startIcon={<TabIcon />} onClick={() => onDoubleClick(a, true)}>
          {formatMessage("staff.open")}
        </Button>
      </Tooltip>
    ),
  ];

  return (
    <Searcher
      module={MODULE_NAME}
      cacheFiltersKey={cacheFiltersKey}
      FilterPane={ApplicationFilters}
      fetch={fetch}
      items={applications}
      itemsPageInfo={applicationsPageInfo}
      fetchingItems={fetchingApplications}
      fetchedItems={fetchedApplications}
      errorItems={errorApplications}
      tableTitle={formatMessageWithValues("staff.searcher.title", { count: applicationsPageInfo?.totalCount ?? 0 })}
      headers={headers}
      itemFormatters={itemFormatters}
      sorts={sorts}
      defaultOrderBy="-submitted_at"
      rowIdentifier={(a) => a.uuid}
      onDoubleClick={(a) => onDoubleClick(a)}
      filtersToQueryParams={filtersToQueryParams}
      rowsPerPageOptions={[10, 20, 50, 100]}
      defaultPageSize={20}
    />
  );
};

export default ApplicationSearcher;
