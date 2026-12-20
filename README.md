# SwasthyaSetu Web Command Center

[![Web CI](https://github.com/subashsah10/swasthya-setu-web/actions/workflows/ci.yml/badge.svg)](https://github.com/subashsah10/swasthya-setu-web/actions/workflows/ci.yml)

Community healthcare planning interface built with Vite and React. Summary analytics, localities, comparison profiles, camps, resources, authentication, survey submissions, CSV export, and administration use the Spring Boot REST API; dashboard and map data is not generated in the frontend.

The Admin Command Center requires an active `ADMIN` session. NGO and Admin sessions can publish health camps; both roles can export aggregated analytics.

## Run locally

1. Start the Spring Boot backend at `http://localhost:8080`.
2. Install frontend dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` if the backend uses another URL.
4. Start the app with `npm run dev`.

The app uses Tailwind CSS 4 through its official Vite plugin. Leaflet map tiles are provided by OpenStreetMap.

## Checks

- `npm run build` creates the production bundle.
- `npm run lint` runs Oxlint.

## Shareable view state

The command palette copies the current route and query state, and makes the demo setting explicit with `demo=1` or `demo=0`. Map links can include `locality`, `layer`, `barrier`, `layers`, `week`, `compare`, and `tour`. Compare selection uses `l`. Camp workspace tabs use `tab`. Other active view filters are retained in the link unless their parameter name contains `token`, `password`, `secret`, or `authorization`.
