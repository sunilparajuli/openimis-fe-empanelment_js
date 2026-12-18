import { formatServerError, formatGraphQLError, parseData, pageInfo } from "@openimis/fe-core";

const parseJson = (v) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch (e) {
    return null;
  }
};

// problems / checklist and the extra fields of the documents come as JSON strings
export const normalizeApplication = (a) =>
  a
    ? {
        ...a,
        problems: parseJson(a.problems) || [],
        checklist: parseJson(a.checklist) || [],
        documents: (a.documents || []).map((d) => ({ ...d, extra: parseJson(d.extra) || {} })),
        events: a.events || [],
      }
    : null;

const initialState = {
  fetchingApplications: false,
  fetchedApplications: false,
  applications: [],
  applicationsPageInfo: { totalCount: 0 },
  errorApplications: null,

  fetchingFacilities: false,
  fetchedFacilities: false,
  facilities: [],
  facilitiesPageInfo: { totalCount: 0 },
  errorFacilities: null,

  fetchingApplication: false,
  fetchedApplication: false,
  application: null,
  errorApplication: null,

  submittingDecision: false,
  errorDecision: null,

  fetchingHfAccess: false,
  hfAccess: null,
  errorHfAccess: null,
  submittingHfAccess: false,
};

export const reducer = (state = initialState, action) => {
  switch (action.type) {
    case "EMPANELMENT_APPLICATIONS_REQ":
      return { ...state, fetchingApplications: true, fetchedApplications: false, applications: [], errorApplications: null };
    case "EMPANELMENT_APPLICATIONS_RESP":
      return {
        ...state,
        fetchingApplications: false,
        fetchedApplications: true,
        applications: parseData(action.payload.data?.empanelmentApplications),
        applicationsPageInfo: pageInfo(action.payload.data?.empanelmentApplications),
        errorApplications: formatGraphQLError(action.payload),
      };
    case "EMPANELMENT_APPLICATIONS_ERR":
      return { ...state, fetchingApplications: false, errorApplications: formatServerError(action.payload) };

    case "EMPANELMENT_FACILITIES_REQ":
      return { ...state, fetchingFacilities: true, fetchedFacilities: false, facilities: [], errorFacilities: null };
    case "EMPANELMENT_FACILITIES_RESP":
      return {
        ...state,
        fetchingFacilities: false,
        fetchedFacilities: true,
        facilities: parseData(action.payload.data?.empanelmentApplications),
        facilitiesPageInfo: pageInfo(action.payload.data?.empanelmentApplications),
        errorFacilities: formatGraphQLError(action.payload),
      };
    case "EMPANELMENT_FACILITIES_ERR":
      return { ...state, fetchingFacilities: false, errorFacilities: formatServerError(action.payload) };

    case "EMPANELMENT_APPLICATION_REQ":
      return { ...state, fetchingApplication: true, fetchedApplication: false, application: null, errorApplication: null };
    case "EMPANELMENT_APPLICATION_RESP": {
      const error = formatGraphQLError(action.payload);
      const application = normalizeApplication(action.payload.data?.empanelmentApplication);
      return {
        ...state,
        fetchingApplication: false,
        fetchedApplication: true,
        application,
        errorApplication: error || (application ? null : { message: "Application not found." }),
      };
    }
    case "EMPANELMENT_APPLICATION_ERR":
      return { ...state, fetchingApplication: false, errorApplication: formatServerError(action.payload) };
    case "EMPANELMENT_APPLICATION_REFRESH_RESP": {
      const application = normalizeApplication(action.payload.data?.empanelmentApplication);
      return application ? { ...state, application } : state;
    }
    case "EMPANELMENT_APPLICATION_CLEAR":
      return {
        ...state,
        fetchingApplication: false,
        fetchedApplication: false,
        application: null,
        errorApplication: null,
        errorDecision: null,
      };

    case "EMPANELMENT_DECIDE_REQ":
      return { ...state, submittingDecision: true, errorDecision: null };
    case "EMPANELMENT_DECIDE_RESP": {
      const result = action.payload.data?.decideEmpanelmentApplication;
      const error = formatGraphQLError(action.payload) || (result && !result.success ? { message: result.message } : null);
      return {
        ...state,
        submittingDecision: false,
        errorDecision: error,
        // the decision answers with the application as it is now stored
        application: !error && result?.application ? normalizeApplication(result.application) : state.application,
      };
    }
    case "EMPANELMENT_DECIDE_ERR":
      return { ...state, submittingDecision: false, errorDecision: formatServerError(action.payload) };

    case "EMPANELMENT_HF_ACCESS_REQ":
      return { ...state, fetchingHfAccess: true, hfAccess: null, errorHfAccess: null };
    case "EMPANELMENT_HF_ACCESS_RESP":
      return {
        ...state,
        fetchingHfAccess: false,
        hfAccess: action.payload.data?.empanelmentHfAccess || null,
        errorHfAccess: formatGraphQLError(action.payload),
      };
    case "EMPANELMENT_HF_ACCESS_ERR":
      return { ...state, fetchingHfAccess: false, errorHfAccess: formatServerError(action.payload) };

    case "EMPANELMENT_HF_ACCESS_MUTATION_REQ":
      return { ...state, submittingHfAccess: true };
    case "EMPANELMENT_HF_ACCESS_MUTATION_RESP":
    case "EMPANELMENT_HF_ACCESS_MUTATION_ERR":
      return { ...state, submittingHfAccess: false };

    default:
      return state;
  }
};
