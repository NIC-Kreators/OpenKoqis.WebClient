// Shared pagination types matching OpenKoqis.Shared.HttpApi.Routing
export interface PageQuery {
  page?: number
  pageSize?: number
}

export interface PageResponse<T> {
  items: T[]
  page: number
  pageSize: number
  pagesAvailable: number
}

// ============================================================================
// Humans Module (aligned 1:1 with OpenKoqis.Humans.HttpApi v1)
// ============================================================================

export interface ProblemDetailsErrorItem {
  code?: string | null
  errorCode?: string | null
  field?: string | null
  propertyName?: string | null
  description?: string | null
  message?: string | null
  errorMessage?: string | null
}

export interface ProblemDetails {
  type?: string | null
  title?: string | null
  status?: number | null
  detail?: string | null
  instance?: string | null
  errorCode?: string | null
  errors?: Record<string, string[] | string> | ProblemDetailsErrorItem[] | null
}

export interface OidcProviderResponse {
  id: string
  label: string
}

export interface AuthMethodsResponse {
  password: boolean
  passkey: boolean
  emailCode: boolean
  oidcProviders: OidcProviderResponse[]
  recommendedMethod: string | null
}

export interface RootSetupStatusResponse {
  isRootConfigured: boolean
}

export interface AuthSessionResponse {
  identityId: string
  sessionToken: string
}

export interface InviteResponse {
  flowId: string
  code: string
  expiresAt: string
}

export interface CreateRootAdminRequest {
  setupToken: string
  login: string
  fullName: string
  email?: string | null
}

export interface UserResponse {
  id: string
  identityId: string
  login: string
  email: string | null
  phoneNumber: string | null
  fullName: string
  isRoot: boolean
  roleId: string | null
  roleName: string | null
  dedicatedAccess: string[]
  locationId: string | null
  deletedAt: string | null
}

export interface CreateRootAdminResponse {
  user: UserResponse
  invite: InviteResponse | null
}

export interface SignInRequest {
  login: string
  password: string
}

export interface PasskeyChallengeResponse {
  flowId: string
  options: Record<string, unknown>
}

export interface FinishPasskeySignInRequest {
  flowId: string
  credential: unknown
}

export interface StartEmailCodeSignInRequest {
  login: string
}

export interface EmailCodeChallengeResponse {
  flowId: string
}

export interface FinishEmailCodeSignInRequest {
  flowId: string
  login: string
  code: string
}

export interface OidcIdTokenSignInRequest {
  idToken: string
  nonce?: string | null
}

export interface AcceptInviteRequest {
  flowId: string
  code: string
}

export interface SetPasswordRequest {
  password: string
}

export interface FinishPasskeyRegistrationRequest {
  flowId: string
  credential: unknown
}

export interface PasskeyInfoResponse {
  id: string
  displayName: string
  addedAt: string | null
}

export interface LinkedOidcProviderResponse {
  provider: string
  subject: string
}

export interface UserCredentialsResponse {
  hasPassword: boolean
  passkeys: PasskeyInfoResponse[]
  oidcProviders: LinkedOidcProviderResponse[]
  canRemovePassword: boolean
  canRemovePasskey: boolean
}

export interface CurrentUserResponse {
  user: UserResponse
  effectiveAccess: string[]
}

