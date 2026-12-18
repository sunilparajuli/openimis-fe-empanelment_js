import { graphql, graphqlWithVariables, formatPageQueryWithCount } from "@openimis/fe-core";

// the columns of the review queue
const APPLICATION_SUMMARY_PROJECTION = [
  "uuid",
  "applicationNo",
  "name",
  "hfCode",
  "category",
  "applicationType",
  "status",
  "submittedAt",
  "decidedAt",
  "districtName",
  "applicantEmail",
];

// the empanelled facilities: the latest approved application of each facility
const FACILITY_SUMMARY_PROJECTION = [
  "uuid",
  "applicationNo",
  "name",
  "hfCode",
  "category",
  "applicationType",
  "decidedAt",
  "hfContractStart",
  "hfContractEnd",
  "provinceName",
  "districtName",
  "localLevelName",
  "applicantEmail",
  "documents{uuid validUntil}",
];

const APPLICATION_FULL_PROJECTION = `
  uuid applicationNo applicationType category status name hfCode applicantEmail applicantPhone reviewerRemarks
  provinceName districtName localLevelName ward contactNumber officialEmail focalPersonName focalPersonPhone panNumber
  bankName bankBranchName bankAccountName bankAccountNumber approvedBeds submittedAt decidedAt
  problems checklist contractStart contractEnd hfContractStart hfContractEnd
  documents { uuid typeCode typeName originalName size validUntil extra downloadUrl }
  events { action toStatus reviewerName remarks createdAt }
`;

const HF_ACCESS_RESULT = "success message email password";

export function fetchApplicationSummaries(mm, filters) {
  const payload = formatPageQueryWithCount("empanelmentApplications", filters, APPLICATION_SUMMARY_PROJECTION);
  return graphql(payload, "EMPANELMENT_APPLICATIONS");
}

export function fetchFacilitySummaries(mm, filters) {
  const payload = formatPageQueryWithCount(
    "empanelmentApplications",
    ["latestApproved: true", ...filters],
    FACILITY_SUMMARY_PROJECTION,
  );
  return graphql(payload, "EMPANELMENT_FACILITIES");
}

export function fetchApplication(mm, uuid) {
  return graphqlWithVariables(
    `query ($uuid: UUID!) { empanelmentApplication(uuid: $uuid) { ${APPLICATION_FULL_PROJECTION} } }`,
    { uuid },
    "EMPANELMENT_APPLICATION",
  );
}

// fresh signed document links, without clearing the page (the document preview stays open)
export function refreshApplication(mm, uuid) {
  return graphqlWithVariables(
    `query ($uuid: UUID!) { empanelmentApplication(uuid: $uuid) { ${APPLICATION_FULL_PROJECTION} } }`,
    { uuid },
    "EMPANELMENT_APPLICATION_REFRESH",
  );
}

export function clearApplication() {
  return (dispatch) => dispatch({ type: "EMPANELMENT_APPLICATION_CLEAR" });
}

// start_review, return, approve or reject. hfCode: the health facility an approved application belongs to.
// contract ({ start, end }, ISO dates): approval, the contract period written on the facility of openIMIS.
export function decideApplication(uuid, action, remarks, hfCode, contract) {
  return graphqlWithVariables(
    `mutation ($uuid: UUID!, $action: String!, $remarks: String, $hfCode: String, $contractStart: Date,
               $contractEnd: Date) {
      decideEmpanelmentApplication(uuid: $uuid, action: $action, remarks: $remarks, hfCode: $hfCode,
                                   contractStart: $contractStart, contractEnd: $contractEnd) {
        success message application { ${APPLICATION_FULL_PROJECTION} }
      }
    }`,
    {
      uuid,
      action,
      remarks: remarks || null,
      hfCode: hfCode || null,
      contractStart: contract?.start || null,
      contractEnd: contract?.end || null,
    },
    "EMPANELMENT_DECIDE",
  );
}

export function fetchHfAccess(hfCode) {
  return graphqlWithVariables(
    `query ($hfCode: String!) {
      empanelmentHfAccess(hfCode: $hfCode) { exists email facilityName mustChangePassword accessChangedAt }
    }`,
    { hfCode },
    "EMPANELMENT_HF_ACCESS",
  );
}

export function generateHfAccess(hfCode, email, facilityName) {
  return graphqlWithVariables(
    `mutation ($hfCode: String!, $email: String!, $facilityName: String) {
      generateEmpanelmentHfAccess(hfCode: $hfCode, email: $email, facilityName: $facilityName) { ${HF_ACCESS_RESULT} }
    }`,
    { hfCode, email, facilityName: facilityName || "" },
    "EMPANELMENT_HF_ACCESS_MUTATION",
  );
}

export function resetHfPassword(hfCode) {
  return graphqlWithVariables(
    `mutation ($hfCode: String!) { resetEmpanelmentHfPassword(hfCode: $hfCode) { ${HF_ACCESS_RESULT} } }`,
    { hfCode },
    "EMPANELMENT_HF_ACCESS_MUTATION",
  );
}
