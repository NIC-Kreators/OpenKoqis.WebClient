import type { IOpenKoqisApi } from '../interface'
import type {
  AcceptInviteRequest,
  AlertDto,
  AuthMethodsResponse,
  AuthSessionResponse,
  BinDto,
  BinStatus,
  BinTelemetryDto,
  ConfirmPickupRequest,
  CreateIituDemoRequest,
  CreateRoleRequest,
  CreateRootAdminRequest,
  CreateRootAdminResponse,
  CreateUserRequest,
  CreateUserResponse,
  CurrentUserResponse,
  DashboardSummaryDto,
  DemoBinDetailsResponse,
  DemoBinResponse,
  DemoTelemetrySnapshotResponse,
  DeviceDto,
  DriverCrewDto,
  EmailCodeChallengeResponse,
  FillSensorState,
  FinishEmailCodeSignInRequest,
  FinishPasskeyRegistrationRequest,
  FinishPasskeySignInRequest,
  ForecastOverviewDto,
  GetAlertsParams,
  GetBinsParams,
  GetDevicesParams,
  GetIdentitiesParams,
  GetRolesParams,
  GetUsersParams,
  IdentityResponse,
  MetricsOverviewDto,
  MetricsPeriod,
  OidcIdTokenSignInRequest,
  PageResponse,
  PasskeyChallengeResponse,
  PickupDto,
  ProblemDetails,
  ReportStopIssueRequest,
  ResourceResponse,
  RoleResponse,
  RoleSummaryResponse,
  RootSetupStatusResponse,
  SetPasswordRequest,
  SignInRequest,
  SmokeSensorState,
  StartEmailCodeSignInRequest,
  UnboundBinOptionDto,
  UpdateRoleRequest,
  UpdateUserAccessRequest,
  UpdateUserProfileRequest,
  UserCredentialsResponse,
  UserResponse,
  WasteRouteDto
} from '../types'

function normalizeProblemErrors(
  raw: ProblemDetails['errors']
): Record<string, string[]> {
  const result: Record<string, string[]> = {}
  if (!raw) return result

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue
      const key = (item.code ?? item.errorCode ?? item.field ?? item.propertyName ?? '').trim()
      const msg = (item.description ?? item.message ?? item.errorMessage ?? '').trim()
      if (!msg) continue
      const bucket = result[key] ?? (result[key] = [])
      bucket.push(msg)
    }
    return result
  }

  if (typeof raw === 'object') {
    for (const [key, value] of Object.entries(raw)) {
      const messages = Array.isArray(value)
        ? value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).map(v => v.trim())
        : typeof value === 'string' && value.trim().length > 0
          ? [value.trim()]
          : []
      if (messages.length > 0) {
        result[key] = messages
      }
    }
  }

  return result
}

export type ValidationFieldMatcher = string | RegExp | ((codeOrKey: string) => boolean)

function matchesFieldKey(rawKey: string, field: string, matchers?: readonly ValidationFieldMatcher[]): boolean {
  const trimmed = rawKey.trim()
  const lower = trimmed.toLowerCase()
  const segment = lower
    .replace(/^\$\.?/, '')
    .split('.')
    .pop()
    ?.replace(/\[.*\]$/, '')
    .trim() ?? ''

  if (segment === field.toLowerCase() || lower === field.toLowerCase()) {
    return true
  }

  if (!matchers || matchers.length === 0) {
    return false
  }

  return matchers.some(matcher => {
    if (typeof matcher === 'string') {
      const m = matcher.toLowerCase()
      return lower === m || segment === m || lower.includes(m)
    }
    if (matcher instanceof RegExp) {
      return matcher.test(trimmed)
    }
    return matcher(trimmed)
  })
}

