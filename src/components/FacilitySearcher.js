import React, { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button, Chip, Tooltip } from "@material-ui/core";
import { Tab as TabIcon } from "@material-ui/icons";
import { Searcher, useModulesManager, useTranslations } from "@openimis/fe-core";
import { fetchFacilitySummaries } from "../actions";
import { daysUntil, DEFAULT_CONTRACT_WINDOW_DAYS, MODULE_NAME } from "../constants";
import ApplicationFilters from "./ApplicationFilters";
import { facilityLabel, filtersToQueryParams } from "./ApplicationSearcher";

// the empanelled facilities are all approved: no status filter, but a filter on the contract of the facility
const FacilityFilters = (props) => <ApplicationFilters {...props} withStatus={false} withContract />;

const location = (a) => [a.provinceName, a.districtName, a.localLevelName].filter(Boolean).join(" / ");
export const isExpired = (d) => !!d.validUntil && new Date(d.validUntil) < new Date(new Date().toDateString());

/** The empanelled health facilities: each facility once (its last approved application). */
const FacilitySearcher = ({ cacheFiltersKey, onDoubleClick }) => {
  const modulesManager = useModulesManager();
  const dispatch = useDispatch();
  const { formatMessage, formatMessageWithValues, formatDateFromISO } = useTranslations(MODULE_NAME, modulesManager);
  const { fetchingFacilities, fetchedFacilities, facilities, facilitiesPageInfo, errorFacilities } = useSelector(
    (s) => s.empanelment,
  );

  const window = modulesManager.getConf("fe-empanelment", "contractRenewalWindowDays", DEFAULT_CONTRACT_WINDOW_DAYS);

  // the end of the contract of the facility in openIMIS, flagged when it has ended or ends within the renewal window
  const contractEnd = (a) => {
    if (!a.hfContractEnd) return formatMessage("contract.none");
    const days = daysUntil(a.hfContractEnd);
    let chip = null;
    if (days < 0) chip = <Chip size="small" color="secondary" label={formatMessage("contract.ended")} />;
    else if (days <= window)
      chip = (
        <Chip
          size="small"
          style={{ background: "#ed6c02", color: "#fff" }}
          label={formatMessageWithValues("contract.endsInDays", { days })}
        />
      );
    return (
      <span style={{ whiteSpace: "nowrap" }}>
        {formatDateFromISO(a.hfContractEnd)} {chip}
      </span>
    );
  };

  const fetch = useCallback((prms) => dispatch(fetchFacilitySummaries(modulesManager, prms)), [modulesManager]);

  const headers = () => [
    "staff.facility",
    "staff.category",
    "facilities.location",
    "facilities.empanelledOn",
    "contract.endColumn",
    "staff.documents",
    "facilities.expiredDocuments",
    "",
  ];

  const sorts = () => [
    ["name", true],
    ["category", true],
    null,
    ["decided_at", false],
    ["hf_contract_end", true],
    null,
    null,
  ];

  const itemFormatters = () => [
    (a) => facilityLabel(a),
    (a) => formatMessage(`category.${a.category}`),
    (a) => location(a),
    (a) => (a.decidedAt ? formatDateFromISO(a.decidedAt) : ""),
    contractEnd,
    (a) => (a.documents || []).length,
    (a) => {
      const expired = (a.documents || []).filter(isExpired).length;
      return expired ? <Chip size="small" color="secondary" label={expired} /> : "";
    },
    (a) => (
      <Tooltip title={formatMessage("staff.openNewTab")}>
        <Button size="small" startIcon={<TabIcon />} onClick={() => onDoubleClick(a, true)}>
          {formatMessage("facilities.details")}
        </Button>
      </Tooltip>
    ),
  ];

  return (
    <Searcher
      module={MODULE_NAME}
      cacheFiltersKey={cacheFiltersKey}
      FilterPane={FacilityFilters}
      fetch={fetch}
      items={facilities}
      itemsPageInfo={facilitiesPageInfo}
      fetchingItems={fetchingFacilities}
      fetchedItems={fetchedFacilities}
      errorItems={errorFacilities}
      tableTitle={formatMessageWithValues("facilities.searcher.title", { count: facilitiesPageInfo?.totalCount ?? 0 })}
      headers={headers}
      itemFormatters={itemFormatters}
      sorts={sorts}
      defaultOrderBy="-decided_at"
      rowIdentifier={(a) => a.uuid}
      onDoubleClick={(a) => onDoubleClick(a)}
      filtersToQueryParams={filtersToQueryParams}
      rowsPerPageOptions={[10, 20, 50, 100]}
      defaultPageSize={20}
    />
  );
};

export default FacilitySearcher;
