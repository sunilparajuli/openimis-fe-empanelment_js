export const MODULE_NAME = "empanelment";

// IMIS rights of the HIB reviewers (see the backend module configuration)
export const RIGHT_EMPANELMENT_VIEW = 162001;
export const RIGHT_EMPANELMENT_DECIDE = 162002;
// the Edit Health Facility right of the location module: it also lets staff generate access / reset the password
export const RIGHT_HEALTH_FACILITY_EDIT = 121103;

export const CATEGORIES = ["GOV", "PRV", "COM", "EYE"];
export const APPLICATION_TYPES = ["N", "R", "U", "S", "C"];
// the statuses HIB sees: drafts (D) are not visible to staff
export const STATUSES = ["S", "U", "R", "A", "X"];
export const STATUS_APPROVED = "A";

// the decisions of a reviewer: the statuses each one is offered in, and whether remarks are required
export const DECISIONS = [
  { action: "start_review", from: ["S"], remarks: false },
  { action: "approve", from: ["U"], remarks: false },
  { action: "return", from: ["S", "U"], remarks: true },
  { action: "reject", from: ["U"], remarks: true },
];

// public portal (no IMIS login)
export const ROUTE_HOME = "empanelment/home";
export const ROUTE_AUTH = "empanelment/auth";
export const ROUTE_APPLICATIONS = "empanelment/applications";
export const ROUTE_APPLICATION = "empanelment/application";
export const ROUTE_TRACK = "empanelment/track";
// HIB staff (IMIS login)
export const ROUTE_STAFF_APPLICATIONS = "empanelment/staff/applications";
export const ROUTE_STAFF_APPLICATION = "empanelment/staff/application";
export const ROUTE_STAFF_FACILITIES = "empanelment/staff/facilities";
// the same application page, opened from the empanelled facilities (its back button returns there)
export const ROUTE_STAFF_FACILITY = "empanelment/staff/facility";

export const STATUS_COLORS = { D: "default", S: "primary", U: "primary", R: "secondary", A: "default", X: "secondary" };

export const hasRight = (rights, right) => (rights || []).map(String).includes(String(right));

// the contract filter of the empanelled facilities (the contract of the facility in openIMIS)
export const CONTRACT_FILTERS = ["ending", "ended", "none"];
export const DEFAULT_CONTRACT_WINDOW_DAYS = 60;

const DAY = 24 * 60 * 60 * 1000;
const dayOf = (iso) => new Date(`${String(iso).slice(0, 10)}T00:00:00`);
const today = () => new Date(new Date().toDateString());
/** Days from today to an ISO date (negative: past). */
export const daysUntil = (iso) => (iso ? Math.round((dayOf(iso) - today()) / DAY) : null);
const isoOf = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** An ISO date (YYYY-MM-DD) moved by a number of days. */
export const addDays = (iso, days) => {
  const d = dayOf(iso);
  d.setDate(d.getDate() + days);
  return isoOf(d);
};
/** Today in the local time of the browser (not UTC). */
export const todayIso = () => isoOf(new Date());