export function mapValidationErrors<TField extends string>(
  err: unknown,
  fields: readonly TField[],
  fieldMatchers?: Partial<Record<TField, readonly ValidationFieldMatcher[]>>
): { fieldErrors: Partial<Record<TField, string[]>>; unmappedErrors: string[] } {
  const fieldErrors: Partial<Record<TField, string[]>> = {}
  const unmappedErrors: string[] = []

  if (!(err instanceof ApiError)) {
    return { fieldErrors, unmappedErrors }
  }

  const entries = Object.entries(err.errors)
  if (entries.length === 0) {
    const singleCode = err.errorCode || (err.type && !err.type.startsWith('http') ? err.type : null)
    const singleMsg = err.detail || err.message
    if (singleCode && singleMsg) {
      const matched = fields.find(f => matchesFieldKey(singleCode, f, fieldMatchers?.[f]))
      if (matched) {
        fieldErrors[matched] = [singleMsg]
      }
    }
    return { fieldErrors, unmappedErrors }
  }

  for (const [rawKey, messages] of entries) {
    const matchedField = fields.find(f => matchesFieldKey(rawKey, f, fieldMatchers?.[f]))
    if (matchedField) {
      const existing = fieldErrors[matchedField] ?? []
      fieldErrors[matchedField] = [...existing, ...messages]
    } else {
      unmappedErrors.push(...messages)
    }
  }

  return { fieldErrors, unmappedErrors }
}

export class ApiError extends Error {
  readonly status?: number
  readonly type?: string | null
  readonly title?: string | null
  readonly detail?: string | null
  readonly errorCode?: string | null
  readonly errors: Record<string, string[]>
  readonly isNetworkError: boolean
  readonly isTimeout: boolean

  constructor(
    message: string,
    problem?: ProblemDetails,
    status?: number,
    options?: { isNetworkError?: boolean; isTimeout?: boolean }
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status ?? problem?.status ?? undefined
    this.type = problem?.type ?? null
    this.title = problem?.title ?? null
    this.detail = problem?.detail ?? null
    this.errorCode = problem?.errorCode ?? null
    this.errors = normalizeProblemErrors(problem?.errors)
    this.isNetworkError = Boolean(options?.isNetworkError)
    this.isTimeout = Boolean(options?.isTimeout)
  }
}

export function isNetworkError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.isNetworkError
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase()
    return (
      err.name === 'FetchError' ||
      err.name === 'AbortError' ||
      err.name === 'TimeoutError' ||
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('load failed') ||
      msg.includes('econnrefused') ||
      msg.includes('enotfound') ||
      msg.includes('etimedout') ||
      msg.includes('fetch failed')
    )
  }
  return false
}

export function isTimeoutError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.isTimeout
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase()
    return (
      err.name === 'AbortError' ||
      err.name === 'TimeoutError' ||
      msg.includes('timeout') ||
      msg.includes('timed out') ||
      msg.includes('aborted')
    )
  }
  return false
}

export interface HttpApiOptions {
  baseUrl: string
  /** Optional token provider for non-browser/native clients; browser clients rely on HttpOnly session cookies. */
  getAccessToken?: () => string | null
  /** Returns the active BCP 47 locale code (e.g. 'ru', 'en', 'kk') sent in Accept-Language. */
  getLocale?: () => string | null | undefined
  /** Optional translator for client-generated network/timeout fallback messages. */
  translate?: (key: string) => string
  /** Optional timeout in milliseconds for HTTP requests (default 12000). */
  timeoutMs?: number
  /** Called whenever any HTTP request receives a response from the server. */
  onOnline?: () => void
  /** Called whenever an HTTP request fails due to network/timeout/gateway unavailability. */
  onOffline?: (reason: 'server-down' | 'no-internet', isTimeout: boolean) => void
}

/**
 * Real HTTP implementation of IOpenKoqisApi.
 * - Humans module endpoints (/api/v1/auth, /api/v1/users, /api/v1/roles) are aligned 1:1
 *   with OpenKoqis.Humans.HttpApi v1 (OpenAPI /openapi/v1.json).
 * - All non-Humans endpoints target the proposed v1 API specification documented in
 *   docs/API_REQUIREMENTS.md (legacy Host controllers are obsolete and being reworked).
 */
export class HttpOpenKoqisApi implements IOpenKoqisApi {
  private readonly baseUrl: string
  private readonly getAccessToken?: () => string | null
  private readonly getLocale?: () => string | null | undefined
  private readonly translate?: (key: string) => string
  private readonly timeoutMs: number
  private readonly onOnline?: () => void
  private readonly onOffline?: (reason: 'server-down' | 'no-internet', isTimeout: boolean) => void