export interface RoleResponse {
  id: string
  name: string
  accesses: string[]
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface RoleSummaryResponse extends RoleResponse {
  usersCount: number
}

export interface IdentityResponse {
  id: string
  login: string
  isEnabled: boolean
  isLinked: boolean
}

export interface ResourceResponse {
  name: string
  permissions: string[]
}

export interface GetUsersParams extends PageQuery {
  search?: string
  roleId?: string
  isDeleted?: boolean
}

export interface UpdateUserProfileRequest {
  fullName: string
  email?: string | null
  phoneNumber?: string | null
}

export interface CreateUserRequest {
  login: string
  fullName: string
  email?: string | null
  phoneNumber?: string | null
  roleId?: string | null
  dedicatedAccess?: string[]
  locationId?: string | null
}

export interface CreateUserResponse {
  user: UserResponse
  invite: InviteResponse | null
}

export interface UpdateUserAccessRequest {
  roleId?: string | null
  dedicatedAccess: string[]
}

export interface CreateRoleRequest {
  name: string
  accesses: string[]
}

export interface UpdateRoleRequest {
  name: string
  accesses: string[]
}

export interface GetRolesParams extends PageQuery {
  search?: string
}

export interface GetIdentitiesParams {
  term?: string
}

// ============================================================================
// Reworked v1 Domain Contracts (proposed for OpenKoqis.Api)
// Fullness is calculated by OpenKoqis.Embedded; Hampel filtering & anomaly
// detection are performed by OpenKoqis.Api. The dashboard only displays results.
// ============================================================================

export type BinType = 'Residential' | 'Commercial' | 'Public'
export type BinStatus = 'Working' | 'Cleaning' | 'Maintenance' | 'Inactive'

export interface SensorInfoDto {
  deviceId: string
  firmware: string
  batteryV: number
  modemType: string
  lastRssiDbm: number
}

export interface BinTelemetryDto {
  binId: string
  ts: string
  fillLevelPct: number
  tempC: number
  isSmokeDetected: boolean
  isOverloaded: boolean
  isFault: boolean
  batteryV?: number
}

export interface BinDto {
  id: string
  name: string
  address: string
  district: string
  type: BinType
  lat: number
  lon: number
  volumeM3: number
  status: BinStatus
  cleaningStartedAt: string | null
  lastCleanedAt: string | null
  fillLevelPct: number
  tempC: number
  isSmokeDetected: boolean
  isOverloaded: boolean
  sensor: SensorInfoDto
  lastTelemetry: BinTelemetryDto
}

export interface GetBinsParams {
  status?: BinStatus
  district?: string
  minFillLevel?: number
}

export type AlertSeverity = 'Info' | 'Warning' | 'Critical'
export type AlertType =
  | 'Overflow'
  | 'CleaningTimeout'
  | 'UnmarkedEmptying'
  | 'SensorFault'
  | 'Smoke'

export interface AlertDto {
  id: string
  binId: string
  binName: string
  address: string
  type: AlertType
  severity: AlertSeverity
  title: string
  message: string
  ts: string
  isResolved: boolean
  resolvedAt: string | null
}

export interface GetAlertsParams {
  isResolved?: boolean
  binId?: string
  severity?: AlertSeverity
}

export interface PickupDto {
  id: string
  binId: string
  binName: string
  address: string
  ts: string
  fillBeforePct: number
  confirmedByUserId: string | null
  isAutoDetected: boolean
  notes: string | null
}

export interface ConfirmPickupRequest {
  binId: string
  notes?: string
}

export interface DepotDto {
  name: string
  lat: number
  lon: number
}

export interface TruckDto {
  id: string
  code: string
  model: string
  capacityBins: number
  depot: DepotDto
  assignedDriver: string
  currentLoadBins: number
  status: 'InDepot' | 'OnRoute' | 'Unloading' | 'Maintenance'
}

export interface RouteStopDto {
  stopOrder: number
  binId: string
  binName: string
  address: string
  district: string
  lat: number
  lon: number
  fillLevelPct: number
  upperBound90Pct: number | null
  estimatedArrival: string
  completed: boolean
  isManualDetour: boolean
}

export interface WasteRouteDto {
  id: string
  date: string
  truck: TruckDto
  distanceKm: number
  stops: RouteStopDto[]
  manualDetourBinIds: string[]
  status: 'Planned' | 'InProgress' | 'Completed'
  sanpinRuleApplied: string
  shiftDurationHours: number
}

export interface DashboardSummaryDto {
  totalBins: number
  criticalCount: number
  warningCount: number
  normalCount: number
  cleaningCount: number
  activeAlertsCount: number
  ambientTempC: number
  sanpinIntervalDays: number
  sanpinRuleText: string
  lastSyncedAt: string
}

export interface BinForecastDto {
  binId: string
  binName: string
  address: string
  district: string
  currentFillPct: number
  predictedFillTomorrowPct: number
  upperBound90Pct: number
  recommendedForTomorrowRoute: boolean
}

export interface ForecastOverviewDto {
  modelName: string
  maePctPoints: number
  r2Score: number
  routeThresholdPct: number
  generatedAt: string
  bins: BinForecastDto[]
}
