# OpenKoqis WebClient — Backend API Requirements & Suggestions

This document describes the HTTP API surface required by `openkoqis-webclient`, aligned with [`OpenKoqis.Api` (branch `andrey/68`)](https://github.com/NIC-Kreators/OpenKoqis.Api/tree/andrey/68).

## Architectural Boundary

- **`OpenKoqis.Embedded`** calculates container fullness (`fillLevelPct`) from sonar/sensor readings.
- **`OpenKoqis.Api`** performs signal filtering (e.g. Hampel filter), anomaly/alert detection, persistence, authorization, and route/forecast orchestration.
- **`openkoqis-webclient`** is a thin dashboard client: it authenticates via `OpenKoqis.Api`, renders server-provided state, and dispatches user actions.

All client calls go through `IOpenKoqisApi` ([app/api/interface.ts](../app/api/interface.ts)), with `MockOpenKoqisApi` for local development and `HttpOpenKoqisApi` for live integration.

---

## 1. Humans Module (`andrey/68` — Implemented)

These endpoints already exist in `OpenKoqis.Humans.HttpApi` and are mapped 1:1 in `HttpOpenKoqisApi`:

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/root` | Anonymous + `setupToken` | Create Root Admin (`{ setupToken, login, fullName, password }`) → `{ user, tokens }` |
| `POST` | `/api/v1/auth/sign-in` | Anonymous | Sign in (`{ login, password }`) → `{ accessToken, refreshToken }` |
| `POST` | `/api/v1/auth/refresh` | Anonymous | Rotate tokens (`{ refreshToken }`) → `{ accessToken, refreshToken }` |
| `POST` | `/api/v1/auth/sign-out` | Anonymous | End session (`{ refreshToken }`) → `204` |
| `GET` | `/api/v1/auth/me` | Bearer | Current user + `effectiveAccess` (`resource:permission,...`) |
| `GET` | `/api/v1/users` | `users:read` | Paginated users list (`PageResponse<UserResponse>`) |
| `GET` | `/api/v1/users/{id}` | `users:read` | Get user by ID |
| `GET` | `/api/v1/roles` | `roles:read` | Paginated roles list (`PageResponse<RoleSummaryResponse>`) |
| `GET` | `/api/v1/roles/{id}` | `roles:read` | Get role by ID |

### Suggested Additions to Humans Module (Flexible Auth & Root Setup)

#### 1.1 Bootstrap Auth Capabilities (`GET /api/v1/auth/options`)

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/options` | Anonymous | Returns Root Admin setup state/mode and the list of enabled authentication methods for this deployment. |
| `GET` | `/api/v1/auth/root/status` | Anonymous | *(Legacy/minimal alternative)* **200 OK**: `{ "isRootConfigured": true \| false }` |

**Why it is needed**:
1. The client must show `/setup/root-admin` **only** when no Root Admin exists yet, and choose between **Mode A** (`CreateLocal`: login + password) and **Mode B** (`LinkExternal`: login only, without password confirmation or exposing Identity Provider internals).
2. Each deployment can flexibly enable or disable auth methods (e.g., **Google + Apple + Passkeys** by default with no password login, OAuth-only, Passkeys-only, Password-only, or any combination). The Login UI renders strictly from this server-provided configuration.

**`GET /api/v1/auth/options` (Response)**:
```json
{
  "rootAdmin": {
    "isConfigured": true,
    "mode": "CreateLocal"
  },
  "methods": {
    "password": false,
    "passkeys": true,
    "smsOtp": false,
    "oauthProviders": [
      {
        "id": "google",
        "type": "google",
        "displayName": "Google"
      },
      {
        "id": "apple",
        "type": "apple",
        "displayName": "Apple"
      }
    ]
  }
}
```

- `rootAdmin.mode`:
  - `"CreateLocal"` — Step 3 collects `setupToken` (initialization token), `login`, `fullName`, and `password` (+ password confirmation).
  - `"LinkExternal"` — Step 3 collects `setupToken` (initialization token) and requires live authentication of the target account (single `password` without repeat confirmation, Passkey assertion, or OAuth sign-in) to prove the account is working before assigning Root Admin, without exposing Identity Provider details in the UI.

#### 1.2 Flexible Sign-In Endpoints

Depending on which methods are enabled in `GET /api/v1/auth/options`:

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/sign-in` | Anonymous | Password sign-in (`{ login, password }`) → `TokensResponse` (when `methods.password === true`). |
| `POST` | `/api/v1/auth/passkeys/sign-in/options` | Anonymous | Returns WebAuthn `PublicKeyCredentialRequestOptions` + `challengeId` (when `methods.passkeys === true`). |
| `POST` | `/api/v1/auth/passkeys/sign-in/verify` | Anonymous | Verifies WebAuthn assertion (`{ challengeId, credential }`) → `TokensResponse`. |
| `GET` | `/api/v1/auth/oauth/{providerId}/authorize` | Anonymous | Starts OAuth/OIDC authorization flow (e.g. `google`, `apple`) with `redirectUri` & PKCE `codeChallenge`. |
| `POST` | `/api/v1/auth/oauth/{providerId}/exchange` | Anonymous | Exchanges OAuth authorization `code` + `codeVerifier` → `TokensResponse`. |
| `POST` | `/api/v1/auth/otp/sms/request` | Anonymous | Sends 6-digit SMS code to phone number (when `methods.smsOtp === true`). |
| `POST` | `/api/v1/auth/otp/sms/verify` | Anonymous | Verifies `{ phoneNumber, code }` → `TokensResponse`. |

---

## 2. Proposed Reworked v1 Modules (Replacing Obsolete Host Controllers)

Legacy Host controllers (`/api/bins`, `/api/alerts`, `/api/cleaninglogs`, `/api/shiftlogs`) are obsolete and will be reworked. Below is the clean `/api/v1/...` contract expected by `openkoqis-webclient`, following the `Humans` module conventions (UUIDv7/GUID IDs, `ProblemDetails` errors, `resource:permission` access checks, `PageResponse<T>` where paginated).

### 2.1 Bins & Telemetry (`/api/v1/bins`)

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/bins` | `bins:read` | List bins. Query params: `status`, `district`, `minFillLevel`. |
| `GET` | `/api/v1/bins/{id}` | `bins:read` | Get single bin with latest filtered telemetry & sensor metadata. |
| `GET` | `/api/v1/bins/{id}/telemetry` | `bins:read` | Get Hampel-filtered telemetry history for a bin (newest first). |
| `PATCH` | `/api/v1/bins/{id}/status` | `bins:edit` | Transition bin status (`Working`, `Cleaning`, `Maintenance`, `Inactive`). |

**`BinDto` (Response)**:
```json
{
  "id": "0195f1a0-...",
  "name": "ALM-BIN-101",
  "address": "пр. Достык, 89",
  "district": "Медеуский район",
  "type": "Residential",
  "lat": 43.2425,
  "lon": 76.9582,
  "volumeM3": 1.1,
  "status": "Working",
  "cleaningStartedAt": null,
  "lastCleanedAt": "2026-11-15T08:30:00Z",
  "fillLevelPct": 88.5,
  "tempC": 4.5,
  "isSmokeDetected": false,
  "isOverloaded": false,
  "sensor": {
    "deviceId": "018f4c22-...",
    "firmware": "v2.4.1-esp32",
    "batteryV": 3.84,
    "modemType": "SIM7080G (NB-IoT)",
    "lastRssiDbm": -68
  },
  "lastTelemetry": {
    "binId": "0195f1a0-...",
    "ts": "2026-11-16T17:20:00Z",
    "fillLevelPct": 88.5,
    "tempC": 4.5,
    "isSmokeDetected": false,
    "isOverloaded": false,
    "isFault": false,
    "batteryV": 3.84
  }
}
```

**`PATCH /api/v1/bins/{id}/status` (Request)**:
```json
{ "status": "Cleaning" }
```

### 2.2 Alerts (`/api/v1/alerts`)

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/alerts` | `alerts:read` | List alerts. Query params: `isResolved` (`bool`), `binId`, `severity`. |
| `POST` | `/api/v1/alerts/{id}/resolve` | `alerts:resolve` | Acknowledge/resolve an alert → `204 No Content`. |
| `DELETE` | `/api/v1/alerts/{id}` | `alerts:delete` | Delete an alert → `204 No Content`. |

**`AlertDto` (Response)**:
```json
{
  "id": "0195f1b0-...",
  "binId": "0195f1a0-...",
  "binName": "ALM-BIN-102",
  "address": "пр. Аль-Фараби, 77",
  "type": "Overflow",
  "severity": "Critical",
  "title": "Критическое переполнение контейнера",
  "message": "Уровень заполнения 96.2% держится ≥ 2 замеров подряд.",
  "ts": "2026-11-16T17:22:00Z",
  "isResolved": false,
  "resolvedAt": null
}
```

### 2.3 Pickups / Cleaning Confirmation (`/api/v1/pickups`)

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/pickups` | `pickups:read` | List recorded pickup events. |
| `POST` | `/api/v1/pickups` | `pickups:create` | Confirm pickup for a bin (`{ binId, notes? }`). Backend transitions bin back to `Working`, resets fill/cleaning state, and resolves related active alerts. |

### 2.4 Routes / TruckBrain (`/api/v1/routes`)

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/routes/current` | `routes:read` | Get the current server-computed optimized route (stops, truck, depot, distance, shift duration, SanPiN rule). Optional query: `districts[]`. |
| `POST` | `/api/v1/routes/detours/{binId}` | `routes:edit` | Add a manual detour stop and return updated `WasteRouteDto`. |
| `DELETE` | `/api/v1/routes/detours/{binId}` | `routes:edit` | Remove a manual detour stop and return updated `WasteRouteDto`. |

### 2.5 Dashboard Summary (`/api/v1/dashboard/summary`)

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/dashboard/summary` | `bins:read` | Aggregated KPI counts (`totalBins`, `criticalCount`, `warningCount`, `normalCount`, `cleaningCount`, `activeAlertsCount`), ambient temperature, and active SanPiN rule text. |

### 2.6 Forecasts (`/api/v1/forecasts`) — Optional / ML Service

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/forecasts` | `forecasts:read` | Model summary (`modelName`, `maePctPoints`, `r2Score`, `routeThresholdPct`) and per-bin next-day fill forecasts (`predictedFillTomorrowPct`, `upperBound90Pct`, `recommendedForTomorrowRoute`). |

### 2.7 Real-Time Updates (Future Enhancement)

To avoid polling `GET /api/v1/bins` and `GET /api/v1/alerts`, consider adding either:
- **Server-Sent Events (SSE)**: `GET /api/v1/events/stream` emitting `bin.telemetry`, `bin.status`, and `alert.created` events, or
- **SignalR Hub**: `/hubs/dashboard` with bearer token auth.
