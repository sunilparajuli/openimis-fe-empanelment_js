# @openimis/fe-empanelment

Frontend of the **hospital empanelment** module of the HIB openIMIS system. It has two parts:

* a **public portal** (no IMIS login) where a health facility creates an account, fills in an application, uploads its documents, submits it and follows its status;
* a **HIB review area** (IMIS login and rights) where reviewers see the submitted applications, check the documents and decide.

The backend is `openimis-hib-empanelment_py`. User-facing documentation and the full integration guide are in `Documents/Hospital-Empanelment/` (`Empanelment_Module_Documentation.md`, `Empanelment_Integration_Guide.md`).

## Pages

| Route (under `/front`) | Page | Access |
|---|---|---|
| `/empanelment/home` | Portal home: the steps, apply / track buttons | public |
| `/empanelment/auth` | Log in / create account | public |
| `/empanelment/applications` | My applications, new application dialog | applicant |
| `/empanelment/application/<uuid>` | Wizard: facility profile, documents, review and submit | applicant |
| `/empanelment/track` | Status by Application ID and email | public |
| `/empanelment/staff/applications` | Review queue: search, status and category filters, paging | right 162001 |
| `/empanelment/staff/application/<uuid>` | Application detail and decisions | right 162001 (decisions: 162002) |

The **login page** shows a *Hospital Empanelment* button (contributed to the core `core.LoginPage` slot) that opens `/empanelment/home`, so the portal is reachable before logging in.

## Source layout

| Path | Content |
|---|---|
| `src/index.js` | The module configuration: contribution points (below), translations. |
| `src/constants.js` | Routes, rights, category / type / status codes. |
| `src/api.js` | `api()` for the public REST API (applicant token kept in `sessionStorage`) and `staffGraphql()` for the staff GraphQL API. |
| `src/pages/` | `HomePage`, `AuthPage`, `ApplicationsPage`, `ApplicationPage` (wizard), `TrackPage`, `StaffApplicationsPage`, `StaffApplicationPage`. |
| `src/components/` | `PublicLayout` (frame of the public pages), `LoginPageLink`, `ProfileStep` (profile form with cascading location lists), `DocumentsStep` (the checklist with upload, validity date and extra values). |
| `src/menus/EmpanelmentMainMenu.js` | The *Empanelment* menu entry, shown only to users with right 162001. |
| `src/translations/en.json` | English texts (keys `empanelment.*`). |

## Contribution points (`src/index.js`)

| Key | Used for |
|---|---|
| `core.UnauthenticatedRouter` | The public routes (reachable without login). |
| `core.LoginPage` | The login-page button. |
| `core.Router` | The staff routes, with `requiredRights: [162001]`. |
| `core.MainMenu` | The HIB menu entry. |
| `translations` | `en.json`. |

## How it talks to the backend

* **Applicants:** REST at `${baseApiUrl}/empanelment/...` with `Authorization: Applicant <token>`. The token is kept in the browser tab only (`sessionStorage`), never in a cookie.
* **Reviewers:** GraphQL at `${baseApiUrl}/graphql` with the IMIS session (cookie). The queue uses `empanelmentApplications`, the detail `empanelmentApplication`, and decisions `decideEmpanelmentApplication`. Documents open through the signed `downloadUrl` returned with each document.

## Integration

1. Register the module in the assembly `openimis-fe_js`:
   * `openimis.json` → `modules`: `{ "name": "EmpanelmentModule", "npm": "@openimis/fe-empanelment@>=v1.0.0" }`
   * `package.json` → `dependencies`: `"@openimis/fe-empanelment": "file:../openimis-fe-empanelment_js"` (`link:` for local development)
2. Build and link, then regenerate the assembly's module list:
   ```
   yarn build && yarn link                       # in this module
   yarn link "@openimis/fe-empanelment"          # in openimis-fe_js
   yarn load-config && yarn start                # in openimis-fe_js
   ```
   (`link_all_modules.sh` in the monorepo root links all modules.)
3. The core login page must render the `core.LoginPage` contributions (`openimis-fe-core_js/src/pages/LoginPage.js`); rebuild core after pulling that change.
4. Deploy the **backend first**, give the reviewers rights 162001 / 162002, and verify (see the integration guide).

## Development notes

* **Router hooks:** import `useHistory`, `useParams` from `@openimis/fe-core`, not from `react-router-dom`. A module that resolves its own copy of `react-router` gets a different context and `useHistory()` returns `undefined`.
* **Build:** `yarn build` (rollup). It needs the usual module dev dependencies (`yarn install`); `@openimis/*`, `react*` and `@material-ui/*` are externals provided by the assembly.
* **Status codes** shown in the UI are the backend codes: `D` draft, `S` submitted, `U` under review, `R` returned, `A` approved, `X` rejected; categories `GOV`, `PRV`, `COM`, `EYE`; types `N`, `R`, `U`, `S`, `C`.
* **Adding a language:** add `src/translations/<lang>.json` with the keys of `en.json` and register it in `index.js`.

## Not included yet

Nepali translations, a confirmation dialog on submit (the browser's confirm box is used), notifications, the existing-facilities views (renewal due, expired, delisted), staffing tables, email verification and password reset.
