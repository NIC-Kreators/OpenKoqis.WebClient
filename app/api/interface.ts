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
  DeviceDto,
  DriverCrewDto,
  EmailCodeChallengeResponse,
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
  ReportStopIssueRequest,
  ResourceResponse,
  RoleResponse,
  RoleSummaryResponse,
  RootSetupStatusResponse,
  SetPasswordRequest,
  SignInRequest,
  StartEmailCodeSignInRequest,
  UnboundBinOptionDto,
  UpdateRoleRequest,
  UpdateUserAccessRequest,
  UpdateUserProfileRequest,
  UserCredentialsResponse,
  UserResponse,
  WasteRouteDto
} from './types'

export interface IAuthApi {
  getAuthMethods(): Promise<AuthMethodsResponse>
  getRootSetupStatus(): Promise<RootSetupStatusResponse>
  createRootAdmin(req: CreateRootAdminRequest): Promise<CreateRootAdminResponse>
  signInWithPassword(req: SignInRequest): Promise<AuthSessionResponse>
  startPasskeySignIn(): Promise<PasskeyChallengeResponse>
  finishPasskeySignIn(req: FinishPasskeySignInRequest): Promise<AuthSessionResponse>
  startEmailCodeSignIn(req: StartEmailCodeSignInRequest): Promise<EmailCodeChallengeResponse>
  finishEmailCodeSignIn(req: FinishEmailCodeSignInRequest): Promise<AuthSessionResponse>
  getOidcSignInUrl(providerId: string): string
  completeOidcSignIn(code: string): Promise<AuthSessionResponse>
  signInWithOidcIdToken(providerId: string, req: OidcIdTokenSignInRequest): Promise<AuthSessionResponse>
  acceptInvite(req: AcceptInviteRequest): Promise<AuthSessionResponse>
  getCredentials(): Promise<UserCredentialsResponse>
  setPassword(req: SetPasswordRequest): Promise<void>
  removePassword(): Promise<void>
  startPasskeyRegistration(): Promise<PasskeyChallengeResponse>
  finishPasskeyRegistration(req: FinishPasskeyRegistrationRequest): Promise<void>
  removePasskey(credentialId: string): Promise<void>
  signOut(): Promise<void>
  getCurrentUser(): Promise<CurrentUserResponse>
}

export interface IUsersApi {
  getUsers(params?: GetUsersParams): Promise<PageResponse<UserResponse>>
  getUserById(id: string): Promise<UserResponse>
  createUser(req: CreateUserRequest): Promise<CreateUserResponse>
  updateUserProfile(id: string, req: UpdateUserProfileRequest): Promise<UserResponse>
  updateUserAccess(id: string, req: UpdateUserAccessRequest): Promise<UserResponse>
  deleteUser(id: string): Promise<void>
  restoreUser(id: string): Promise<UserResponse>
}

export interface IRolesApi {
  getRoles(params?: GetRolesParams): Promise<PageResponse<RoleSummaryResponse>>
  getRoleById(id: string): Promise<RoleSummaryResponse>
  createRole(req: CreateRoleRequest): Promise<RoleResponse>
  updateRole(id: string, req: UpdateRoleRequest): Promise<RoleResponse>
  deleteRole(id: string, options?: { force?: boolean }): Promise<void>
}

export interface IResourcesApi {
  getResources(): Promise<ResourceResponse[]>
}

export interface IIdentitiesApi {
  getIdentities(params?: GetIdentitiesParams): Promise<IdentityResponse[]>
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

export interface IDevicesApi {
  getDevices(params?: GetDevicesParams): Promise<PageResponse<DeviceDto>>
  getUnboundBins(): Promise<UnboundBinOptionDto[]>
  bindToBin(deviceId: string, binId: string): Promise<DeviceDto>
  unbindFromBin(deviceId: string): Promise<DeviceDto>
  requestReading(deviceId: string): Promise<DeviceDto>
  reportMaintenance(deviceId: string): Promise<void>
}

export interface IDriversApi {
  getCrews(): Promise<DriverCrewDto[]>
  addCrewDetour(crewId: string, binId: string): Promise<DriverCrewDto>
  removeCrewDetour(crewId: string, binId: string): Promise<DriverCrewDto>
  reportStopIssue(req: ReportStopIssueRequest): Promise<void>
}

export interface IMetricsApi {
  getOverview(params?: { period?: MetricsPeriod; district?: string }): Promise<MetricsOverviewDto>
}

export interface IDemoApi {
  createIituBin(req?: CreateIituDemoRequest | null): Promise<DemoBinResponse>
  getBins(): Promise<DemoBinResponse[]>
  getBinById(id: string, params?: { limit?: number }): Promise<DemoBinDetailsResponse>
  deleteBin(id: string): Promise<void>
  reset(): Promise<void>
}

export interface IOpenKoqisApi {
  auth: IAuthApi
  users: IUsersApi
  roles: IRolesApi
  resources: IResourcesApi
  identities: IIdentitiesApi
  bins: IBinsApi
  devices: IDevicesApi
  alerts: IAlertsApi
  pickups: IPickupsApi
  routes: IRoutesApi
  drivers: IDriversApi
  system: ISystemApi
  forecasts: IForecastsApi
  metrics: IMetricsApi
  demo: IDemoApi
}
