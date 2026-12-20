# Web UX Discovery

## 1. Source files

| File | Lines |
|---|---:|
| `src/api/client.js` | 146 |
| `src/App.css` | 158 |
| `src/App.jsx` | 30 |
| `src/components/Layout.jsx` | 115 |
| `src/context/AuthContext.js` | 2 |
| `src/context/AuthContext.jsx` | 41 |
| `src/context/useAuth.js` | 7 |
| `src/index.css` | 812 |
| `src/main.jsx` | 16 |
| `src/pages/AdminPage.jsx` | 297 |
| `src/pages/CampsPage.jsx` | 451 |
| `src/pages/ComparePage.jsx` | 125 |
| `src/pages/DashboardPage.jsx` | 346 |
| `src/pages/HomePage.jsx` | 198 |
| `src/pages/MapPage.jsx` | 284 |
| `src/pages/ResourcesPage.jsx` | 125 |
| `src/pages/SurveyPage.jsx` | 440 |
| `src/survey/surveyConfig.js` | 128 |

## 2. Routes and shell

- `App.jsx` lazy-loads all pages under a shared `Layout`.
- `/` Home, `/map`, `/dashboard`, `/compare`, `/resources`, `/camps`, `/survey`, `/admin`; unknown routes redirect to `/`.
- `Layout.jsx` builds desktop/mobile navigation from a static links array, shows Admin only for `role === 'ADMIN'`, and shows the login or logged-in account controls.
- Login is a modal with Escape close and backdrop close. `AuthProvider` restores `swasthya-setu-auth`, posts to `/api/auth/login`, and stores user/token fields.

## 3. CSS approach

- `main.jsx` imports `index.css`, then Leaflet CSS.
- `index.css` is the primary design system and contains broad component/page styles, including the shell, responsive navigation, forms, tables, cards, map, and breakpoint rules. It is 812 lines and uses custom CSS plus `@media`.
- `App.css` is legacy/template styling and is not imported by `main.jsx`.
- Tailwind is present as a dependency/Vite plugin but no Tailwind utility usage was found in the source snapshot.

## 4. API client

- `apiRequest` builds JSON/auth headers, reads the stored auth token, calls `VITE_API_BASE_URL`, returns JSON/text, and throws `ApiError` for non-success responses.
- It does not centrally clear authentication on 401. `clearStoredAuth` exists, but callers must implement session clearing.
- Exports cover legacy and v2 resources, localities, summaries, trends, comparisons, impact, camps, survey submission, and camp outcomes.
- `unwrapCollection`, `queryString`, auth storage, and URL encoding helpers are exported.

## 5. Map

- `MapPage.jsx` uses React-Leaflet `MapContainer`, `TileLayer`, `CircleMarker`, `Marker`, and `Popup`.
- It loads v2 localities plus resources, and the selected locality trend for 12 weeks.
- It currently uses OpenStreetMap tiles and React-Leaflet popups; resources are optional and verified filtering is applied.
- Existing state mixes map rendering, locality ranking, trend charts, band formatting, and demo selection.

## 6. Main pages

- `CampsPage`: camp list/filter, publish form, recommendations, impact, outcome, and outcome/impact sheets.
- `ResourcesPage`: public resource list, filters, and authenticated resource suggestion.
- `DashboardPage`: v2 summary/localities/trends, Recharts, role-based export, and a 12-week locality trend panel.
- `ComparePage`: v2 locality selection and v2 compare response, rendered as grouped data cards/charts.

## 7. Duplication and hard-coding

- Rate, delta, band, demo, and status formatting is repeated across pages.
- Demo inclusion is managed locally instead of by shared context.
- Auth, 401 handling, loading/error states, and network calls are repeated.
- `MapPage`, `CampsPage`, and `DashboardPage` duplicate locality loading and trend shaping.
- Navigation, route definitions, and role checks are local and should be centralized during the shell upgrade.
