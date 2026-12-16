# OpenKoqis WebClient — Backend API Requirements & Suggestions

This document describes the HTTP API surface required by `openkoqis-webclient`, aligned with [`OpenKoqis.Api` (branch `andrey/68`)](https://github.com/NIC-Kreators/OpenKoqis.Api/tree/andrey/68).

## Architectural Boundary

- **`OpenKoqis.Embedded`** calculates container fullness (`fillLevelPct`) from sonar/sensor readings.
- **`OpenKoqis.Api`** performs signal filtering (e.g. Hampel filter), anomaly/alert detection, persistence, authorization, and route/forecast orchestration.
- **`openkoqis-webclient`** is a thin dashboard client: it authenticates via `OpenKoqis.Api`, renders server-provided state, and dispatches user actions.

All client calls go through `IOpenKoqisApi` ([app/api/interface.ts](../app/api/interface.ts)), with `MockOpenKoqisApi` for local development and `HttpOpenKoqisApi` for live integration.

### Localization (`Accept-Language`)

`OpenKoqis.Api` accepts the standard `Accept-Language` HTTP header and returns localized `ProblemDetails` error messages. `HttpOpenKoqisApi` sends the active BCP 47 locale (`ru`, `en`, or `kk`) in `Accept-Language` on every request.

---

## 1. Humans Module (`OpenKoqis.Humans.HttpApi` — Implemented v1)

These endpoints exist in `OpenKoqis.Humans.HttpApi` (`/openapi/v1.json`) and are mapped 1:1 in `HttpOpenKoqisApi`. Authentication uses opaque session tokens (`AuthSessionResponse { identityId, sessionToken }`) + session cookie (`credentials: 'include'`) and `Authorization: Bearer <sessionToken>`.

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/methods` | Anonymous | Enabled sign-in methods (`password`, `passkey`, `emailCode`, `oidcProviders`, `recommendedMethod`) |
| `POST` | `/api/v1/auth/root` | Anonymous + `setupToken` | Create Root Admin without password (`{ setupToken, login, fullName, email? }`) → `{ user, invite }` |
| `POST` | `/api/v1/auth/sign-in/password` | Anonymous | Sign in with password (`{ login, password }`) → `AuthSessionResponse` |
| `POST` | `/api/v1/auth/sign-in/passkey/start` | Anonymous | Start WebAuthn passkey sign-in → `{ flowId, options }` |
| `POST` | `/api/v1/auth/sign-in/passkey/finish` | Anonymous | Verify WebAuthn assertion (`{ flowId, credential }`) → `AuthSessionResponse` |
| `POST` | `/api/v1/auth/sign-in/code/start` | Anonymous | Send 6-digit email sign-in code (`{ login }`) → `{ flowId }` |
| `POST` | `/api/v1/auth/sign-in/code/finish` | Anonymous | Verify email code (`{ flowId, login, code }`) → `AuthSessionResponse` |
| `GET` | `/api/v1/auth/sign-in/oidc/{provider}` | Anonymous | Redirect browser to external OIDC provider (`302 Found`) |
| `GET` | `/api/v1/auth/oidc/complete?code=` | Anonymous | Complete OIDC callback → `AuthSessionResponse` |
| `POST` | `/api/v1/auth/sign-in/oidc/{provider}/id-token` | Anonymous | Native mobile OIDC ID-token sign-in → `AuthSessionResponse` |
| `POST` | `/api/v1/auth/invite/accept` | Anonymous | Redeem one-time invite (`{ flowId, code }`) → `AuthSessionResponse` |
| `GET` | `/api/v1/auth/credentials` | Bearer | Current user's configured credentials (`hasPassword`, `passkeys`, `oidcProviders`, `canRemove*`) |
| `POST` | `/api/v1/auth/credentials/password` | Bearer | Set or update password (`{ password }`) → `204` |
| `DELETE` | `/api/v1/auth/credentials/password` | Bearer | Remove password (requires fresh session & another method) → `204` |
| `POST` | `/api/v1/auth/credentials/passkey/start` | Bearer | Start passkey registration → `{ flowId, options }` |
| `POST` | `/api/v1/auth/credentials/passkey/finish` | Bearer | Finish passkey registration (`{ flowId, credential }`) → `204` |
| `DELETE` | `/api/v1/auth/credentials/passkey/{credentialId}` | Bearer | Remove passkey → `204` |
| `POST` | `/api/v1/auth/sign-out` | Cookie / Bearer | Revoke active session & clear cookie → `204` |
| `GET` | `/api/v1/auth/me` | Bearer | Current user + `effectiveAccess` (`resource:permission,...`) |
| `GET` | `/api/v1/users` | `users:read` | Paginated users list (`PageResponse<UserResponse>`) |
| `GET` | `/api/v1/users/{id}` | `users:read` | Get user by ID |
| `POST` | `/api/v1/users` | `users:create` | Create user without password (`{ login, fullName, email?, phoneNumber?, roleId?, dedicatedAccess?, locationId? }`) → `{ user, invite }` |
| `PUT` | `/api/v1/users/{id}/profile` | Self / `users:edit` | Update user profile (`{ fullName, email?, phoneNumber? }`) → `UserResponse` |
| `PUT` | `/api/v1/users/{id}/access` | `users:grant` | Update user's role & dedicated permissions (`{ roleId?, dedicatedAccess }`) → `UserResponse` |
| `DELETE` | `/api/v1/users/{id}` | `users:delete` | Soft-delete user → `204` |
| `POST` | `/api/v1/users/{id}/restore` | `users:delete` | Restore soft-deleted user → `UserResponse` |
| `GET` | `/api/v1/roles` | `roles:read` | Paginated roles list (`PageResponse<RoleSummaryResponse>`) |
| `GET` | `/api/v1/roles/{id}` | `roles:read` | Get role by ID |
| `POST` | `/api/v1/roles` | `roles:create` | Create role (`{ name, accesses }`) → `RoleResponse` |
| `PUT` | `/api/v1/roles/{id}` | `roles:edit` | Update role (`{ name, accesses }`) → `RoleResponse` |
| `DELETE` | `/api/v1/roles/{id}?force=` | `roles:delete` | Delete role (`force=true` to unassign from users) → `204` |
| `GET` | `/api/v1/resources` | Bearer | List available resources and their canonical permissions (`ResourceResponse[]`) |
| `GET` | `/api/v1/identities?term=` | `identities:read` | Search external directory identities (`IdentityResponse[]`) |

### Pending Addition to Humans Module

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/root/status` | Anonymous | **200 OK**: `{ "isRootConfigured": true \| false }`. Until implemented on the backend, the client handles `404` gracefully by defaulting to `/login` without blocking manual visits to `/setup/root-admin`. |

---

## 1.5 Demo Module (`OpenKoqis.Api` — Implemented v1)

Live demo endpoints for provisioning and reading real ESP32-connected bins (e.g., IITU Almaty). In `HttpOpenKoqisApi`, `bins.getAll`, `bins.getById`, and `bins.getTelemetryHistory` map `/api/v1/demo/bins` and `/api/v1/demo/bins/{id}` into canonical `BinDto` / `BinTelemetryDto` models so they render seamlessly on `/bins`.

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/demo/iitu` | Anonymous / Cookie | 1-click create IITU demo bin & linked ESP32 device (`CreateIituDemoRequest?`) → `DemoBinResponse` (`200`/`201`) |
| `GET` | `/api/v1/demo/bins` | Bearer / Cookie | List all demo bins with coordinates, linked device, and latest telemetry (`DemoBinResponse[]`) |
| `GET` | `/api/v1/demo/bins/{id}?limit=` | Bearer / Cookie | Get demo bin details, linked device, latest telemetry, and recent telemetry history (`DemoBinDetailsResponse`) |
| `DELETE` | `/api/v1/demo/bins/{id}` | Bearer / Cookie | Delete demo bin, linked device, and telemetry history → `204` |
| `DELETE` | `/api/v1/demo/reset` | Anonymous / Cookie | Delete all demo bins, devices, and telemetry readings → `204` |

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
    "fillState": "warn",
    "distanceCm": 8.6,
    "tempC": 4.5,
    "isSmokeDetected": false,
    "smokeLevel": 392,
    "smokeBaseline": 380,
    "smokeState": "ok",
    "smokeWarmupLeftSec": 0,
    "uptimeSec": 84210,
    "connectedClients": 0,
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

### 2.7 Devices (`/api/v1/devices`)

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/devices` | `devices:read` | Paginated sensor hardware catalog (`PageResponse<DeviceDto>`). Query params: `search` (barcode, address, controller), `filter` (`all`, `offline`, `low`, `free`), `page`, `pageSize`. |
| `GET` | `/api/v1/devices/unbound-bins` | `devices:edit` | List containers currently without a linked sensor (`UnboundBinOptionDto[]`). |
| `POST` | `/api/v1/devices/{id}/bind` | `devices:edit` | Bind a spare sensor 1:1 to a container (`{ binId }`) → updated `DeviceDto`. |
| `POST` | `/api/v1/devices/{id}/unbind` | `devices:edit` | Unbind a sensor from its container and return it to warehouse stock → updated `DeviceDto`. |
| `POST` | `/api/v1/devices/{id}/ping` | `devices:edit` | Request a fresh telemetry check / connectivity ping from a sensor → updated `DeviceDto`. |
| `POST` | `/api/v1/devices/{id}/maintenance` | `devices:edit` | Submit a technician maintenance ticket for a sensor → `204 No Content`. |

### 2.8 Driver Crews & Route Execution (`/api/v1/drivers`)

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/drivers/crews` | `routes:read` | List shift crews (`DriverCrewDto[]`) with truck info, status (`OnRoute`, `Cleaning`, `Free`, `Maintenance`), route distance/ETA, and ordered stops. |
| `POST` | `/api/v1/drivers/crews/{crewId}/detours/{binId}` | `routes:edit` | Add a manual detour stop to a crew's route and return updated `DriverCrewDto`. |
| `DELETE` | `/api/v1/drivers/crews/{crewId}/detours/{binId}` | `routes:edit` | Remove a manual detour stop from a crew's route and return updated `DriverCrewDto`. |
| `POST` | `/api/v1/drivers/stops/issue` | `pickups:create` | Report an on-site obstacle or bin issue during driver shift (`{ binId, reason }`) → `204 No Content`. |

### 2.9 Operational Metrics (`/api/v1/metrics`)

| Method | Route | Suggested Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/metrics/overview` | `forecasts:read` | Aggregated fill-level trends, pickup counts, reaction time, district load breakdown, and SanPiN compliance metrics (`MetricsOverviewDto`). Query params: `period` (`today`, `week`, `month`), `district`. |

### 2.10 Real-Time Updates (Future Enhancement)

To avoid polling `GET /api/v1/bins` and `GET /api/v1/alerts`, consider adding either:
- **Server-Sent Events (SSE)**: `GET /api/v1/events/stream` emitting `bin.telemetry`, `bin.status`, and `alert.created` events, or
- **SignalR Hub**: `/hubs/dashboard` with bearer token auth.
