export const MODULE_NAME = "empanelment";

// IMIS rights of the HIB reviewers (see the backend module configuration)
export const RIGHT_EMPANELMENT_VIEW = 162001;
export const RIGHT_EMPANELMENT_DECIDE = 162002;
// the Edit Health Facility right of the location module: it also lets staff generate access / reset the password
export const RIGHT_HEALTH_FACILITY_EDIT = 121103;

export const CATEGORIES = ["GOV", "PRV", "COM", "EYE"];
export const APPLICATION_TYPES = ["N", "R", "U", "S", "C"];
export const STATUSES = ["S", "U", "R", "A", "X"];

export const ROUTE_HOME = "empanelment/home";
export const ROUTE_AUTH = "empanelment/auth";
export const ROUTE_APPLICATIONS = "empanelment/applications";
export const ROUTE_APPLICATION = "empanelment/application";
export const ROUTE_TRACK = "empanelment/track";
export const ROUTE_STAFF_APPLICATIONS = "empanelment/staff/applications";
export const ROUTE_STAFF_APPLICATION = "empanelment/staff/application";
export const ROUTE_STAFF_FACILITIES = "empanelment/staff/facilities";

export const STATUS_COLORS = { D: "default", S: "primary", U: "primary", R: "secondary", A: "default", X: "secondary" };
