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
} from './types'

export interface IAuthApi {
  getAuthOptions(): Promise<AuthOptionsResponse>
  getRootSetupStatus(): Promise<RootSetupStatusResponse>
  createRootAdmin(req: CreateRootAdminRequest): Promise<CreateRootAdminResponse>
  linkRootAdmin(req: LinkRootAdminRequest): Promise<CreateRootAdminResponse>
  signIn(req: SignInRequest): Promise<TokensResponse>
  beginPasskeySignIn(): Promise<PasskeyOptionsResponse>
  verifyPasskeySignIn(req: PasskeyVerifyRequest): Promise<TokensResponse>
  getOAuthAuthorizeUrl(providerId: string, redirectUri: string): string
  exchangeOAuthCode(providerId: string, req: OAuthExchangeRequest): Promise<TokensResponse>
  requestSmsOtp(req: SmsOtpRequest): Promise<void>
  verifySmsOtp(req: SmsOtpVerifyRequest): Promise<TokensResponse>
  refresh(req: RefreshTokensRequest): Promise<TokensResponse>
  signOut(req: SignOutRequest): Promise<void>
  getCurrentUser(): Promise<CurrentUserResponse>
}

export interface IUsersApi {
  getUsers(params?: GetUsersParams): Promise<PageResponse<UserResponse>>
  getUserById(id: string): Promise<UserResponse>
}

export interface IRolesApi {
  getRoles(params?: GetRolesParams): Promise<PageResponse<RoleSummaryResponse>>
  getRoleById(id: string): Promise<RoleSummaryResponse>
}

export interface IBinsApi {
  getAll(params?: GetBinsParams): Promise<BinDto[]>
  getById(id: string): Promise<BinDto>
  getTelemetryHistory(id: string): Promise<BinTelemetryDto[]>
  updateStatus(id: string, status: BinStatus): Promise<BinDto>
}

export interface IAlertsApi {
  getAll(params?: GetAlertsParams): Promise<AlertDto[]>
  resolve(id: string): Promise<void>
  delete(id: string): Promise<void>
}

export interface IPickupsApi {
  getAll(): Promise<PickupDto[]>
  confirmPickup(req: ConfirmPickupRequest): Promise<PickupDto>
}

export interface IRoutesApi {
  getCurrentRoute(params?: { districts?: string[] }): Promise<WasteRouteDto>
  addDetour(binId: string): Promise<WasteRouteDto>
  removeDetour(binId: string): Promise<WasteRouteDto>
}

export interface ISystemApi {
  getDashboardSummary(): Promise<DashboardSummaryDto>
}

export interface IForecastsApi {
  getOverview(): Promise<ForecastOverviewDto>
}

export interface IOpenKoqisApi {
  auth: IAuthApi
  users: IUsersApi
  roles: IRolesApi
  bins: IBinsApi
  alerts: IAlertsApi
  pickups: IPickupsApi
  routes: IRoutesApi
  system: ISystemApi
  forecasts: IForecastsApi
}
