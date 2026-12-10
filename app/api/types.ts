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
// Humans Module (aligned 1:1 with OpenKoqis.Humans.HttpApi on branch andrey/68)
// ============================================================================

export type RootAdminMode = 'CreateLocal' | 'LinkExternal'

export type OAuthProviderType = 'google' | 'apple' | 'oidc' | 'custom'

export interface OAuthProviderDto {
  id: string
  type: OAuthProviderType
  displayName: string
}

export interface AuthMethodsDto {
  password: boolean
  passkeys: boolean
  smsOtp: boolean
  oauthProviders: OAuthProviderDto[]
}

export interface AuthOptionsResponse {
  rootAdmin: {
    isConfigured: boolean
    mode: RootAdminMode
  }
  methods: AuthMethodsDto
}

export interface RootSetupStatusResponse {
  isRootConfigured: boolean
}

export interface CreateRootAdminRequest {
  setupToken: string
  login: string
  fullName: string
  password: string
}

export interface LinkRootAdminRequest {
  setupToken: string
  method: 'password' | 'passkey' | 'oauth'
  login?: string
  password?: string
  providerId?: string
  oauthCode?: string
  codeVerifier?: string
  passkeyChallengeId?: string
  passkeyCredential?: unknown
}

export interface PasskeyOptionsResponse {
  challengeId: string
  publicKey: Record<string, unknown>
}

export interface PasskeyVerifyRequest {
  challengeId: string
  credential: unknown
}

export interface OAuthExchangeRequest {
  code: string
  codeVerifier?: string
  redirectUri?: string
}

export interface SmsOtpRequest {
  phoneNumber: string
}

export interface SmsOtpVerifyRequest {
  phoneNumber: string
  code: string
}

export interface TokensResponse {
  accessToken: string
  refreshToken: string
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
  tokens: TokensResponse
}

export interface SignInRequest {
  login: string
  password: string
}

export interface RefreshTokensRequest {
  refreshToken: string
}

export interface SignOutRequest {
  refreshToken: string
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

export interface GetRolesParams extends PageQuery {
  search?: string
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
