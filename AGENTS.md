# AGENTS.md — OpenKoqis WebClient

## Ecosystem & Architectural Boundaries

`openkoqis-webclient` is one of three repositories in the **OpenKoqis** IoT waste-monitoring and routing ecosystem. Each repository has a strict, distinct responsibility:

| Repository | Layer | Responsibilities |
| --- | --- | --- |
| **[NIC-Kreators/OpenKoqis.Embedded](https://github.com/NIC-Kreators/OpenKoqis.Embedded)** | Edge / Firmware | Hardware sensor acquisition (ESP32 / NB-IoT), sonar/sensor physics (distance, blind zone, speed of sound), battery/temperature/smoke sensing, computing container fullness (`fillLevelPct`), and transmitting telemetry. |
| **[NIC-Kreators/OpenKoqis.Api](https://github.com/NIC-Kreators/OpenKoqis.Api)** | Backend / Domain | Telemetry ingestion, signal filtering (e.g., Hampel filter), anomaly & alert detection, persistence, authentication & RBAC (`Humans` module), SanPiN compliance rules, ML fill-level forecasting, and route optimization (TruckBrain). |
| **`openkoqis-webclient` (this repo)** | Frontend / Client | Thin web dashboard: authenticates against `OpenKoqis.Api`, renders server-provided operational state, and dispatches user actions. |

### Non-Negotiable Boundary Rules

- **Never implement embedded physics here.** Do not add sonar distance formulas, blind-zone compensation, speed-of-sound math, or raw sensor decoding in this repository.
- **Never implement backend domain logic here.** Do not move signal filtering (Hampel filter), anomaly/alert detection rules, route optimization algorithms, or ML forecasting into Vue components or composables.
- **Keep the client thin.** Pages and composables render DTOs returned by `OpenKoqis.Api` and dispatch user intents (e.g., update bin status, confirm pickup, resolve alert, add/remove manual route detour, create Root Admin).
- **Treat the API contract as the boundary.** If a feature needs new backend data or server-side behavior, define it in `app/api/interface.ts` + `app/api/types.ts`, implement it in both `HttpOpenKoqisApi` and `MockOpenKoqisApi`, and document it in `docs/API_REQUIREMENTS.md`.

---

## Tech Stack

- **Framework:** Nuxt 4 (`nuxt` ^4.5) with Vue 3 (`<script setup lang="ts">`) and TypeScript
- **Maps:** Leaflet (`leaflet` + `@types/leaflet`, OpenStreetMap tiles centered on Almaty)
- **Icons:** `lucide-vue-next`
- **Styling:** Plain CSS with custom properties in `app/assets/css/main.css` (no Tailwind CSS). Dark theme by default with light-theme support for monitoring views; `Inter` for UI and `Days One` for brand headings.
- **UI Language:** Russian (Almaty municipal TBO / solid-waste monitoring domain).

---

## Project Structure

```text
app/
├── api/
│   ├── interface.ts             # IOpenKoqisApi contract (single entry point for all server calls)
│   ├── types.ts                 # Canonical API request/response DTOs
│   ├── http/HttpOpenKoqisApi.ts # Live HTTP client targeting OpenKoqis.Api
│   └── mock/MockOpenKoqisApi.ts # In-memory mock implementation for local development
├── assets/css/main.css          # Theme tokens (CSS variables) and global styles
├── components/                  # Reusable UI and map components (AlmatyMap, AppButton, etc.)
├── composables/
│   ├── useApi.ts                # Singleton factory selecting MockOpenKoqisApi vs HttpOpenKoqisApi
│   ├── useAuth.ts               # Session state, token persistence/refresh, RBAC helper
│   └── useWasteStore.ts         # Operational dashboard state (bins, alerts, route, summary, forecasts)
├── middleware/
│   └── auth-setup.global.ts     # Enforces first-launch Root Admin setup & auth route guards
├── pages/
│   ├── index.vue                # Redirect entry
│   ├── login.vue                # Sign-in page
│   ├── dashboard.vue            # Main operational dashboard
│   └── setup/root-admin.vue     # First-launch Root Admin wizard
└── types/waste.ts               # Re-exports clean domain DTO aliases from ~/api/types
docs/
├── API_REQUIREMENTS.md          # Backend v1 contract specification & proposals for OpenKoqis.Api
└── mockups/                     # Standalone HTML UX mockups used to validate flows before Vue implementation
```

---

## UX & Mockups Workflow

We design and validate UX **through standalone HTML mockups in `docs/mockups/` before building or reworking pages in Vue/Nuxt** (unless the user explicitly asks to implement directly in code):

1. **Mockup first, Vue second:** For any new page or major redesign, create or update a self-contained `.html` file in `docs/mockups/` (see `docs/mockups/auth-and-loading.html` and `docs/mockups/user-management.html` for reference) and wait for user validation before implementing it in `app/pages/`.
2. **Focus on UX and interaction, not UI perfection:** Mockups can be simple and do not need final visual polish, but they **must** clearly express how inputs, panels, drawers/modals, filters, states, and transitions work together.
3. **Minimalistic, user-friendly UI language:** Keep all user-facing copy clean and domain-natural in Russian. Do not expose internal/technical jargon (e.g., `TruckBrain`, `CVRP`, `OpenStreetMap`, raw coordinates, `Smart Data Models`, `Node UUID`) or invent synthetic identifiers (e.g., `RT-ALM-CURRENT`) that do not exist on the backend. Put technical/API implementation notes outside the app frame (e.g., in an external dev-notes block) if needed.

---

## Forms, Inputs & Validation

Every form in the app should follow these rules:

1. **Always use `AppInput` (and shared form components):**
   - Pass `:dark="isDark"` (or explicit theme boolean), appropriate `type`, `autocomplete`, `inputmode`, and `:error` (`string | string[]`).
   - `AppInput` owns the visual error state (red border, subtle red tint background, red floating label, and error message(s) rendered directly below the field). Never style custom one-off raw `<input>` elements when `AppInput` fits.
2. **Validate on the client first — avoid unnecessary API calls:**
   - Validate required fields, formats (e.g., email, phone number, password strength), and obvious constraints client-side before sending a request.
   - Disable submission or block `submit` while client-side validation errors exist, and display the error immediately beneath the offending input.
3. **Map backend validation errors & ErrorCodes to the offending inputs:**
   - Never dump field-specific backend validation errors only into a generic banner at the bottom of the form.
   - Use `mapValidationErrors(err, fields, fieldMatchers)` from `app/api/http/HttpOpenKoqisApi.ts` to route `ProblemDetails.errors` (both property names like `PhoneNumber` and domain ErrorCodes like `User.InvalidPhoneNumber`) directly to the corresponding input's `:error` prop.
   - Keep a form-level summary banner for general/unmapped errors only (or as a high-level summary alongside the field-level errors).
   - Clear a field's server-side error as soon as the user edits that field.
4. **Feedback toasts (`useToast`):**
   - Use `tone: 'green'` with `autoHideMs` (e.g., `3500`) for success confirmations, `tone: 'amber'` for warnings/timeouts, and `tone: 'danger'` for errors.

---

## API Layer & Runtime Configuration

All backend requests **must** go through `useApi()` (`IOpenKoqisApi`) — never call `$fetch` directly from pages, components, or stores.

Runtime environment variables (configured in `nuxt.config.ts`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `NUXT_PUBLIC_API_BASE_URL` | `http://localhost:5000` | Base URL for `OpenKoqis.Api` when using the HTTP client. |
| `NUXT_PUBLIC_USE_MOCK_API` | `true` (unless set to `'false'`) | Uses `MockOpenKoqisApi` by default; set to `false` to talk to live `OpenKoqis.Api`. |
| `NUXT_PUBLIC_MOCK_ROOT_CONFIGURED` | `true` (unless set to `'false'`) | Controls initial Root Admin state in `MockOpenKoqisApi`; set to `false` to test `/setup/root-admin`. |

Contract alignment notes:
- **Humans module** (`/api/v1/auth/*`, `/api/v1/users/*`, `/api/v1/roles/*`) maps 1:1 to `OpenKoqis.Humans.HttpApi` in `OpenKoqis.Api`.
- **Reworked v1 domain modules** (`/api/v1/bins`, `/api/v1/alerts`, `/api/v1/pickups`, `/api/v1/routes`, `/api/v1/dashboard/summary`, `/api/v1/forecasts`) follow the clean v1 specification in `docs/API_REQUIREMENTS.md`. Do not target obsolete legacy controllers (`/api/bins`, `/api/alerts`, `/api/cleaninglogs`, `/api/shiftlogs`).
- Whenever you change `IOpenKoqisApi` or `app/api/types.ts`, keep `HttpOpenKoqisApi`, `MockOpenKoqisApi`, and `docs/API_REQUIREMENTS.md` in sync.

---

## Auth, Setup & Permissions

- `app/middleware/auth-setup.global.ts` checks `getRootSetupStatus()` first:
  - When `isRootConfigured === false`, all routes redirect to `/setup/root-admin`.
  - When `isRootConfigured === true`, `/setup/root-admin` is blocked and unauthenticated routes redirect to `/login`.
- `useAuth()` manages bearer/refresh tokens in `localStorage` (client-only via `import.meta.client`), restores sessions with refresh fallback, and exposes `hasAccess(resource, permission)` matching `resource:permission` entries (with `isRoot` / `*:*` wildcard support).
- Client-side permission checks are for UI visibility only; `OpenKoqis.Api` is the source of truth for authorization.

---

## Development & Verification Commands

```bash
npm install      # Install dependencies (runs nuxt prepare via postinstall)
npm run dev      # Start Nuxt dev server on http://localhost:3000
npm run build    # Production build (run to verify compilation after changes)
npm run preview  # Preview production build locally
```

Before concluding a task, run `npm run build` (or verify with the appropriate check) to ensure there are no TypeScript, Nuxt, or template errors.
