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
  CreateRootAdminRequest,
  CreateRootAdminResponse,
  CurrentUserResponse,
  DashboardSummaryDto,
  EmailCodeChallengeResponse,
  FinishEmailCodeSignInRequest,
  FinishPasskeyRegistrationRequest,
  FinishPasskeySignInRequest,
  ForecastOverviewDto,
  GetAlertsParams,
  GetBinsParams,
  GetRolesParams,
  GetUsersParams,
  OidcIdTokenSignInRequest,
  PageResponse,
  PasskeyChallengeResponse,
  PickupDto,
  ProblemDetails,
  RoleSummaryResponse,
  RootSetupStatusResponse,
  SetPasswordRequest,
  SignInRequest,
  StartEmailCodeSignInRequest,
  UserCredentialsResponse,
  UserResponse,
  WasteRouteDto
} from '../types'

export class ApiError extends Error {
  readonly status?: number
  readonly type?: string | null
  readonly title?: string | null
  readonly detail?: string | null

  constructor(message: string, problem?: ProblemDetails, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status ?? problem?.status ?? undefined
    this.type = problem?.type ?? null
    this.title = problem?.title ?? null
    this.detail = problem?.detail ?? null
  }
}

export interface HttpApiOptions {
  baseUrl: string
  /** Optional token provider for non-browser/native clients; browser clients rely on HttpOnly session cookies. */
  getAccessToken?: () => string | null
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

  constructor(options: HttpApiOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '')
    this.getAccessToken = options.getAccessToken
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
      return await $fetch<T>(`${this.baseUrl}${path}`, {
        method: options.method ?? 'GET',
        body: options.body as Record<string, unknown> | undefined,
        query: options.query,
        headers,
        credentials: 'include'
      })
    } catch (err: unknown) {
      const fetchErr = err as {
        status?: number
        statusCode?: number
        response?: { status?: number }
        data?: ProblemDetails | string
        message?: string
      }
      const status = fetchErr.response?.status ?? fetchErr.statusCode ?? fetchErr.status
      const problem =
        fetchErr.data && typeof fetchErr.data === 'object'
          ? (fetchErr.data as ProblemDetails)
          : undefined
      const message =
        problem?.detail ||
        problem?.title ||
        (typeof fetchErr.data === 'string' && fetchErr.data.trim() ? fetchErr.data : null) ||
        fetchErr.message ||
        'Ошибка при обращении к серверу.'

      throw new ApiError(message, problem, status)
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

    getUserById: (id: string) => this.request<UserResponse>(`/api/v1/users/${id}`)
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

    getRoleById: (id: string) => this.request<RoleSummaryResponse>(`/api/v1/roles/${id}`)
  }

  // Proposed v1 endpoints below (see docs/API_REQUIREMENTS.md)
  bins = {
    getAll: (params?: GetBinsParams) =>
      this.request<BinDto[]>('/api/v1/bins', {
        query: params
          ? {
              status: params.status,
              district: params.district,
              minFillLevel: params.minFillLevel
            }
          : undefined
      }),

    getById: (id: string) => this.request<BinDto>(`/api/v1/bins/${id}`),

    getTelemetryHistory: (id: string) =>
      this.request<BinTelemetryDto[]>(`/api/v1/bins/${id}/telemetry`),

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
}
