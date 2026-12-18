import messages_en from "./translations/en.json";
import { reducer } from "./reducer";
import LoginPageLink from "./components/LoginPageLink";
import EmpanelmentMainMenu from "./menus/EmpanelmentMainMenu";
import HomePage from "./pages/HomePage";
import AuthPage from "./pages/AuthPage";
import ApplicationsPage from "./pages/ApplicationsPage";
import ApplicationPage from "./pages/ApplicationPage";
import TrackPage from "./pages/TrackPage";
import StaffApplicationsPage from "./pages/StaffApplicationsPage";
import StaffApplicationPage from "./pages/StaffApplicationPage";
import EmpanelledFacilitiesPage from "./pages/EmpanelledFacilitiesPage";
import HealthFacilityAccessPanel from "./components/HealthFacilityAccessPanel";
import {
  MODULE_NAME,
  RIGHT_EMPANELMENT_VIEW,
  ROUTE_APPLICATION,
  ROUTE_APPLICATIONS,
  ROUTE_AUTH,
  ROUTE_HOME,
  ROUTE_STAFF_APPLICATION,
  ROUTE_STAFF_APPLICATIONS,
  ROUTE_STAFF_FACILITIES,
  ROUTE_STAFF_FACILITY,
  ROUTE_TRACK,
} from "./constants";

const DEFAULT_CONFIG = {
  translations: [{ key: "en", messages: messages_en }],
  reducers: [{ key: MODULE_NAME, reducer }],
  // the public part: reachable without an IMIS login (the login page links to it)
  "core.UnauthenticatedRouter": [
    { path: ROUTE_HOME, component: HomePage },
    { path: ROUTE_AUTH, component: AuthPage },
    { path: ROUTE_APPLICATIONS, component: ApplicationsPage },
    { path: ROUTE_APPLICATION + "/:uuid", component: ApplicationPage },
    { path: ROUTE_TRACK, component: TrackPage },
  ],
  "core.LoginPage": [LoginPageLink],
  // a panel on the health facility page: generate the login of the facility / reset its password
  "location.HealthFacility": [HealthFacilityAccessPanel],
  // the HIB part: IMIS login and rights
  "core.Router": [
    { path: ROUTE_STAFF_APPLICATIONS, component: StaffApplicationsPage, requiredRights: [RIGHT_EMPANELMENT_VIEW] },
    { path: ROUTE_STAFF_FACILITIES, component: EmpanelledFacilitiesPage, requiredRights: [RIGHT_EMPANELMENT_VIEW] },
    { path: ROUTE_STAFF_APPLICATION + "/:uuid", component: StaffApplicationPage, requiredRights: [RIGHT_EMPANELMENT_VIEW] },
    { path: ROUTE_STAFF_FACILITY + "/:uuid", component: StaffApplicationPage, requiredRights: [RIGHT_EMPANELMENT_VIEW] },
  ],
  refs: [
    { key: "empanelment.route.applications", ref: ROUTE_STAFF_APPLICATIONS },
    { key: "empanelment.route.application", ref: ROUTE_STAFF_APPLICATION },
    { key: "empanelment.route.facilities", ref: ROUTE_STAFF_FACILITIES },
    { key: "empanelment.route.facility", ref: ROUTE_STAFF_FACILITY },
  ],
  "core.MainMenu": [{ name: "EmpanelmentMainMenu", component: EmpanelmentMainMenu }],
};

export const EmpanelmentModule = (cfg) => ({ ...DEFAULT_CONFIG, ...cfg });
export { MODULE_NAME };