  constructor(options: HttpApiOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '')
    this.getAccessToken = options.getAccessToken
    this.getLocale = options.getLocale
    this.translate = options.translate
    this.timeoutMs = options.timeoutMs ?? 12000
    this.onOnline = options.onOnline
    this.onOffline = options.onOffline
  }

  private async request<T>(
    path: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
      body?: Record<string, unknown> | unknown
      query?: Record<string, string | number | boolean | string[] | undefined>
      anonymous?: boolean
    } = {}
  ): Promise<T> {
    const headers: Record<string, string> = {}
    const locale = this.getLocale?.()
    if (locale) {
      headers['Accept-Language'] = locale
    }
    if (import.meta.dev) {
      headers['ngrok-skip-browser-warning'] = 'true'
    }
    if (!options.anonymous && this.getAccessToken) {
      const token = this.getAccessToken()
      if (token) {
        headers.Authorization = `Bearer ${token}`
      }
    }

    try {
      const result = await $fetch<T>(`${this.baseUrl}${path}`, {
        method: options.method ?? 'GET',
        body: options.body as Record<string, unknown> | undefined,
        query: options.query,
        headers,
        credentials: 'include',
        timeout: this.timeoutMs
      })
      this.onOnline?.()
      return result
    } catch (err: unknown) {
      const fetchErr = err as {
        name?: string
        status?: number
        statusCode?: number
        response?: { status?: number }
        data?: ProblemDetails | string
        message?: string
        cause?: { name?: string; code?: string; message?: string }
      }
      const status = fetchErr.response?.status ?? fetchErr.statusCode ?? fetchErr.status
      const rawMessage = (fetchErr.message || '').toLowerCase()
      const causeName = (fetchErr.cause?.name || '').toLowerCase()
      const causeCode = (fetchErr.cause?.code || '').toLowerCase()

      const timedOut =
        status === 408 ||
        status === 504 ||
        fetchErr.name === 'AbortError' ||
        fetchErr.name === 'TimeoutError' ||
        causeName === 'aborterror' ||
        causeName === 'timeouterror' ||
        causeCode === 'etimedout' ||
        rawMessage.includes('timeout') ||
        rawMessage.includes('timed out') ||
        rawMessage.includes('aborted')

      const gatewayDown = status === 502 || status === 503 || status === 504
      const noHttpResponse = status === undefined || status === 0
      const rawBody = typeof fetchErr.data === 'string' ? fetchErr.data : ''
      const tunnelOffline =
        rawBody.includes('ERR_NGROK_') ||
        rawMessage.includes('err_ngrok_')
      const networkFailure = noHttpResponse || gatewayDown || timedOut || tunnelOffline

      if (networkFailure) {
        const browserOffline = import.meta.client && typeof navigator !== 'undefined' && navigator.onLine === false
        const reason: 'server-down' | 'no-internet' = browserOffline ? 'no-internet' : 'server-down'
        this.onOffline?.(reason, timedOut)
      } else {
        // Server responded with a normal HTTP error (4xx/500) — it is reachable
        this.onOnline?.()
      }

      const problem =
        fetchErr.data && typeof fetchErr.data === 'object'
          ? (fetchErr.data as ProblemDetails)
          : undefined
      const message = networkFailure
        ? timedOut
          ? (this.translate?.('errors.timeout') ?? 'Сервер отвечает слишком долго.')
          : (this.translate?.('errors.offline') ?? 'Нет связи с сервером.')
        : problem?.detail ||
          problem?.title ||
          (typeof fetchErr.data === 'string' && fetchErr.data.trim() ? fetchErr.data : null) ||
          fetchErr.message ||
          (this.translate?.('errors.requestFailed') ?? 'Ошибка при обращении к серверу.')

      throw new ApiError(message, problem, status, {
        isNetworkError: networkFailure,
        isTimeout: timedOut
      })
    }
  }

  auth = {
    getAuthMethods: () =>
      this.request<AuthMethodsResponse>('/api/v1/auth/methods', { anonymous: true }),

    getRootSetupStatus: () =>
      this.request<RootSetupStatusResponse>('/api/v1/auth/root/status', { anonymous: true }),

    createRootAdmin: (req: CreateRootAdminRequest) =>
      this.request<CreateRootAdminResponse>('/api/v1/auth/root', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    signInWithPassword: (req: SignInRequest) =>
      this.request<AuthSessionResponse>('/api/v1/auth/sign-in/password', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    startPasskeySignIn: () =>
      this.request<PasskeyChallengeResponse>('/api/v1/auth/sign-in/passkey/start', {
        method: 'POST',
        anonymous: true
      }),

    finishPasskeySignIn: (req: FinishPasskeySignInRequest) =>
      this.request<AuthSessionResponse>('/api/v1/auth/sign-in/passkey/finish', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    startEmailCodeSignIn: (req: StartEmailCodeSignInRequest) =>
      this.request<EmailCodeChallengeResponse>('/api/v1/auth/sign-in/code/start', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    finishEmailCodeSignIn: (req: FinishEmailCodeSignInRequest) =>
      this.request<AuthSessionResponse>('/api/v1/auth/sign-in/code/finish', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    getOidcSignInUrl: (providerId: string) =>
      `${this.baseUrl}/api/v1/auth/sign-in/oidc/${encodeURIComponent(providerId)}`,

    completeOidcSignIn: (code: string) =>
      this.request<AuthSessionResponse>('/api/v1/auth/oidc/complete', {
        query: { code },
        anonymous: true
      }),

    signInWithOidcIdToken: (providerId: string, req: OidcIdTokenSignInRequest) =>
      this.request<AuthSessionResponse>(
        `/api/v1/auth/sign-in/oidc/${encodeURIComponent(providerId)}/id-token`,
        {
          method: 'POST',
          body: req,
          anonymous: true
        }
      ),

    acceptInvite: (req: AcceptInviteRequest) =>
      this.request<AuthSessionResponse>('/api/v1/auth/invite/accept', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    getCredentials: () =>
      this.request<UserCredentialsResponse>('/api/v1/auth/credentials'),

    setPassword: (req: SetPasswordRequest) =>
      this.request<void>('/api/v1/auth/credentials/password', {
        method: 'POST',
        body: req
      }),

    removePassword: () =>
      this.request<void>('/api/v1/auth/credentials/password', {
        method: 'DELETE'
      }),

    startPasskeyRegistration: () =>
      this.request<PasskeyChallengeResponse>('/api/v1/auth/credentials/passkey/start', {
        method: 'POST'
      }),

    finishPasskeyRegistration: (req: FinishPasskeyRegistrationRequest) =>
      this.request<void>('/api/v1/auth/credentials/passkey/finish', {
        method: 'POST',
        body: req
      }),

    removePasskey: (credentialId: string) =>
      this.request<void>(`/api/v1/auth/credentials/passkey/${encodeURIComponent(credentialId)}`, {
        method: 'DELETE'
      }),

    signOut: () =>
      this.request<void>('/api/v1/auth/sign-out', {
        method: 'POST'
      }),

    getCurrentUser: () => this.request<CurrentUserResponse>('/api/v1/auth/me')
  }

  users = {
    getUsers: (params?: GetUsersParams) =>
      this.request<PageResponse<UserResponse>>('/api/v1/users', {
        query: params
          ? {
              search: params.search,
              roleId: params.roleId,
              isDeleted: params.isDeleted,
              page: params.page,
              pageSize: params.pageSize
            }
          : undefined
      }),

    getUserById: (id: string) =>
      this.request<UserResponse>(`/api/v1/users/${encodeURIComponent(id)}`),

    createUser: (req: CreateUserRequest) =>
      this.request<CreateUserResponse>('/api/v1/users', {
        method: 'POST',
        body: req
      }),

    updateUserProfile: (id: string, req: UpdateUserProfileRequest) =>
      this.request<UserResponse>(`/api/v1/users/${encodeURIComponent(id)}/profile`, {
        method: 'PUT',
        body: req
      }),

    updateUserAccess: (id: string, req: UpdateUserAccessRequest) =>
      this.request<UserResponse>(`/api/v1/users/${encodeURIComponent(id)}/access`, {
        method: 'PUT',
        body: req
      }),

    deleteUser: (id: string) =>
      this.request<void>(`/api/v1/users/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      }),

    restoreUser: (id: string) =>
      this.request<UserResponse>(`/api/v1/users/${encodeURIComponent(id)}/restore`, {
        method: 'POST'
      })
  }

  roles = {
    getRoles: (params?: GetRolesParams) =>
      this.request<PageResponse<RoleSummaryResponse>>('/api/v1/roles', {
        query: params
          ? {
              search: params.search,
              page: params.page,
              pageSize: params.pageSize
            }
          : undefined
      }),

    getRoleById: (id: string) =>
      this.request<RoleSummaryResponse>(`/api/v1/roles/${encodeURIComponent(id)}`),

    createRole: (req: CreateRoleRequest) =>
      this.request<RoleResponse>('/api/v1/roles', {
        method: 'POST',
        body: req
      }),

    updateRole: (id: string, req: UpdateRoleRequest) =>
      this.request<RoleResponse>(`/api/v1/roles/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: req
      }),

    deleteRole: (id: string, options?: { force?: boolean }) =>
      this.request<void>(`/api/v1/roles/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        query: options?.force ? { force: true } : undefined
      })
  }

  resources = {
    getResources: () => this.request<ResourceResponse[]>('/api/v1/resources')
  }

  identities = {
    getIdentities: (params?: GetIdentitiesParams) =>
      this.request<IdentityResponse[]>('/api/v1/identities', {
        query: params?.term ? { term: params.term } : undefined
      })
  }

  // Proposed v1 endpoints below (see docs/API_REQUIREMENTS.md)
  bins = {
    getAll: async (params?: GetBinsParams) => {
      const demoBins = await this.demo.getBins()
      const perSiteCounter = new Map<string, number>()
      let mapped = demoBins.map(demoBin => {
        const siteKey = demoBin.address || demoBin.id
        const nextNum = (perSiteCounter.get(siteKey) ?? 0) + 1
        perSiteCounter.set(siteKey, nextNum)
        return this.mapDemoBinToBinDto(demoBin, nextNum)
      })

      if (params?.status) {
        mapped = mapped.filter(b => b.status === params.status)
      }
      if (params?.district) {
        mapped = mapped.filter(b => b.district === params.district)
      }
      if (params?.minFillLevel != null) {
        mapped = mapped.filter(b => b.fillLevelPct >= params.minFillLevel!)
      }
      return mapped
    },

    getById: async (id: string) => {
      const details = await this.demo.getBinById(id)
      return this.mapDemoBinToBinDto(details, 1)
    },

    getTelemetryHistory: async (id: string) => {
      const details = await this.demo.getBinById(id, { limit: 30 })
      const sorted = [...details.history].sort(
        (a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt)
      )
      return sorted.map(snap => this.mapDemoTelemetryToDto(details.id, snap))
    },

    updateStatus: (id: string, status: BinStatus) =>
      this.request<BinDto>(`/api/v1/bins/${id}/status`, {
        method: 'PATCH',
        body: { status }
      })
  }

  alerts = {
    getAll: (params?: GetAlertsParams) =>
      this.request<AlertDto[]>('/api/v1/alerts', {
        query: params
          ? {
              isResolved: params.isResolved,
              binId: params.binId,
              severity: params.severity
            }
          : undefined
      }),

    resolve: (id: string) =>
      this.request<void>(`/api/v1/alerts/${id}/resolve`, { method: 'POST' }),

    delete: (id: string) =>
      this.request<void>(`/api/v1/alerts/${id}`, { method: 'DELETE' })
  }

  pickups = {
    getAll: () => this.request<PickupDto[]>('/api/v1/pickups'),

    confirmPickup: (req: ConfirmPickupRequest) =>
      this.request<PickupDto>('/api/v1/pickups', {
        method: 'POST',
        body: req
      })
  }

  routes = {
    getCurrentRoute: (params?: { districts?: string[] }) =>
      this.request<WasteRouteDto>('/api/v1/routes/current', {
        query: params?.districts?.length ? { districts: params.districts } : undefined
      }),

    addDetour: (binId: string) =>
      this.request<WasteRouteDto>(`/api/v1/routes/detours/${binId}`, { method: 'POST' }),

    removeDetour: (binId: string) =>
      this.request<WasteRouteDto>(`/api/v1/routes/detours/${binId}`, { method: 'DELETE' })
  }

  system = {
    getDashboardSummary: () => this.request<DashboardSummaryDto>('/api/v1/dashboard/summary')
  }

  forecasts = {
    getOverview: () => this.request<ForecastOverviewDto>('/api/v1/forecasts')
  }

  devices = {
    getDevices: (params?: GetDevicesParams) =>
      this.request<PageResponse<DeviceDto>>('/api/v1/devices', {
        query: params
          ? {
              search: params.search,
              filter: params.filter,
              page: params.page,
              pageSize: params.pageSize
            }
          : undefined
      }),

    getUnboundBins: () =>
      this.request<UnboundBinOptionDto[]>('/api/v1/devices/unbound-bins'),

    bindToBin: (deviceId: string, binId: string) =>
      this.request<DeviceDto>(`/api/v1/devices/${encodeURIComponent(deviceId)}/bind`, {
        method: 'POST',
        body: { binId }
      }),

    unbindFromBin: (deviceId: string) =>
      this.request<DeviceDto>(`/api/v1/devices/${encodeURIComponent(deviceId)}/unbind`, {
        method: 'POST'
      }),

    requestReading: (deviceId: string) =>
      this.request<DeviceDto>(`/api/v1/devices/${encodeURIComponent(deviceId)}/ping`, {
        method: 'POST'
      }),

    reportMaintenance: (deviceId: string) =>
      this.request<void>(`/api/v1/devices/${encodeURIComponent(deviceId)}/maintenance`, {
        method: 'POST'
      })
  }

  drivers = {
    getCrews: () => this.request<DriverCrewDto[]>('/api/v1/drivers/crews'),

    addCrewDetour: (crewId: string, binId: string) =>
      this.request<DriverCrewDto>(
        `/api/v1/drivers/crews/${encodeURIComponent(crewId)}/detours/${encodeURIComponent(binId)}`,
        { method: 'POST' }
      ),

    removeCrewDetour: (crewId: string, binId: string) =>
      this.request<DriverCrewDto>(
        `/api/v1/drivers/crews/${encodeURIComponent(crewId)}/detours/${encodeURIComponent(binId)}`,
        { method: 'DELETE' }
      ),

    reportStopIssue: (req: ReportStopIssueRequest) =>
      this.request<void>('/api/v1/drivers/stops/issue', {
        method: 'POST',
        body: req
      })
  }

  metrics = {
    getOverview: (params?: { period?: MetricsPeriod; district?: string }) =>
      this.request<MetricsOverviewDto>('/api/v1/metrics/overview', {
        query: params
          ? {
              period: params.period,
              district: params.district
            }
          : undefined
      })
  }

  private normalizeFillState = (
    raw: string | null | undefined,
    fillPercent: number
  ): FillSensorState => {
    const s = (raw ?? '').trim().toLowerCase()
    if (s === 'ok' || s === 'warn' || s === 'full' || s === 'error') return s
    if (fillPercent >= 90) return 'full'
    if (fillPercent >= 70) return 'warn'
    return 'ok'
  }

  private normalizeSmokeState = (raw: string | null | undefined): SmokeSensorState => {
    const s = (raw ?? '').trim().toLowerCase()
    if (s === 'warmup' || s === 'ok' || s === 'warn' || s === 'alarm') return s
    return 'ok'
  }

  private mapDemoTelemetryToDto = (
    binId: string,
    snap: DemoTelemetrySnapshotResponse
  ): BinTelemetryDto => {
    const fillLevelPct = Math.max(0, Math.min(100, Math.round(snap.fillPercent)))
    const fillState = this.normalizeFillState(snap.fillState, fillLevelPct)
    const smokeState = this.normalizeSmokeState(snap.smokeState)
    return {
      binId,
      ts: snap.recordedAt,
      fillLevelPct,
      fillState,
      distanceCm: snap.distanceCm,
      tempC: 20,
      isSmokeDetected: smokeState === 'alarm',
      smokeLevel: snap.smokeRaw,
      smokeBaseline: snap.smokeBaseline,
      smokeState,
      smokeWarmupLeftSec: snap.warmupLeftSeconds,
      uptimeSec: snap.uptimeSeconds,
      connectedClients: null,
      isOverloaded: fillLevelPct >= 95,
      isFault: fillState === 'error',
      batteryV: 3.95
    }
  }

  private mapDemoBinToBinDto = (demoBin: DemoBinResponse, binNumber: number): BinDto => {
    const lastTelemetry: BinTelemetryDto = demoBin.latestTelemetry
      ? this.mapDemoTelemetryToDto(demoBin.id, demoBin.latestTelemetry)
      : {
          binId: demoBin.id,
          ts: demoBin.createdAt,
          fillLevelPct: 0,
          fillState: 'ok',
          distanceCm: null,
          tempC: 20,
          isSmokeDetected: false,
          smokeLevel: null,
          smokeBaseline: null,
          smokeState: 'warmup',
          smokeWarmupLeftSec: 0,
          uptimeSec: null,
          connectedClients: null,
          isOverloaded: false,
          isFault: false,
          batteryV: 3.95
        }

    const lastSeenAt = demoBin.device?.lastSeenAt ?? demoBin.latestTelemetry?.recordedAt ?? null
    const isOnline = lastSeenAt !== null && Date.now() - Date.parse(lastSeenAt) < 5 * 60 * 1000

    return {
      id: demoBin.id,
      name: demoBin.name,
      siteId: demoBin.address || demoBin.id,
      binNumber,
      address: demoBin.address,
      district: 'Бостандыкский район',
      type: 'Public',
      lat: demoBin.latitude,
      lon: demoBin.longitude,
      volumeM3: 1.1,
      status: 'Working',
      cleaningStartedAt: null,
      lastCleanedAt: null,
      fillLevelPct: lastTelemetry.fillLevelPct,
      tempC: lastTelemetry.tempC,
      isSmokeDetected: lastTelemetry.isSmokeDetected,
      isOverloaded: lastTelemetry.isOverloaded,
      sensor: {
        deviceId: demoBin.device?.id ?? demoBin.id,
        barcode: demoBin.device?.deviceKey ?? demoBin.name,
        firmware: 'ESP32',
        batteryV: 3.95,
        batteryPct: 100,
        isOnline,
        signalBars: isOnline ? 4 : 0,
        modemType: 'Wi-Fi / MQTT',
        lastRssiDbm: isOnline ? -58 : -110,
        lastSeenAt: lastSeenAt ?? undefined
      },
      lastTelemetry
    }
  }

  private normalizeDemoTelemetry = (
    raw: DemoTelemetrySnapshotResponse
  ): DemoTelemetrySnapshotResponse => ({
    ...raw,
    fillPercent: Number(raw.fillPercent),
    distanceCm: Number(raw.distanceCm),
    smokeRaw: Number(raw.smokeRaw),
    smokeBaseline: Number(raw.smokeBaseline),
    warmupLeftSeconds: Number(raw.warmupLeftSeconds),
    uptimeSeconds: Number(raw.uptimeSeconds)
  })

  private normalizeDemoBin = (raw: DemoBinResponse): DemoBinResponse => ({
    ...raw,
    latitude: Number(raw.latitude),
    longitude: Number(raw.longitude),
    latestTelemetry: raw.latestTelemetry ? this.normalizeDemoTelemetry(raw.latestTelemetry) : null
  })

  demo = {
    createIituBin: async (req?: CreateIituDemoRequest | null) => {
      const res = await this.request<DemoBinResponse>('/api/v1/demo/iitu', {
        method: 'POST',
        body: req ?? {}
      })
      return this.normalizeDemoBin(res)
    },

    getBins: async () => {
      const res = await this.request<DemoBinResponse[]>('/api/v1/demo/bins')
      return res.map(this.normalizeDemoBin)
    },

    getBinById: async (id: string, params?: { limit?: number }) => {
      const res = await this.request<DemoBinDetailsResponse>(
        `/api/v1/demo/bins/${encodeURIComponent(id)}`,
        {
          query: params?.limit != null ? { limit: params.limit } : undefined
        }
      )
      return {
        ...this.normalizeDemoBin(res),
        history: (res.history ?? []).map(this.normalizeDemoTelemetry)
      }
    },

    deleteBin: (id: string) =>
      this.request<void>(`/api/v1/demo/bins/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      }),

    reset: () =>
      this.request<void>('/api/v1/demo/reset', {
        method: 'DELETE'
      })
  }
}
