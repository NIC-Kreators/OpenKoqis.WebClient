# OpenKoqis WebClient

Web dashboard for **OpenKoqis** — an IoT platform for municipal solid-waste (TBO) container monitoring, fill-level forecasting, and garbage truck route optimization (Almaty, SanPiN RK).

## Ecosystem Architecture

`openkoqis-webclient` is part of a three-repository ecosystem with strict separation of responsibilities:

| Repository | Layer | Responsibilities |
| --- | --- | --- |
| **[NIC-Kreators/OpenKoqis.Embedded](https://github.com/NIC-Kreators/OpenKoqis.Embedded)** | Edge / Firmware | ESP32 / NB-IoT sensor acquisition, sonar physics, battery/temperature/smoke sensing, container fullness calculation (`fillLevelPct`), and telemetry transmission. |
| **[NIC-Kreators/OpenKoqis.Api](https://github.com/NIC-Kreators/OpenKoqis.Api)** | Backend / Domain | Telemetry ingestion, signal filtering (Hampel filter), anomaly & alert detection, persistence, auth & RBAC (`Humans` module), SanPiN compliance, ML forecasting, and route optimization (TruckBrain). |
| **`openkoqis-webclient` (this repo)** | Frontend / Client | Thin Nuxt 4 web client that authenticates against `OpenKoqis.Api`, renders operational state, and dispatches user actions. |

## Key Features

- **First-Launch Root Admin Wizard (`/setup/root-admin`)** — automatically shown when no Root Admin is configured on the server and locked once setup completes.
- **Authentication & RBAC (`/login`)** — bearer/refresh token flow and `resource:permission` UI gating aligned with `OpenKoqis.Api`.
- **Operational Dashboard (`/dashboard`)** — interactive Almaty OpenStreetMap view (Leaflet), container fullness & sensor telemetry, active alerts, pickup confirmation, TruckBrain optimized route with manual detours, and next-day ML fill-level forecasts.
- **Mock & Live API Modes** — runs out of the box with an in-memory mock backend (`MockOpenKoqisApi`) or connects directly to `OpenKoqis.Api` (`HttpOpenKoqisApi`).

## Tech Stack

- **Nuxt 4** + **Vue 3** (`<script setup lang="ts">`) + **TypeScript**
- **Leaflet** (OpenStreetMap tiles centered on Almaty)
- **Lucide Vue Next** icons
- **Plain CSS** with semantic theme custom properties (`app/assets/css/main.css`), dark default + light monitoring theme

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Run in development

By default, the app starts with the built-in mock API (`NUXT_PUBLIC_USE_MOCK_API=true`):

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To connect to a running `OpenKoqis.Api` instance:

```bash
NUXT_PUBLIC_USE_MOCK_API=false NUXT_PUBLIC_API_BASE_URL=http://localhost:5000 npm run dev
```

To test the first-launch Root Admin setup wizard in mock mode:

```bash
NUXT_PUBLIC_MOCK_ROOT_CONFIGURED=false npm run dev
```

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `NUXT_PUBLIC_API_BASE_URL` | `http://localhost:5000` | Base URL for `OpenKoqis.Api` when `NUXT_PUBLIC_USE_MOCK_API=false`. |
| `NUXT_PUBLIC_USE_MOCK_API` | `true` | Uses `MockOpenKoqisApi` unless explicitly set to `'false'`. |
| `NUXT_PUBLIC_MOCK_ROOT_CONFIGURED` | `true` | Initial Root Admin setup state in `MockOpenKoqisApi`. |

## Available Scripts

```bash
npm run dev       # Start Nuxt development server (http://localhost:3000)
npm run build     # Build application for production
npm run preview   # Preview production build locally
npm run generate  # Pre-render static application
```

## Project Structure

```text
app/
├── api/             # IOpenKoqisApi interface, DTO types, HTTP & Mock implementations
├── assets/css/      # Global styles and theme CSS variables
├── components/      # Reusable UI and map components
├── composables/     # useApi, useAuth, useWasteStore
├── middleware/      # Global Root Admin setup & auth route guard
├── pages/           # login, dashboard, setup/root-admin
└── types/           # Domain DTO type aliases
docs/
└── API_REQUIREMENTS.md  # Backend v1 API contract specification
```

## Documentation

- [docs/API_REQUIREMENTS.md](docs/API_REQUIREMENTS.md) — HTTP v1 API contract expected from `OpenKoqis.Api`
- [AGENTS.md](AGENTS.md) — Architectural boundaries and guidelines for coding agents
