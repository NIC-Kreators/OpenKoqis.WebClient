import type {
  AcceptInviteRequest,
  AlertDto,
  AuthMethodsResponse,
  AuthSessionResponse,
  BinDto,
  BinStatus,
  BinTelemetryDto,
  ConfirmPickupRequest,
  CreateRoleRequest,
  CreateRootAdminRequest,
  CreateRootAdminResponse,
  CreateUserRequest,
  CreateUserResponse,
  CurrentUserResponse,
  DashboardSummaryDto,
  EmailCodeChallengeResponse,
  FinishEmailCodeSignInRequest,
  FinishPasskeyRegistrationRequest,
  FinishPasskeySignInRequest,
  ForecastOverviewDto,
  GetAlertsParams,
  GetBinsParams,
  GetIdentitiesParams,
  GetRolesParams,
  GetUsersParams,
  IdentityResponse,
  OidcIdTokenSignInRequest,
  PageResponse,
  PasskeyChallengeResponse,
  PickupDto,
  ResourceResponse,
  RoleResponse,
  RoleSummaryResponse,
  RootSetupStatusResponse,
  SetPasswordRequest,
  SignInRequest,
  StartEmailCodeSignInRequest,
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

export interface IOpenKoqisApi {
  auth: IAuthApi
  users: IUsersApi
  roles: IRolesApi
  resources: IResourcesApi
  identities: IIdentitiesApi
  bins: IBinsApi
  alerts: IAlertsApi
  pickups: IPickupsApi
  routes: IRoutesApi
  system: ISystemApi
  forecasts: IForecastsApi
}
