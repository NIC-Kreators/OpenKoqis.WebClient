import type { IOpenKoqisApi } from '../interface'
import type {
  AlertDto,
  AuthOptionsResponse,
  BinDto,
  BinStatus,
  BinTelemetryDto,
  ConfirmPickupRequest,
  CreateRootAdminRequest,
  CreateRootAdminResponse,
  CurrentUserResponse,
  DashboardSummaryDto,
  ForecastOverviewDto,
  GetAlertsParams,
  GetBinsParams,
  GetRolesParams,
  GetUsersParams,
  LinkRootAdminRequest,
  OAuthExchangeRequest,
  PageResponse,
  PasskeyOptionsResponse,
  PasskeyVerifyRequest,
  PickupDto,
  RefreshTokensRequest,
  RoleSummaryResponse,
  RootSetupStatusResponse,
  SignInRequest,
  SignOutRequest,
  SmsOtpRequest,
  SmsOtpVerifyRequest,
  TokensResponse,
  UserResponse,
  WasteRouteDto
} from '../types'

export interface HttpApiOptions {
  baseUrl: string
  getAccessToken: () => string | null
}

/**
 * Real HTTP implementation of IOpenKoqisApi.
 * - Humans module endpoints (/api/v1/auth, /api/v1/users, /api/v1/roles) are aligned 1:1
 *   with OpenKoqis.Api branch `andrey/68`.
 * - All non-Humans endpoints target the proposed v1 API specification documented in
 *   docs/API_REQUIREMENTS.md (legacy Host controllers are obsolete and being reworked).
 */
export class HttpOpenKoqisApi implements IOpenKoqisApi {
  private readonly baseUrl: string
  private readonly getAccessToken: () => string | null

  constructor(options: HttpApiOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '')
    this.getAccessToken = options.getAccessToken
  }

  private request<T>(
    path: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
      body?: Record<string, unknown> | unknown
      query?: Record<string, string | number | boolean | string[] | undefined>
      anonymous?: boolean
    } = {}
  ): Promise<T> {
    const headers: Record<string, string> = {}
    if (!options.anonymous) {
      const token = this.getAccessToken()
      if (token) {
        headers.Authorization = `Bearer ${token}`
      }
    }

    return $fetch<T>(`${this.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      body: options.body as Record<string, unknown> | undefined,
      query: options.query,
      headers
    })
  }

  auth = {
    getAuthOptions: () =>
      this.request<AuthOptionsResponse>('/api/v1/auth/options', { anonymous: true }),

    getRootSetupStatus: () =>
      this.request<RootSetupStatusResponse>('/api/v1/auth/root/status', { anonymous: true }),

    createRootAdmin: (req: CreateRootAdminRequest) =>
      this.request<CreateRootAdminResponse>('/api/v1/auth/root', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    linkRootAdmin: (req: LinkRootAdminRequest) =>
      this.request<CreateRootAdminResponse>('/api/v1/auth/root/link', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    signIn: (req: SignInRequest) =>
      this.request<TokensResponse>('/api/v1/auth/sign-in', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    beginPasskeySignIn: () =>
      this.request<PasskeyOptionsResponse>('/api/v1/auth/passkeys/sign-in/options', {
        method: 'POST',
        anonymous: true
      }),

    verifyPasskeySignIn: (req: PasskeyVerifyRequest) =>
      this.request<TokensResponse>('/api/v1/auth/passkeys/sign-in/verify', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    getOAuthAuthorizeUrl: (providerId: string, redirectUri: string) =>
      `${this.baseUrl}/api/v1/auth/oauth/${encodeURIComponent(providerId)}/authorize?redirectUri=${encodeURIComponent(redirectUri)}`,

    exchangeOAuthCode: (providerId: string, req: OAuthExchangeRequest) =>
      this.request<TokensResponse>(`/api/v1/auth/oauth/${encodeURIComponent(providerId)}/exchange`, {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    requestSmsOtp: (req: SmsOtpRequest) =>
      this.request<void>('/api/v1/auth/otp/sms/request', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    verifySmsOtp: (req: SmsOtpVerifyRequest) =>
      this.request<TokensResponse>('/api/v1/auth/otp/sms/verify', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    refresh: (req: RefreshTokensRequest) =>
      this.request<TokensResponse>('/api/v1/auth/refresh', {
        method: 'POST',
        body: req,
        anonymous: true
      }),

    signOut: (req: SignOutRequest) =>
      this.request<void>('/api/v1/auth/sign-out', {
        method: 'POST',
        body: req,
        anonymous: true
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
