import { ApiError } from '../http/HttpOpenKoqisApi'
import type { IOpenKoqisApi } from '../interface'
import type {
  AcceptInviteRequest,
  AlertDto,
  AuthMethodsResponse,
  AuthSessionResponse,
  BinDto,
  BinForecastDto,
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
  DeviceCapabilityDto,
  DeviceDto,
  DistrictMetricDto,
  DriverCrewDto,
  DriverRouteStopDto,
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
  TruckDto,
  UnboundBinOptionDto,
  UpdateRoleRequest,
  UpdateUserAccessRequest,
  UpdateUserProfileRequest,
  UserCredentialsResponse,
  UserResponse,
  WasteRouteDto
} from '../types'

interface MockOptions {
  initialRootConfigured?: boolean
}

function paginate<T>(items: T[], page = 1, pageSize = 20): PageResponse<T> {
  const safePage = Math.max(1, page)
  const safeSize = Math.max(1, pageSize)
  const start = (safePage - 1) * safeSize
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    pageSize: safeSize,
    pagesAvailable: Math.max(1, Math.ceil(items.length / safeSize))
  }
}

export class MockOpenKoqisApi implements IOpenKoqisApi {
  private isRootConfigured: boolean
  private activeUserId: string | null = null
  private pendingInviteUserId: string | null = null
  private mockHasPassword = true
  private mockPasskeys = [
    { id: 'mock-pk-1', displayName: 'MacBook Touch ID', addedAt: '2026-11-10T10:00:00Z' }
  ]
  private usersData: UserResponse[]
  private rolesData: RoleSummaryResponse[]
  private resourcesData: ResourceResponse[]
  private identitiesData: IdentityResponse[]
  private binsData: BinDto[]
  private telemetryHistory: Map<string, BinTelemetryDto[]>
  private devicesData: DeviceDto[]
  private crewsData: DriverCrewDto[]
  private alertsData: AlertDto[]
  private pickupsData: PickupDto[] = []
  private trucksData: TruckDto[]
  private manualDetourBinIds = new Set<string>()
  private completedBinIds = new Set<string>()
  private forecastMap = new Map<string, { tomorrow: number; upper90: number }>()

  constructor(options: MockOptions = {}) {
    this.isRootConfigured = options.initialRootConfigured ?? true

    const now = new Date().toISOString()

    this.resourcesData = [
      { name: 'users', permissions: ['read', 'create', 'edit', 'grant', 'delete'] },
      { name: 'roles', permissions: ['read', 'create', 'edit', 'delete'] },
      { name: 'identities', permissions: ['read'] },
      { name: 'bins', permissions: ['read', 'edit'] },
      { name: 'devices', permissions: ['read', 'edit'] },
      { name: 'alerts', permissions: ['read', 'resolve', 'delete'] },
      { name: 'routes', permissions: ['read', 'edit'] },
      { name: 'pickups', permissions: ['read', 'create'] },
      { name: 'forecasts', permissions: ['read'] }
    ]

    this.identitiesData = [
      { id: 'ext-1', login: 'emily.chen', isEnabled: true, isLinked: false },
      { id: 'ext-2', login: 'timur.alimov', isEnabled: true, isLinked: false },
      { id: 'ext-3', login: 'dispatcher', isEnabled: true, isLinked: true },
      { id: 'ext-4', login: 'old.contractor', isEnabled: false, isLinked: false }
    ]

    this.rolesData = [
      {
        id: '11111111-1111-7111-8111-000000000001',
        name: 'Dispatcher',
        accesses: ['bins:read,edit', 'devices:read,edit', 'alerts:read,resolve', 'routes:read,edit', 'pickups:read,create', 'forecasts:read'],
        createdBy: '00000000-0000-7000-8000-000000000001',
        createdAt: '2026-10-01T08:00:00Z',
        updatedAt: '2026-12-02T10:15:00Z',
        usersCount: 1
      },
      {
        id: '11111111-1111-7111-8111-000000000002',
        name: 'Driver',
        accesses: ['bins:read,edit', 'routes:read', 'pickups:read,create'],
        createdBy: '00000000-0000-7000-8000-000000000001',
        createdAt: '2026-10-01T08:00:00Z',
        updatedAt: '2026-11-25T14:30:00Z',
        usersCount: 1
      },
      {
        id: '11111111-1111-7111-8111-000000000003',
        name: 'Analyst',
        accesses: ['bins:read', 'alerts:read', 'routes:read', 'forecasts:read'],
        createdBy: '00000000-0000-7000-8000-000000000001',
        createdAt: '2026-10-01T08:00:00Z',
        updatedAt: '2026-11-18T09:00:00Z',
        usersCount: 1
      }
    ]

    this.usersData = [
      {
        id: '00000000-0000-7000-8000-000000000001',
        identityId: 'kc-root-001',
        login: 'root',
        email: 'root@openkoqis.internal',
        phoneNumber: '+7 700 000-00-01',
        fullName: 'Root Administrator',
        isRoot: true,
        roleId: null,
        roleName: null,
        dedicatedAccess: ['*:*'],
        locationId: null,
        deletedAt: null
      },
      {
        id: '00000000-0000-7000-8000-000000000002',
        identityId: 'kc-disp-001',
        login: 'dispatcher',
        email: 'dispatcher@openkoqis.kz',
        phoneNumber: '+7 701 555-11-22',
        fullName: 'Андрей Агафонов',
        isRoot: false,
        roleId: '11111111-1111-7111-8111-000000000001',
        roleName: 'Dispatcher',
        dedicatedAccess: ['forecasts:read'],
        locationId: null,
        deletedAt: null
      },
      {
        id: '00000000-0000-7000-8000-000000000003',
        identityId: 'kc-drv-001',
        login: 'driver01',
        email: 'driver01@openkoqis.kz',
        phoneNumber: '+7 777 321-44-55',
        fullName: 'Бексултан Куандыков',
        isRoot: false,
        roleId: '11111111-1111-7111-8111-000000000002',
        roleName: 'Driver',
        dedicatedAccess: [],
        locationId: null,
        deletedAt: null
      },
      {
        id: '00000000-0000-7000-8000-000000000004',
        identityId: 'kc-anl-001',
        login: 'aigerim.n',
        email: 'aigerim.n@openkoqis.kz',
        phoneNumber: '+7 707 812-33-40',
        fullName: 'Айгерим Нурланова',
        isRoot: false,
        roleId: '11111111-1111-7111-8111-000000000003',
        roleName: 'Analyst',
        dedicatedAccess: [],
        locationId: null,
        deletedAt: null
      },
      {
        id: '00000000-0000-7000-8000-000000000005',
        identityId: 'kc-del-001',
        login: 'sergey.v',
        email: 'sergey.v@openkoqis.kz',
        phoneNumber: null,
        fullName: 'Сергей Волков',
        isRoot: false,
        roleId: '11111111-1111-7111-8111-000000000002',
        roleName: 'Driver',
        dedicatedAccess: [],
        locationId: null,
        deletedAt: '2026-12-08T12:00:00Z'
      }
    ]

    this.binsData = this.createSeedBins(now)
    this.telemetryHistory = this.createSeedTelemetryHistory(this.binsData)
    this.devicesData = this.createSeedDevices(this.binsData, now)
    this.crewsData = this.createSeedCrews(this.binsData)

    this.alertsData = [
      {
        id: 'alt-alm-001',
        binId: 'alm-bin-101',
        binName: 'ALM-BIN-101',
        address: 'пр. Достык, 89',
        type: 'Overflow',
        severity: 'Critical',
        title: 'Контейнер переполнен',
        message: 'Уровень заполнения превысил 94% и требует срочного вывоза.',
        ts: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
        isResolved: false,
        resolvedAt: null
      },
      {
        id: 'alt-alm-002',
        binId: 'alm-bin-105',
        binName: 'ALM-BIN-105',
        address: 'пр. Аль-Фараби, 77',
        type: 'CleaningTimeout',
        severity: 'Warning',
        title: 'Задержка обслуживания контейнера',
        message: 'Обслуживание контейнера длится более 1 часа.',
        ts: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
        isResolved: false,
        resolvedAt: null
      },
      {
        id: 'alt-alm-003',
        binId: 'alm-bin-110',
        binName: 'ALM-BIN-110',
        address: 'ул. Абая, 150',
        type: 'SensorFault',
        severity: 'Warning',
        title: 'Нет связи с датчиком',
        message: 'Датчик 4870091842 не передаёт телеметрию более 6 часов.',
        ts: new Date(Date.now() - 125 * 60 * 1000).toISOString(),
        isResolved: false,
        resolvedAt: null
      }
    ]

    this.trucksData = [
      {
        id: 'trk-alm-01',
        code: 'TRUCK-01-ALM',
        model: 'КамАЗ-КО-440-4Д (18 м³)',
        capacityBins: 30,
        depot: {
          name: 'Автобаза «Тартып» (Алматы, пр. Рыскулова 57)',
          lat: 43.2750,
          lon: 76.8850
        },
        assignedDriver: 'Бексултан Куандыков',
        currentLoadBins: 19,
        status: 'OnRoute'
      },
      {
        id: 'trk-alm-02',
        code: 'TRUCK-02-ALM',
        model: 'MAN TGM 26.290 (22 м³)',
        capacityBins: 30,
        depot: {
          name: 'Автобаза «Тартып» (Алматы, пр. Рыскулова 57)',
          lat: 43.2750,
          lon: 76.8850
        },
        assignedDriver: 'Ерлан Сапаров',
        currentLoadBins: 0,
        status: 'InDepot'
      }
    ]
  }

  private createSeedBins(now: string): BinDto[] {
    const seeds: Array<{
      id: string
      siteId: string
      binNumber: number
      name: string
      address: string
      district: string
      type: BinDto['type']
      lat: number
      lon: number
      volumeM3: number
      status: BinStatus
      cleaningStartedAt?: string | null
      lastCleanedAt: string
      fillLevelPct: number
      tempC: number
      barcode: string
      batteryPct: number
      batteryV: number
      isOnline: boolean
      signalBars: number
      modemType: string
      rssi: number
      lastSeenMinAgo: number
      siteHint?: string
      tomorrow: number
      upper90: number
    }> = [
      // Site g1: пр. Достык, 89 (4 bins -> total 88%, ready for route)
      {
        id: 'alm-bin-101',
        siteId: 'site-dostyk-89',
        binNumber: 1,
        name: 'ALM-BIN-101',
        address: 'пр. Достык, 89',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2425,
        lon: 76.9582,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T08:30:00Z',
        fillLevelPct: 94,
        tempC: 4.5,
        barcode: '48701294',
        batteryPct: 86,
        batteryV: 3.92,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -66,
        lastSeenMinAgo: 2,
        siteHint: 'Узкий проезд во дворе, удобнее заезжать задним ходом',
        tomorrow: 98,
        upper90: 100
      },
      {
        id: 'alm-bin-102',
        siteId: 'site-dostyk-89',
        binNumber: 2,
        name: 'ALM-BIN-102',
        address: 'пр. Достык, 89',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2426,
        lon: 76.9584,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T08:30:00Z',
        fillLevelPct: 89,
        tempC: 4.5,
        barcode: '48701295',
        batteryPct: 74,
        batteryV: 3.81,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -68,
        lastSeenMinAgo: 3,
        siteHint: 'Узкий проезд во дворе, удобнее заезжать задним ходом',
        tomorrow: 95,
        upper90: 99
      },
      {
        id: 'alm-bin-103',
        siteId: 'site-dostyk-89',
        binNumber: 3,
        name: 'ALM-BIN-103',
        address: 'пр. Достык, 89',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2427,
        lon: 76.9586,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T08:30:00Z',
        fillLevelPct: 85,
        tempC: 4.4,
        barcode: '48701296',
        batteryPct: 19,
        batteryV: 3.41,
        isOnline: true,
        signalBars: 2,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -86,
        lastSeenMinAgo: 9,
        siteHint: 'Узкий проезд во дворе, удобнее заезжать задним ходом',
        tomorrow: 93,
        upper90: 98
      },
      {
        id: 'alm-bin-104',
        siteId: 'site-dostyk-89',
        binNumber: 4,
        name: 'ALM-BIN-104',
        address: 'пр. Достык, 89',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2428,
        lon: 76.9588,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T08:30:00Z',
        fillLevelPct: 82,
        tempC: 4.5,
        barcode: '48701297',
        batteryPct: 91,
        batteryV: 3.98,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -64,
        lastSeenMinAgo: 2,
        siteHint: 'Узкий проезд во дворе, удобнее заезжать задним ходом',
        tomorrow: 91,
        upper90: 96
      },

      // Site g2: пр. Аль-Фараби, 77 (2 bins -> 91% Cleaning, 79% Working)
      {
        id: 'alm-bin-105',
        siteId: 'site-alfarabi-77',
        binNumber: 1,
        name: 'ALM-BIN-105',
        address: 'пр. Аль-Фараби, 77',
        district: 'Бостандыкский район',
        type: 'Commercial',
        lat: 43.2185,
        lon: 76.9288,
        volumeM3: 2.4,
        status: 'Cleaning',
        cleaningStartedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
        lastCleanedAt: '2026-12-13T19:00:00Z',
        fillLevelPct: 91,
        tempC: 4.8,
        barcode: '487023108',
        batteryPct: 79,
        batteryV: 3.85,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -62,
        lastSeenMinAgo: 4,
        siteHint: 'Служебный заезд со стороны ул. Шашкина, площадка справа от рампы',
        tomorrow: 92,
        upper90: 97
      },
      {
        id: 'alm-bin-106',
        siteId: 'site-alfarabi-77',
        binNumber: 2,
        name: 'ALM-BIN-106',
        address: 'пр. Аль-Фараби, 77',
        district: 'Бостандыкский район',
        type: 'Commercial',
        lat: 43.2186,
        lon: 76.9290,
        volumeM3: 2.4,
        status: 'Working',
        lastCleanedAt: '2026-12-13T19:00:00Z',
        fillLevelPct: 79,
        tempC: 4.7,
        barcode: '487023109',
        batteryPct: 90,
        batteryV: 3.96,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -65,
        lastSeenMinAgo: 5,
        siteHint: 'Служебный заезд со стороны ул. Шашкина, площадка справа от рампы',
        tomorrow: 89,
        upper90: 94
      },

      // Site g3: ул. Гоголя, 114 (3 bins -> 99%, 52%, 4% -> group total 52% OK!)
      {
        id: 'alm-bin-107',
        siteId: 'site-gogolya-114',
        binNumber: 1,
        name: 'ALM-BIN-107',
        address: 'ул. Гоголя, 114',
        district: 'Алмалинский район',
        type: 'Public',
        lat: 43.2592,
        lon: 76.9435,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T11:20:00Z',
        fillLevelPct: 99,
        tempC: 5.0,
        barcode: '487041022',
        batteryPct: 64,
        batteryV: 3.74,
        isOnline: true,
        signalBars: 3,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -73,
        lastSeenMinAgo: 1,
        siteHint: 'Въезд с ул. Наурызбай батыра, площадка у торца здания',
        tomorrow: 96,
        upper90: 100
      },
      {
        id: 'alm-bin-108',
        siteId: 'site-gogolya-114',
        binNumber: 2,
        name: 'ALM-BIN-108',
        address: 'ул. Гоголя, 114',
        district: 'Алмалинский район',
        type: 'Public',
        lat: 43.2593,
        lon: 76.9437,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T11:20:00Z',
        fillLevelPct: 52,
        tempC: 5.0,
        barcode: '487041023',
        batteryPct: 82,
        batteryV: 3.89,
        isOnline: true,
        signalBars: 3,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -71,
        lastSeenMinAgo: 4,
        siteHint: 'Въезд с ул. Наурызбай батыра, площадка у торца здания',
        tomorrow: 68,
        upper90: 76
      },
      {
        id: 'alm-bin-109',
        siteId: 'site-gogolya-114',
        binNumber: 3,
        name: 'ALM-BIN-109',
        address: 'ул. Гоголя, 114',
        district: 'Алмалинский район',
        type: 'Public',
        lat: 43.2594,
        lon: 76.9439,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-14T07:00:00Z',
        fillLevelPct: 4,
        tempC: 4.9,
        barcode: '487041024',
        batteryPct: 88,
        batteryV: 3.94,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -67,
        lastSeenMinAgo: 3,
        siteHint: 'Въезд с ул. Наурызбай батыра, площадка у торца здания',
        tomorrow: 22,
        upper90: 31
      },

      // Site g4: ул. Абая, 150 (1 bin -> Maintenance, sensor offline)
      {
        id: 'alm-bin-110',
        siteId: 'site-abaya-150',
        binNumber: 1,
        name: 'ALM-BIN-110',
        address: 'ул. Абая, 150',
        district: 'Ауэзовский район',
        type: 'Residential',
        lat: 43.2378,
        lon: 76.8725,
        volumeM3: 1.1,
        status: 'Maintenance',
        lastCleanedAt: '2026-12-13T14:00:00Z',
        fillLevelPct: 18,
        tempC: 4.2,
        barcode: '4870091842',
        batteryPct: 55,
        batteryV: 3.69,
        isOnline: false,
        signalBars: 0,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -115,
        lastSeenMinAgo: 360,
        siteHint: 'Площадка на временном обслуживании',
        tomorrow: 26,
        upper90: 38
      },

      // Site g5: ул. Сатпаева, 42 (3 bins -> 52%, 41%, 28%)
      {
        id: 'alm-bin-111',
        siteId: 'site-satpayeva-42',
        binNumber: 1,
        name: 'ALM-BIN-111',
        address: 'ул. Сатпаева, 42',
        district: 'Бостандыкский район',
        type: 'Residential',
        lat: 43.2361,
        lon: 76.9242,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-14T06:40:00Z',
        fillLevelPct: 52,
        tempC: 4.6,
        barcode: '48708831',
        batteryPct: 92,
        batteryV: 4.01,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -61,
        lastSeenMinAgo: 3,
        siteHint: 'Въезд через шлагбаум со стороны ул. Байтурсынова',
        tomorrow: 86,
        upper90: 91
      },
      {
        id: 'alm-bin-112',
        siteId: 'site-satpayeva-42',
        binNumber: 2,
        name: 'ALM-BIN-112',
        address: 'ул. Сатпаева, 42',
        district: 'Бостандыкский район',
        type: 'Residential',
        lat: 43.2362,
        lon: 76.9244,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-14T06:40:00Z',
        fillLevelPct: 41,
        tempC: 4.6,
        barcode: '48708832',
        batteryPct: 84,
        batteryV: 3.91,
        isOnline: true,
        signalBars: 3,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -70,
        lastSeenMinAgo: 6,
        siteHint: 'Въезд через шлагбаум со стороны ул. Байтурсынова',
        tomorrow: 64,
        upper90: 74
      },
      {
        id: 'alm-bin-113',
        siteId: 'site-satpayeva-42',
        binNumber: 3,
        name: 'ALM-BIN-113',
        address: 'ул. Сатпаева, 42',
        district: 'Бостандыкский район',
        type: 'Residential',
        lat: 43.2363,
        lon: 76.9246,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-14T06:40:00Z',
        fillLevelPct: 28,
        tempC: 4.5,
        barcode: '48708833',
        batteryPct: 95,
        batteryV: 4.06,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -60,
        lastSeenMinAgo: 2,
        siteHint: 'Въезд через шлагбаум со стороны ул. Байтурсынова',
        tomorrow: 45,
        upper90: 55
      },

      // Site g6: мкр. Самал-2, д. 58 (2 bins -> 74%, 68%)
      {
        id: 'alm-bin-114',
        siteId: 'site-samal-58',
        binNumber: 1,
        name: 'ALM-BIN-114',
        address: 'мкр. Самал-2, д. 58',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2285,
        lon: 76.9542,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T10:15:00Z',
        fillLevelPct: 74,
        tempC: 4.6,
        barcode: '487055101',
        batteryPct: 81,
        batteryV: 3.88,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -68,
        lastSeenMinAgo: 4,
        siteHint: 'Заезд со стороны ул. Мендикулова',
        tomorrow: 84,
        upper90: 90
      },
      {
        id: 'alm-bin-115',
        siteId: 'site-samal-58',
        binNumber: 2,
        name: 'ALM-BIN-115',
        address: 'мкр. Самал-2, д. 58',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2286,
        lon: 76.9544,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T10:15:00Z',
        fillLevelPct: 68,
        tempC: 4.6,
        barcode: '487055102',
        batteryPct: 77,
        batteryV: 3.83,
        isOnline: true,
        signalBars: 3,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -74,
        lastSeenMinAgo: 7,
        siteHint: 'Заезд со стороны ул. Мендикулова',
        tomorrow: 79,
        upper90: 85
      },

      // Site g7: ул. Толе би, 189 (2 bins -> 46%, 38%)
      {
        id: 'alm-bin-116',
        siteId: 'site-tolebi-189',
        binNumber: 1,
        name: 'ALM-BIN-116',
        address: 'ул. Толе би, 189',
        district: 'Ауэзовский район',
        type: 'Residential',
        lat: 43.2520,
        lon: 76.8935,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-14T05:30:00Z',
        fillLevelPct: 46,
        tempC: 4.9,
        barcode: '487061204',
        batteryPct: 90,
        batteryV: 3.97,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -65,
        lastSeenMinAgo: 3,
        siteHint: 'Свободный заезд со стороны ул. Розыбакиева',
        tomorrow: 74,
        upper90: 82
      },
      {
        id: 'alm-bin-117',
        siteId: 'site-tolebi-189',
        binNumber: 2,
        name: 'ALM-BIN-117',
        address: 'ул. Толе би, 189',
        district: 'Ауэзовский район',
        type: 'Residential',
        lat: 43.2521,
        lon: 76.8937,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-14T05:30:00Z',
        fillLevelPct: 38,
        tempC: 4.9,
        barcode: '487061205',
        batteryPct: 88,
        batteryV: 3.94,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -66,
        lastSeenMinAgo: 5,
        siteHint: 'Свободный заезд со стороны ул. Розыбакиева',
        tomorrow: 62,
        upper90: 71
      },

      // Site g8: ул. Жибек Жолы, 64 (2 bins -> 89%, 84% -> total 87%, ready for route)
      {
        id: 'alm-bin-118',
        siteId: 'site-zhibek-64',
        binNumber: 1,
        name: 'ALM-BIN-118',
        address: 'ул. Жибек Жолы, 64',
        district: 'Алмалинский район',
        type: 'Commercial',
        lat: 43.2618,
        lon: 76.9472,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T09:10:00Z',
        fillLevelPct: 89,
        tempC: 5.1,
        barcode: '487073011',
        batteryPct: 72,
        batteryV: 3.79,
        isOnline: true,
        signalBars: 3,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -72,
        lastSeenMinAgo: 4,
        siteHint: 'Въезд с ул. Пушкина до 10:00',
        tomorrow: 96,
        upper90: 100
      },
      {
        id: 'alm-bin-119',
        siteId: 'site-zhibek-64',
        binNumber: 2,
        name: 'ALM-BIN-119',
        address: 'ул. Жибек Жолы, 64',
        district: 'Алмалинский район',
        type: 'Commercial',
        lat: 43.2619,
        lon: 76.9474,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T09:10:00Z',
        fillLevelPct: 84,
        tempC: 5.1,
        barcode: '487073012',
        batteryPct: 68,
        batteryV: 3.76,
        isOnline: true,
        signalBars: 3,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -75,
        lastSeenMinAgo: 6,
        siteHint: 'Въезд с ул. Пушкина до 10:00',
        tomorrow: 91,
        upper90: 97
      },

      // Additional stop for crews: ул. Омарова, 12
      {
        id: 'alm-bin-120',
        siteId: 'site-omarova-12',
        binNumber: 1,
        name: 'ALM-BIN-120',
        address: 'ул. Омарова, 12',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2355,
        lon: 76.9685,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-12-13T08:00:00Z',
        fillLevelPct: 84,
        tempC: 4.1,
        barcode: '487084110',
        batteryPct: 85,
        batteryV: 3.91,
        isOnline: true,
        signalBars: 4,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -67,
        lastSeenMinAgo: 3,
        siteHint: 'Внеплановый заезд по заявке диспетчера',
        tomorrow: 92,
        upper90: 97
      }
    ]

    return seeds.map((s, idx) => {
      this.forecastMap.set(s.id, { tomorrow: s.tomorrow, upper90: s.upper90 })
      const lastSeenIso = new Date(Date.now() - s.lastSeenMinAgo * 60 * 1000).toISOString()

      // Realistic mock telemetry mirroring ESP32 HC-SR04 + MQ-2 readings
      const isSensorError = !s.isOnline
      const fillState: BinTelemetryDto['fillState'] = isSensorError
        ? 'error'
        : s.fillLevelPct >= 90
          ? 'full'
          : s.fillLevelPct >= 70
            ? 'warn'
            : 'ok'

      const distanceCm = isSensorError
        ? null
        : Number((5.0 + ((100 - s.fillLevelPct) / 100) * 31.3).toFixed(1))

      const isSmokeAlarm = s.id === 'alm-bin-118'
      const isSmokeWarn = s.id === 'alm-bin-107'
      const isSmokeWarmup = s.id === 'alm-bin-109'

      const smokeState: BinTelemetryDto['smokeState'] = isSmokeWarmup
        ? 'warmup'
        : isSmokeAlarm
          ? 'alarm'
          : isSmokeWarn
            ? 'warn'
            : 'ok'

      const smokeBaseline = isSmokeWarmup ? null : 376 + (idx % 5) * 4
      const smokeLevel = isSmokeWarmup
        ? 412
        : isSmokeAlarm
          ? 712
          : isSmokeWarn
            ? (smokeBaseline ?? 380) + 152
            : (smokeBaseline ?? 380) + ((idx * 7) % 28) - 8

      const smokeWarmupLeftSec = isSmokeWarmup ? 36 : 0
      const uptimeSec = isSmokeWarmup ? 24 : 3600 * (6 + idx * 5) + idx * 137
      const connectedClients = idx % 4 === 0 ? 1 : 0

      const telemetry: BinTelemetryDto = {
        binId: s.id,
        ts: lastSeenIso,
        fillLevelPct: s.fillLevelPct,
        fillState,
        distanceCm,
        tempC: s.tempC,
        isSmokeDetected: isSmokeAlarm,
        smokeLevel,
        smokeBaseline,
        smokeState,
        smokeWarmupLeftSec,
        uptimeSec,
        connectedClients,
        isOverloaded: s.fillLevelPct >= 95,
        isFault: isSensorError,
        batteryV: s.batteryV
      }
      return {
        id: s.id,
        siteId: s.siteId,
        binNumber: s.binNumber,
        name: s.name,
        address: s.address,
        district: s.district,
        type: s.type,
        lat: s.lat,
        lon: s.lon,
        volumeM3: s.volumeM3,
        status: s.status,
        cleaningStartedAt: s.cleaningStartedAt ?? null,
        lastCleanedAt: s.lastCleanedAt,
        fillLevelPct: s.fillLevelPct,
        tempC: s.tempC,
        isSmokeDetected: isSmokeAlarm,
        isOverloaded: s.fillLevelPct >= 95,
        siteHint: s.siteHint ?? null,
        sensor: {
          deviceId: `dev-${String(idx + 1).padStart(2, '0')}`,
          barcode: s.barcode,
          firmware: 'v2.4.1-esp32',
          batteryV: s.batteryV,
          batteryPct: s.batteryPct,
          isOnline: s.isOnline,
          signalBars: s.signalBars,
          modemType: s.modemType,
          lastRssiDbm: s.rssi,
          lastSeenAt: lastSeenIso
        },
        lastTelemetry: telemetry
      }
    })
  }

  private createSeedTelemetryHistory(bins: BinDto[]): Map<string, BinTelemetryDto[]> {
    const map = new Map<string, BinTelemetryDto[]>()
    for (const bin of bins) {
      const points: BinTelemetryDto[] = []
      const nowMs = Date.now()
      const current = bin.fillLevelPct
      const stepCount = 6
      for (let i = 0; i < stepCount; i++) {
        const hoursAgo = i * 4
        const factor = Math.max(0.15, 1 - i * 0.12)
        const val = i === 0 ? current : Math.max(0, Math.round(current * factor))
        const last = bin.lastTelemetry
        points.push({
          binId: bin.id,
          ts: new Date(nowMs - hoursAgo * 3600 * 1000).toISOString(),
          fillLevelPct: val,
          fillState: i === 0 ? last.fillState : val >= 90 ? 'full' : val >= 70 ? 'warn' : 'ok',
          distanceCm:
            i === 0
              ? last.distanceCm
              : last.isFault
                ? null
                : Number((5.0 + ((100 - val) / 100) * 31.3).toFixed(1)),
          tempC: bin.tempC,
          isSmokeDetected: i === 0 ? bin.isSmokeDetected : false,
          smokeLevel: i === 0 ? last.smokeLevel : last.smokeBaseline ?? 380,
          smokeBaseline: last.smokeBaseline,
          smokeState: i === 0 ? last.smokeState : 'ok',
          smokeWarmupLeftSec: i === 0 ? last.smokeWarmupLeftSec : 0,
          uptimeSec:
            last.uptimeSec != null ? Math.max(0, last.uptimeSec - hoursAgo * 3600) : null,
          connectedClients: last.connectedClients,
          isOverloaded: val >= 95,
          isFault: bin.sensor.isOnline === false,
          batteryV: bin.sensor.batteryV
        })
      }
      map.set(bin.id, points)
    }
    return map
  }

  private createSeedDevices(bins: BinDto[], now: string): DeviceDto[] {
    const siteCounts = new Map<string, number>()
    for (const b of bins) {
      const key = b.siteId ?? b.address
      siteCounts.set(key, (siteCounts.get(key) ?? 0) + 1)
    }

    const hwProfiles: Array<{
      controller: string
      tags: string[]
      capabilities: DeviceCapabilityDto[]
    }> = [
      {
        controller: 'ESP32-S3',
        tags: ['Ультразвук', 'Дым', 'Камера'],
        capabilities: [
          { category: 'Контроллер', value: 'ESP32-S3' },
          { category: 'Ультразвук', value: 'JSN-SR04T' },
          { category: 'Датчик дыма', value: 'MQ-2' },
          { category: 'Камера', value: 'OV2640' },
          { category: 'Модем', value: 'SIM7080G (NB-IoT)' }
        ]
      },
      {
        controller: 'ESP32-S3',
        tags: ['Ультразвук', 'Дым'],
        capabilities: [
          { category: 'Контроллер', value: 'ESP32-S3' },
          { category: 'Ультразвук', value: 'JSN-SR04T' },
          { category: 'Датчик дыма', value: 'MQ-2' },
          { category: 'Модем', value: 'SIM7080G (NB-IoT)' }
        ]
      },
      {
        controller: 'ESP32-C6',
        tags: ['Ультразвук', 'Дым', 'Темп.'],
        capabilities: [
          { category: 'Контроллер', value: 'ESP32-C6' },
          { category: 'Ультразвук', value: 'A02YYUW' },
          { category: 'Датчик дыма', value: 'MQ-2' },
          { category: 'Термодатчик', value: 'BME280' },
          { category: 'Модем', value: 'SIM7080G (NB-IoT)' }
        ]
      },
      {
        controller: 'ESP32-WROOM',
        tags: ['Ультразвук', 'Темп.'],
        capabilities: [
          { category: 'Контроллер', value: 'ESP32-WROOM' },
          { category: 'Ультразвук', value: 'HC-SR04' },
          { category: 'Термодатчик', value: 'DS18B20' },
          { category: 'Модем', value: 'SIM7080G (NB-IoT)' }
        ]
      }
    ]

    const linked: DeviceDto[] = bins.map((b, idx) => {
      const profile =
        b.sensor.isOnline === false
          ? hwProfiles[3]!
          : hwProfiles[idx % 3]!
      const totalAtSite = siteCounts.get(b.siteId ?? b.address) ?? 1
      const num = b.binNumber ?? 1
      const posLabel = totalAtSite > 1 ? `Бак #${num} из ${totalAtSite}` : `Бак #${num}`
      return {
        id: b.sensor.deviceId,
        barcode: b.sensor.barcode ?? `4870${10000 + idx}`,
        controller: profile.controller,
        firmware: b.sensor.firmware,
        isOnline: b.sensor.isOnline ?? true,
        signalBars: b.sensor.signalBars ?? 4,
        lastRssiDbm: b.sensor.lastRssiDbm,
        batteryPct: b.sensor.batteryPct ?? 85,
        batteryV: b.sensor.batteryV,
        lastSeenAt: b.sensor.lastSeenAt ?? now,
        binId: b.id,
        binAddress: b.address,
        binPositionLabel: posLabel,
        binFillLevelPct: b.fillLevelPct,
        tags: [...profile.tags],
        capabilities: profile.capabilities.map(c => ({ ...c }))
      }
    })

    // Sort problematic devices near top for immediate visibility
    linked.sort((a, b) => {
      const score = (d: DeviceDto) => (!d.isOnline ? 0 : d.batteryPct <= 25 ? 1 : 2)
      return score(a) - score(b)
    })

    // Add 2 spare warehouse devices (free / ready to bind)
    const spares: DeviceDto[] = [
      {
        id: 'dev-spare-01',
        barcode: '487099015',
        controller: 'ESP32-S3',
        firmware: 'v2.4.1-esp32',
        isOnline: true,
        signalBars: 3,
        lastRssiDbm: -70,
        batteryPct: 100,
        batteryV: 4.18,
        lastSeenAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
        binId: null,
        binAddress: null,
        binPositionLabel: null,
        binFillLevelPct: null,
        tags: ['Ультразвук', 'Дым', 'Камера'],
        capabilities: hwProfiles[0]!.capabilities.map(c => ({ ...c }))
      },
      {
        id: 'dev-spare-02',
        barcode: '487099018',
        controller: 'ESP32-S3',
        firmware: 'v2.4.1-esp32',
        isOnline: true,
        signalBars: 4,
        lastRssiDbm: -63,
        batteryPct: 98,
        batteryV: 4.14,
        lastSeenAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        binId: null,
        binAddress: null,
        binPositionLabel: null,
        binFillLevelPct: null,
        tags: ['Ультразвук', 'Камера'],
        capabilities: [
          { category: 'Контроллер', value: 'ESP32-S3' },
          { category: 'Ультразвук', value: 'A02YYUW' },
          { category: 'Камера', value: 'OV2640' },
          { category: 'Модем', value: 'SIM7080G (NB-IoT)' }
        ]
      }
    ]

    return [...linked.slice(0, 5), spares[0]!, ...linked.slice(5), spares[1]!]
  }

  private createSeedCrews(bins: BinDto[]): DriverCrewDto[] {
    const byId = (id: string) => bins.find(b => b.id === id)
    const makeStop = (
      id: string,
      status: DriverRouteStopDto['status'],
      isManualDetour: boolean,
      distanceHint: string
    ): DriverRouteStopDto | null => {
      const b = byId(id)
      if (!b) return null
      return {
        binId: b.id,
        address: b.address,
        district: b.district,
        siteType: b.type,
        volumeM3: b.volumeM3,
        lat: b.lat,
        lon: b.lon,
        fillLevelPct: status === 'Completed' ? 0 : b.fillLevelPct,
        status,
        isManualDetour,
        distanceHint,
        accessHint: b.siteHint ?? null,
        issueReason: null
      }
    }

    const crew1Stops = [
      makeStop('alm-bin-111', 'Completed', false, '0 км'),
      makeStop('alm-bin-105', 'Cleaning', false, '1,8 км · 6 мин'),
      makeStop('alm-bin-101', 'Pending', false, '3,4 км · 11 мин'),
      makeStop('alm-bin-120', 'Pending', true, '2,2 км · 8 мин')
    ].filter((s): s is DriverRouteStopDto => Boolean(s))

    const crew2Stops = [
      makeStop('alm-bin-118', 'Completed', false, '0 км'),
      makeStop('alm-bin-107', 'Pending', false, '2,1 км · 7 мин')
    ].filter((s): s is DriverRouteStopDto => Boolean(s))

    return [
      {
        id: 'crew-1',
        fullName: 'Азамат Сериков',
        phoneNumber: '+7 701 412 88 19',
        truckLabel: 'КАМАЗ-53605 · 742 ALA 02',
        districtLabel: 'Медеуский и Бостандыкский',
        status: 'Cleaning',
        distanceKm: 18.4,
        etaMinutes: 75,
        stops: crew1Stops
      },
      {
        id: 'crew-2',
        fullName: 'Данияр Касымов',
        phoneNumber: '+7 707 551 09 44',
        truckLabel: 'МАЗ-5340 · 319 KZA 02',
        districtLabel: 'Алмалинский район',
        status: 'OnRoute',
        distanceKm: 12.6,
        etaMinutes: 50,
        stops: crew2Stops
      },
      {
        id: 'crew-3',
        fullName: 'Ерлан Нурпеисов',
        phoneNumber: '+7 777 210 63 12',
        truckLabel: 'КАМАЗ-53605 · 805 ALA 02',
        districtLabel: 'Ауэзовский район',
        status: 'Free',
        distanceKm: 0,
        etaMinutes: null,
        stops: []
      }
    ]
  }

  private syncBinToDevicesAndCrews(bin: BinDto) {
    for (const dev of this.devicesData) {
      if (dev.binId === bin.id) {
        dev.binFillLevelPct = bin.fillLevelPct
      }
    }
    for (const crew of this.crewsData) {
      let touched = false
      for (const stop of crew.stops) {
        if (stop.binId === bin.id) {
          stop.fillLevelPct = bin.fillLevelPct
          if (bin.status === 'Cleaning') {
            stop.status = 'Cleaning'
          } else if (bin.status === 'Working' && bin.fillLevelPct <= 10) {
            stop.status = 'Completed'
          }
          touched = true
        }
      }
      if (touched) {
        if (crew.stops.some(s => s.status === 'Cleaning')) {
          crew.status = 'Cleaning'
        } else if (crew.stops.some(s => s.status === 'Pending')) {
          crew.status = 'OnRoute'
        } else if (crew.stops.length > 0) {
          crew.status = 'Free'
        }
      }
    }
  }

  private getEffectiveAccessForUser(user: UserResponse): string[] {
    if (user.isRoot) return ['*:*']
    const role = this.rolesData.find(r => r.id === user.roleId)
    return Array.from(new Set([...(role?.accesses ?? []), ...user.dedicatedAccess]))
  }

  private buildRoute(districts?: string[]): WasteRouteDto {
    const truck = this.trucksData[0]!
    const activeBins = districts && districts.length > 0
      ? this.binsData.filter(b => districts.includes(b.district))
      : this.binsData

    const candidates = activeBins.filter(
      b => b.fillLevelPct >= 60 || this.manualDetourBinIds.has(b.id)
    )

    const sanpinRuleApplied = 'T = +4.5°C (> 0°C) — СанПиН РК: вывоз не реже 1 раза в сутки (каждые 24 часа)'

    if (candidates.length === 0) {
      return {
        id: 'RT-ALM-CURRENT',
        date: new Date().toISOString().slice(0, 10),
        truck,
        distanceKm: 0,
        stops: [],
        manualDetourBinIds: Array.from(this.manualDetourBinIds),
        status: 'Completed',
        sanpinRuleApplied,
        shiftDurationHours: 0
      }
    }

    // Simple mock ordering (in production, TruckBrain / OR-Tools computes the route server-side)
    const ordered = [...candidates].sort((a, b) => b.fillLevelPct - a.fillLevelPct)

    const stops = ordered.map((bin, idx) => ({
      stopOrder: idx + 1,
      binId: bin.id,
      binName: bin.name,
      address: bin.address,
      district: bin.district,
      lat: bin.lat,
      lon: bin.lon,
      fillLevelPct: bin.fillLevelPct,
      upperBound90Pct: this.forecastMap.get(bin.id)?.upper90 ?? null,
      estimatedArrival: `08:${String(30 + idx * 12).padStart(2, '0')}`,
      completed: this.completedBinIds.has(bin.id) && bin.fillLevelPct <= 15,
      isManualDetour: this.manualDetourBinIds.has(bin.id)
    }))

    const distanceKm = parseFloat((stops.length * 4.2).toFixed(1))
    const shiftDurationHours = parseFloat(Math.min(8.0, stops.length * 0.25 + 0.5).toFixed(1))

    return {
      id: 'RT-ALM-CURRENT',
      date: new Date().toISOString().slice(0, 10),
      truck,
      distanceKm,
      stops,
      manualDetourBinIds: Array.from(this.manualDetourBinIds),
      status: 'InProgress',
      sanpinRuleApplied,
      shiftDurationHours
    }
  }

  auth = {
    getAuthMethods: async (): Promise<AuthMethodsResponse> => {
      return {
        password: true,
        passkey: true,
        emailCode: true,
        oidcProviders: [
          { id: 'google', label: 'Google' },
          { id: 'apple', label: 'Apple' }
        ],
        recommendedMethod: 'passkey'
      }
    },

    getRootSetupStatus: async (): Promise<RootSetupStatusResponse> => {
      return { isRootConfigured: this.isRootConfigured }
    },

    createRootAdmin: async (req: CreateRootAdminRequest): Promise<CreateRootAdminResponse> => {
      if (this.isRootConfigured) {
        throw new Error('Root Admin уже настроен.')
      }
      if (!req.setupToken.trim()) {
        throw new Error('Укажите токен инициализации.')
      }
      if (!req.login.trim() || !req.fullName.trim()) {
        throw new Error('Укажите логин и полное имя.')
      }

      const rootUser: UserResponse = {
        id: '00000000-0000-7000-8000-000000000001',
        identityId: `mock-root-${Date.now()}`,
        login: req.login.trim(),
        email: req.email?.trim() || null,
        phoneNumber: null,
        fullName: req.fullName.trim(),
        isRoot: true,
        roleId: null,
        roleName: null,
        dedicatedAccess: ['*:*'],
        locationId: null,
        deletedAt: null
      }

      this.usersData = [rootUser, ...this.usersData.filter(u => !u.isRoot)]
      this.isRootConfigured = true
      this.pendingInviteUserId = rootUser.id
      this.mockHasPassword = false
      this.mockPasskeys = []

      return {
        user: rootUser,
        invite: {
          flowId: `mock-root-invite-${Date.now()}`,
          code: '482910',
          expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString()
        }
      }
    },

    signInWithPassword: async (req: SignInRequest): Promise<AuthSessionResponse> => {
      const login = req.login.trim().toLowerCase()
      if (!login || !req.password) {
        throw new Error('Введите логин и пароль.')
      }

      const matched =
        this.usersData.find(
          u =>
            u.login.toLowerCase() === login ||
            (u.email && u.email.toLowerCase() === login)
        ) ?? this.usersData.find(u => !u.isRoot) ?? this.usersData[0]!

      this.activeUserId = matched.id

      return {
        identityId: matched.identityId,
        sessionToken: `mock-session-${matched.id}`
      }
    },

    startPasskeySignIn: async (): Promise<PasskeyChallengeResponse> => {
      return {
        flowId: `mock-passkey-flow-${Date.now()}`,
        options: { challenge: 'bW9jay13ZWJhdXRobi1jaGFsbGVuZ2U' }
      }
    },

    finishPasskeySignIn: async (_req: FinishPasskeySignInRequest): Promise<AuthSessionResponse> => {
      const user = this.usersData.find(u => !u.isRoot) ?? this.usersData[0]!
      this.activeUserId = user.id
      return {
        identityId: user.identityId,
        sessionToken: `mock-session-${user.id}`
      }
    },

    startEmailCodeSignIn: async (req: StartEmailCodeSignInRequest): Promise<EmailCodeChallengeResponse> => {
      if (!req.login.trim()) {
        throw new Error('Введите email или логин.')
      }
      return {
        flowId: `mock-code-flow-${Date.now()}`
      }
    },

    finishEmailCodeSignIn: async (req: FinishEmailCodeSignInRequest): Promise<AuthSessionResponse> => {
      if (req.code.trim().length < 6) {
        throw new Error('Введите 6-значный код из письма.')
      }
      const login = req.login.trim().toLowerCase()
      const user =
        this.usersData.find(
          u =>
            u.login.toLowerCase() === login ||
            (u.email && u.email.toLowerCase() === login)
        ) ?? this.usersData.find(u => !u.isRoot) ?? this.usersData[0]!
      this.activeUserId = user.id
      return {
        identityId: user.identityId,
        sessionToken: `mock-session-${user.id}`
      }
    },

    getOidcSignInUrl: (providerId: string): string => {
      return `/login?code=mock-oidc-code-${encodeURIComponent(providerId)}`
    },

    completeOidcSignIn: async (code: string): Promise<AuthSessionResponse> => {
      if (!code) {
        throw new Error('Отсутствует код авторизации.')
      }
      const user = this.usersData.find(u => !u.isRoot) ?? this.usersData[0]!
      this.activeUserId = user.id
      return {
        identityId: user.identityId,
        sessionToken: `mock-session-${user.id}`
      }
    },

    signInWithOidcIdToken: async (_providerId: string, req: OidcIdTokenSignInRequest): Promise<AuthSessionResponse> => {
      if (!req.idToken) {
        throw new Error('Отсутствует ID токен.')
      }
      const user = this.usersData.find(u => !u.isRoot) ?? this.usersData[0]!
      this.activeUserId = user.id
      return {
        identityId: user.identityId,
        sessionToken: `mock-session-${user.id}`
      }
    },

    acceptInvite: async (req: AcceptInviteRequest): Promise<AuthSessionResponse> => {
      if (!req.flowId.trim() || !req.code.trim()) {
        throw new Error('Укажите идентификатор и код приглашения.')
      }
      const user =
        this.usersData.find(u => u.id === this.pendingInviteUserId) ??
        this.usersData.find(u => !u.isRoot) ??
        this.usersData[0]!
      this.activeUserId = user.id
      this.pendingInviteUserId = null
      return {
        identityId: user.identityId,
        sessionToken: `mock-session-${user.id}`
      }
    },

    getCredentials: async (): Promise<UserCredentialsResponse> => {
      return {
        hasPassword: this.mockHasPassword,
        passkeys: [...this.mockPasskeys],
        oidcProviders: [],
        canRemovePassword: this.mockPasskeys.length > 0,
        canRemovePasskey: this.mockHasPassword || this.mockPasskeys.length > 1
      }
    },

    setPassword: async (req: SetPasswordRequest): Promise<void> => {
      if (req.password.length < 8) {
        throw new Error('Пароль должен содержать минимум 8 символов.')
      }
      this.mockHasPassword = true
    },

    removePassword: async (): Promise<void> => {
      if (this.mockPasskeys.length === 0) {
        throw new Error('Нельзя удалить единственный способ входа.')
      }
      this.mockHasPassword = false
    },

    startPasskeyRegistration: async (): Promise<PasskeyChallengeResponse> => {
      return {
        flowId: `mock-pk-reg-${Date.now()}`,
        options: { challenge: 'bW9jay1yZWdpc3RyYXRpb24tY2hhbGxlbmdl' }
      }
    },

    finishPasskeyRegistration: async (_req: FinishPasskeyRegistrationRequest): Promise<void> => {
      this.mockPasskeys.push({
        id: `mock-pk-${Date.now()}`,
        displayName: 'Passkey',
        addedAt: new Date().toISOString()
      })
    },

    removePasskey: async (credentialId: string): Promise<void> => {
      this.mockPasskeys = this.mockPasskeys.filter(pk => pk.id !== credentialId)
    },

    signOut: async (): Promise<void> => {
      this.activeUserId = null
    },

    getCurrentUser: async (): Promise<CurrentUserResponse> => {
      if (!this.activeUserId) {
        throw new Error('Сессия не активна.')
      }

      const user = this.usersData.find(u => u.id === this.activeUserId)
      if (!user) {
        throw new Error('Пользователь не найден.')
      }

      return {
        user,
        effectiveAccess: this.getEffectiveAccessForUser(user)
      }
    }
  }

  users = {
    getUsers: async (params?: GetUsersParams): Promise<PageResponse<UserResponse>> => {
      let list = this.usersData.filter(u => Boolean(u.deletedAt) === Boolean(params?.isDeleted))
      if (params?.roleId) {
        list = list.filter(u => u.roleId === params.roleId)
      }
      if (params?.search) {
        const q = params.search.toLowerCase()
        list = list.filter(
          u =>
            u.login.toLowerCase().includes(q) ||
            u.fullName.toLowerCase().includes(q) ||
            (u.email && u.email.toLowerCase().includes(q))
        )
      }
      return paginate(
        list.map(u => ({ ...u, dedicatedAccess: [...u.dedicatedAccess] })),
        params?.page,
        params?.pageSize
      )
    },

    getUserById: async (id: string): Promise<UserResponse> => {
      const found = this.usersData.find(u => u.id === id)
      if (!found) throw new Error(`User ${id} not found`)
      return { ...found, dedicatedAccess: [...found.dedicatedAccess] }
    },

    createUser: async (req: CreateUserRequest): Promise<CreateUserResponse> => {
      const login = req.login.trim()
      const fullName = req.fullName.trim()
      const email = req.email?.trim() || null
      const phoneNumber = req.phoneNumber?.trim() || null

      const errors: Record<string, string[]> = {}
      if (!login) errors.Login = ['Укажите логин.']
      else if (this.usersData.some(u => u.login.toLowerCase() === login.toLowerCase())) {
        errors.Login = ['Пользователь с таким логином уже существует.']
      }
      if (!fullName) errors.FullName = ['Укажите полное имя.']
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.Email = ['Некорректный формат email.']
      }
      if (phoneNumber && !/^\+?[0-9\s\-()]{7,20}$/.test(phoneNumber)) {
        errors.PhoneNumber = ['Некорректный формат номера телефона.']
      }
      if (Object.keys(errors).length > 0) {
        throw new ApiError(
          'One or more validation errors occurred.',
          { title: 'One or more validation errors occurred.', status: 400, errors },
          400
        )
      }

      const role = req.roleId ? this.rolesData.find(r => r.id === req.roleId) ?? null : null
      const created: UserResponse = {
        id: `00000000-0000-7000-8000-${Date.now().toString().slice(-12).padStart(12, '0')}`,
        identityId: `kc-usr-${Date.now()}`,
        login,
        email,
        phoneNumber,
        fullName,
        isRoot: false,
        roleId: role?.id ?? null,
        roleName: role?.name ?? null,
        dedicatedAccess: [...(req.dedicatedAccess ?? [])],
        locationId: req.locationId ?? null,
        deletedAt: null
      }

      this.usersData.unshift(created)
      const extIdentity = this.identitiesData.find(
        i => i.login.toLowerCase() === login.toLowerCase()
      )
      if (extIdentity) {
        extIdentity.isLinked = true
      }

      const code = String(Math.floor(100000 + Math.random() * 900000))
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

      return {
        user: { ...created },
        invite: {
          flowId: `inv-${Math.random().toString(36).slice(2, 10)}`,
          code,
          expiresAt
        }
      }
    },

    updateUserProfile: async (id: string, req: UpdateUserProfileRequest): Promise<UserResponse> => {
      const idx = this.usersData.findIndex(u => u.id === id)
      if (idx === -1) {
        throw new Error(`User ${id} not found`)
      }
      const trimmedName = req.fullName.trim()
      const trimmedEmail = req.email?.trim() || null
      const trimmedPhone = req.phoneNumber?.trim() || null

      const errors: Record<string, string[]> = {}
      if (!trimmedName) {
        errors.FullName = ['Укажите полное имя.']
      }
      if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        errors.Email = ['Некорректный формат email.']
      }
      if (trimmedPhone && !/^\+?[0-9\s\-()]{7,20}$/.test(trimmedPhone)) {
        errors.PhoneNumber = ['Некорректный формат номера телефона.']
      }
      if (Object.keys(errors).length > 0) {
        throw new ApiError(
          'One or more validation errors occurred.',
          {
            title: 'One or more validation errors occurred.',
            status: 400,
            errors
          },
          400
        )
      }

      const current = this.usersData[idx]!
      const updated: UserResponse = {
        ...current,
        fullName: trimmedName,
        email: trimmedEmail,
        phoneNumber: trimmedPhone
      }
      this.usersData[idx] = updated
      return { ...updated }
    },

    updateUserAccess: async (id: string, req: UpdateUserAccessRequest): Promise<UserResponse> => {
      const idx = this.usersData.findIndex(u => u.id === id)
      if (idx === -1) throw new Error(`User ${id} not found`)
      const current = this.usersData[idx]!
      if (current.isRoot) {
        throw new ApiError('Cannot modify Root Admin access.', { status: 403 }, 403)
      }
      const role = req.roleId ? this.rolesData.find(r => r.id === req.roleId) ?? null : null
      const updated: UserResponse = {
        ...current,
        roleId: role?.id ?? null,
        roleName: role?.name ?? null,
        dedicatedAccess: [...req.dedicatedAccess]
      }
      this.usersData[idx] = updated
      return { ...updated, dedicatedAccess: [...updated.dedicatedAccess] }
    },

    deleteUser: async (id: string): Promise<void> => {
      const idx = this.usersData.findIndex(u => u.id === id)
      if (idx === -1) throw new Error(`User ${id} not found`)
      const current = this.usersData[idx]!
      if (current.isRoot) {
        throw new ApiError('Cannot delete Root Admin.', { status: 403 }, 403)
      }
      this.usersData[idx] = {
        ...current,
        deletedAt: new Date().toISOString()
      }
    },

    restoreUser: async (id: string): Promise<UserResponse> => {
      const idx = this.usersData.findIndex(u => u.id === id)
      if (idx === -1) throw new Error(`User ${id} not found`)
      const current = this.usersData[idx]!
      const restored: UserResponse = {
        ...current,
        deletedAt: null
      }
      this.usersData[idx] = restored
      return { ...restored }
    }
  }

  roles = {
    getRoles: async (params?: GetRolesParams): Promise<PageResponse<RoleSummaryResponse>> => {
      let list = this.rolesData.map(r => ({
        ...r,
        accesses: [...r.accesses],
        usersCount: this.usersData.filter(u => !u.deletedAt && u.roleId === r.id).length
      }))
      if (params?.search) {
        const q = params.search.toLowerCase()
        list = list.filter(r => r.name.toLowerCase().includes(q))
      }
      return paginate(list, params?.page, params?.pageSize)
    },

    getRoleById: async (id: string): Promise<RoleSummaryResponse> => {
      const found = this.rolesData.find(r => r.id === id)
      if (!found) throw new Error(`Role ${id} not found`)
      return {
        ...found,
        accesses: [...found.accesses],
        usersCount: this.usersData.filter(u => !u.deletedAt && u.roleId === found.id).length
      }
    },

    createRole: async (req: CreateRoleRequest): Promise<RoleResponse> => {
      const name = req.name.trim()
      const errors: Record<string, string[]> = {}
      if (!name) errors.Name = ['Укажите название роли.']
      else if (this.rolesData.some(r => r.name.toLowerCase() === name.toLowerCase())) {
        errors.Name = ['Роль с таким названием уже существует.']
      }
      if (Object.keys(errors).length > 0) {
        throw new ApiError(
          'One or more validation errors occurred.',
          { title: 'One or more validation errors occurred.', status: 400, errors },
          400
        )
      }

      const now = new Date().toISOString()
      const created: RoleSummaryResponse = {
        id: `11111111-1111-7111-8111-${Date.now().toString().slice(-12).padStart(12, '0')}`,
        name,
        accesses: [...req.accesses],
        createdBy: this.activeUserId ?? '00000000-0000-7000-8000-000000000001',
        createdAt: now,
        updatedAt: now,
        usersCount: 0
      }
      this.rolesData.push(created)
      return { ...created, accesses: [...created.accesses] }
    },

    updateRole: async (id: string, req: UpdateRoleRequest): Promise<RoleResponse> => {
      const idx = this.rolesData.findIndex(r => r.id === id)
      if (idx === -1) throw new Error(`Role ${id} not found`)
      const name = req.name.trim()
      const errors: Record<string, string[]> = {}
      if (!name) errors.Name = ['Укажите название роли.']
      else if (this.rolesData.some(r => r.id !== id && r.name.toLowerCase() === name.toLowerCase())) {
        errors.Name = ['Роль с таким названием уже существует.']
      }
      if (Object.keys(errors).length > 0) {
        throw new ApiError(
          'One or more validation errors occurred.',
          { title: 'One or more validation errors occurred.', status: 400, errors },
          400
        )
      }

      const current = this.rolesData[idx]!
      const updated: RoleSummaryResponse = {
        ...current,
        name,
        accesses: [...req.accesses],
        updatedAt: new Date().toISOString()
      }
      this.rolesData[idx] = updated
      this.usersData = this.usersData.map(u =>
        u.roleId === id ? { ...u, roleName: name } : u
      )
      return { ...updated, accesses: [...updated.accesses] }
    },

    deleteRole: async (id: string, options?: { force?: boolean }): Promise<void> => {
      const idx = this.rolesData.findIndex(r => r.id === id)
      if (idx === -1) throw new Error(`Role ${id} not found`)
      const assignedCount = this.usersData.filter(u => !u.deletedAt && u.roleId === id).length
      if (assignedCount > 0 && !options?.force) {
        throw new ApiError(
          'Role is assigned to users. Pass force=true to unassign and delete.',
          { status: 409, errorCode: 'Role.InUse' },
          409
        )
      }
      this.rolesData.splice(idx, 1)
      this.usersData = this.usersData.map(u =>
        u.roleId === id ? { ...u, roleId: null, roleName: null } : u
      )
    }
  }

  resources = {
    getResources: async (): Promise<ResourceResponse[]> => {
      return this.resourcesData.map(r => ({ ...r, permissions: [...r.permissions] }))
    }
  }

  identities = {
    getIdentities: async (params?: GetIdentitiesParams): Promise<IdentityResponse[]> => {
      const term = params?.term?.trim().toLowerCase()
      const list = term
        ? this.identitiesData.filter(i => i.login.toLowerCase().includes(term))
        : this.identitiesData
      return list.map(i => ({ ...i }))
    }
  }

  bins = {
    getAll: async (params?: GetBinsParams): Promise<BinDto[]> => {
      let list = this.binsData.map(b => ({ ...b }))
      if (params?.status) {
        list = list.filter(b => b.status === params.status)
      }
      if (params?.district) {
        list = list.filter(b => b.district === params.district)
      }
      if (typeof params?.minFillLevel === 'number') {
        list = list.filter(b => b.fillLevelPct >= params.minFillLevel!)
      }
      return list
    },

    getById: async (id: string): Promise<BinDto> => {
      const found = this.binsData.find(b => b.id === id)
      if (!found) throw new Error(`Bin ${id} not found`)
      return { ...found }
    },

    getTelemetryHistory: async (id: string): Promise<BinTelemetryDto[]> => {
      return [...(this.telemetryHistory.get(id) ?? [])]
    },

    updateStatus: async (id: string, status: BinStatus): Promise<BinDto> => {
      const bin = this.binsData.find(b => b.id === id)
      if (!bin) throw new Error(`Bin ${id} not found`)

      const now = new Date().toISOString()
      bin.status = status

      if (status === 'Cleaning') {
        bin.cleaningStartedAt = now
        this.alertsData = this.alertsData.filter(
          a => !(a.binId === id && a.type === 'CleaningTimeout')
        )
        this.alertsData.unshift({
          id: `alt-cleaning-${id}-${Date.now()}`,
          binId: bin.id,
          binName: bin.name,
          address: bin.address,
          type: 'CleaningTimeout',
          severity: 'Warning',
          title: 'Контейнер в статусе Cleaning',
          message: `${bin.name} переведён в статус «Cleaning». Идёт обслуживание контейнера.`,
          ts: now,
          isResolved: false,
          resolvedAt: null
        })
      } else if (status === 'Working') {
        bin.cleaningStartedAt = null
        if (bin.fillLevelPct > 85) {
          bin.fillLevelPct = 5.0
          bin.isOverloaded = false
          bin.lastCleanedAt = now
          bin.lastTelemetry = {
            ...bin.lastTelemetry,
            ts: now,
            fillLevelPct: 5.0,
            isOverloaded: false
          }
          this.completedBinIds.add(id)
          this.manualDetourBinIds.delete(id)
          this.alertsData = this.alertsData.filter(a => a.binId !== id)
        }
      }

      this.syncBinToDevicesAndCrews(bin)
      return { ...bin }
    }
  }

  alerts = {
    getAll: async (params?: GetAlertsParams): Promise<AlertDto[]> => {
      let list = this.alertsData.map(a => ({ ...a }))
      if (typeof params?.isResolved === 'boolean') {
        list = list.filter(a => a.isResolved === params.isResolved)
      }
      if (params?.binId) {
        list = list.filter(a => a.binId === params.binId)
      }
      if (params?.severity) {
        list = list.filter(a => a.severity === params.severity)
      }
      return list
    },

    resolve: async (id: string): Promise<void> => {
      const alert = this.alertsData.find(a => a.id === id)
      if (alert) {
        alert.isResolved = true
        alert.resolvedAt = new Date().toISOString()
      }
    },

    delete: async (id: string): Promise<void> => {
      this.alertsData = this.alertsData.filter(a => a.id !== id)
    }
  }

  pickups = {
    getAll: async (): Promise<PickupDto[]> => {
      return [...this.pickupsData]
    },

    confirmPickup: async (req: ConfirmPickupRequest): Promise<PickupDto> => {
      const bin = this.binsData.find(b => b.id === req.binId)
      if (!bin) throw new Error(`Bin ${req.binId} not found`)

      const now = new Date().toISOString()
      const fillBeforePct = bin.fillLevelPct

      bin.status = 'Working'
      bin.cleaningStartedAt = null
      bin.fillLevelPct = 5.0
      bin.isOverloaded = false
      bin.lastCleanedAt = now
      bin.lastTelemetry = {
        ...bin.lastTelemetry,
        ts: now,
        fillLevelPct: 5.0,
        isOverloaded: false
      }
      this.telemetryHistory.get(bin.id)?.unshift(bin.lastTelemetry)

      this.completedBinIds.add(bin.id)
      this.manualDetourBinIds.delete(bin.id)
      this.alertsData = this.alertsData.filter(a => a.binId !== bin.id)
      this.syncBinToDevicesAndCrews(bin)

      const pickup: PickupDto = {
        id: `pkp-${Date.now()}`,
        binId: bin.id,
        binName: bin.name,
        address: bin.address,
        ts: now,
        fillBeforePct,
        confirmedByUserId: this.activeUserId,
        isAutoDetected: false,
        notes: req.notes ?? null
      }
      this.pickupsData.unshift(pickup)
      return pickup
    }
  }

  routes = {
    getCurrentRoute: async (params?: { districts?: string[] }): Promise<WasteRouteDto> => {
      return this.buildRoute(params?.districts)
    },

    addDetour: async (binId: string): Promise<WasteRouteDto> => {
      this.manualDetourBinIds.add(binId)
      return this.buildRoute()
    },

    removeDetour: async (binId: string): Promise<WasteRouteDto> => {
      this.manualDetourBinIds.delete(binId)
      return this.buildRoute()
    }
  }

  system = {
    getDashboardSummary: async (): Promise<DashboardSummaryDto> => {
      const activeAlerts = this.alertsData.filter(a => !a.isResolved)
      const ambientTempC = 4.5
      return {
        totalBins: this.binsData.length,
        criticalCount: this.binsData.filter(b => b.fillLevelPct >= 85).length,
        warningCount: this.binsData.filter(b => b.fillLevelPct >= 60 && b.fillLevelPct < 85).length,
        normalCount: this.binsData.filter(b => b.fillLevelPct < 60).length,
        cleaningCount: this.binsData.filter(b => b.status === 'Cleaning').length,
        activeAlertsCount: activeAlerts.length,
        ambientTempC,
        sanpinIntervalDays: ambientTempC > 0 ? 1 : 3,
        sanpinRuleText:
          ambientTempC > 0
            ? `СанПиН РК: +${ambientTempC}°C (Вывоз ежедневно)`
            : `СанПиН РК: ${ambientTempC}°C (Вывоз раз в 3 суток)`,
        lastSyncedAt: new Date().toISOString()
      }
    }
  }

  forecasts = {
    getOverview: async (): Promise<ForecastOverviewDto> => {
      const routeThresholdPct = 75
      const bins: BinForecastDto[] = this.binsData.map(bin => {
        const fc = this.forecastMap.get(bin.id) ?? {
          tomorrow: Math.min(100, bin.fillLevelPct + 12),
          upper90: Math.min(100, bin.fillLevelPct + 24)
        }
        return {
          binId: bin.id,
          binName: bin.name,
          address: bin.address,
          district: bin.district,
          currentFillPct: bin.fillLevelPct,
          predictedFillTomorrowPct: fc.tomorrow,
          upperBound90Pct: fc.upper90,
          recommendedForTomorrowRoute: fc.upper90 >= routeThresholdPct
        }
      })

      return {
        modelName: 'Ridge Regression (OpenKoqis ML)',
        maePctPoints: 6.0,
        r2Score: 0.78,
        routeThresholdPct,
        generatedAt: new Date().toISOString(),
        bins
      }
    }
  }

  devices = {
    getDevices: async (params?: GetDevicesParams): Promise<PageResponse<DeviceDto>> => {
      let list = this.devicesData.map(d => ({
        ...d,
        tags: [...d.tags],
        capabilities: d.capabilities.map(c => ({ ...c }))
      }))
      if (params?.search?.trim()) {
        const q = params.search.trim().toLowerCase()
        list = list.filter(
          d =>
            d.barcode.toLowerCase().includes(q) ||
            d.controller.toLowerCase().includes(q) ||
            (d.binAddress && d.binAddress.toLowerCase().includes(q))
        )
      }
      if (params?.filter === 'offline') {
        list = list.filter(d => !d.isOnline)
      } else if (params?.filter === 'low') {
        list = list.filter(d => d.batteryPct <= 25)
      } else if (params?.filter === 'free') {
        list = list.filter(d => d.binId === null)
      }
      return paginate(list, params?.page ?? 1, params?.pageSize ?? 6)
    },

    getUnboundBins: async (): Promise<UnboundBinOptionDto[]> => {
      const boundBinIds = new Set(this.devicesData.map(d => d.binId).filter(Boolean))
      const unboundFromBins: UnboundBinOptionDto[] = this.binsData
        .filter(b => !boundBinIds.has(b.id))
        .map(b => ({
          binId: b.id,
          address: b.address,
          positionLabel: `Бак #${b.binNumber ?? 1}`
        }))
      if (unboundFromBins.length > 0) return unboundFromBins
      return [
        { binId: 'unbound-panfilova-98', address: 'ул. Панфилова, 98', positionLabel: 'Бак #1' },
        { binId: 'unbound-kabanbay-132', address: 'ул. Кабанбай батыра, 132', positionLabel: 'Бак #2 из 2' }
      ]
    },

    bindToBin: async (deviceId: string, binId: string): Promise<DeviceDto> => {
      const dev = this.devicesData.find(d => d.id === deviceId)
      if (!dev) throw new Error(`Device ${deviceId} not found`)
      const bin = this.binsData.find(b => b.id === binId)
      if (bin) {
        dev.binId = bin.id
        dev.binAddress = bin.address
        dev.binPositionLabel = `Бак #${bin.binNumber ?? 1}`
        dev.binFillLevelPct = bin.fillLevelPct
        bin.sensor.deviceId = dev.id
        bin.sensor.barcode = dev.barcode
        bin.sensor.isOnline = dev.isOnline
        bin.sensor.batteryPct = dev.batteryPct
        bin.sensor.signalBars = dev.signalBars
      } else {
        const fallback = (await this.devices.getUnboundBins()).find(o => o.binId === binId)
        dev.binId = binId
        dev.binAddress = fallback?.address ?? 'ул. Панфилова, 98'
        dev.binPositionLabel = fallback?.positionLabel ?? 'Бак #1'
        dev.binFillLevelPct = 0
      }
      return {
        ...dev,
        tags: [...dev.tags],
        capabilities: dev.capabilities.map(c => ({ ...c }))
      }
    },

    unbindFromBin: async (deviceId: string): Promise<DeviceDto> => {
      const dev = this.devicesData.find(d => d.id === deviceId)
      if (!dev) throw new Error(`Device ${deviceId} not found`)
      dev.binId = null
      dev.binAddress = null
      dev.binPositionLabel = null
      dev.binFillLevelPct = null
      return {
        ...dev,
        tags: [...dev.tags],
        capabilities: dev.capabilities.map(c => ({ ...c }))
      }
    },

    requestReading: async (deviceId: string): Promise<DeviceDto> => {
      const dev = this.devicesData.find(d => d.id === deviceId)
      if (!dev) throw new Error(`Device ${deviceId} not found`)
      const now = new Date().toISOString()
      dev.isOnline = true
      dev.signalBars = Math.max(3, dev.signalBars)
      dev.lastRssiDbm = Math.max(-72, dev.lastRssiDbm)
      dev.lastSeenAt = now
      if (dev.binId) {
        const bin = this.binsData.find(b => b.id === dev.binId)
        if (bin) {
          bin.sensor.isOnline = true
          bin.sensor.signalBars = dev.signalBars
          bin.sensor.lastSeenAt = now
          bin.lastTelemetry.isFault = false
        }
      }
      return {
        ...dev,
        tags: [...dev.tags],
        capabilities: dev.capabilities.map(c => ({ ...c }))
      }
    },

    reportMaintenance: async (_deviceId: string): Promise<void> => {
      // No-op in mock; real backend creates a maintenance work order
    }
  }

  drivers = {
    getCrews: async (): Promise<DriverCrewDto[]> => {
      return this.crewsData.map(c => ({
        ...c,
        stops: c.stops.map(s => ({ ...s }))
      }))
    },

    addCrewDetour: async (crewId: string, binId: string): Promise<DriverCrewDto> => {
      const crew = this.crewsData.find(c => c.id === crewId)
      if (!crew) throw new Error(`Crew ${crewId} not found`)
      const bin = this.binsData.find(b => b.id === binId)
      if (!bin) throw new Error(`Bin ${binId} not found`)

      if (!crew.stops.some(s => s.binId === bin.id)) {
        crew.stops.push({
          binId: bin.id,
          address: bin.address,
          district: bin.district,
          siteType: bin.type,
          volumeM3: bin.volumeM3,
          lat: bin.lat,
          lon: bin.lon,
          fillLevelPct: bin.fillLevelPct,
          status: 'Pending',
          isManualDetour: true,
          distanceHint: '2,4 км · 8 мин',
          accessHint: bin.siteHint ?? 'Внеплановый заезд по заявке диспетчера',
          issueReason: null
        })
        if (crew.status === 'Free') {
          crew.status = 'OnRoute'
        }
        crew.distanceKm = Number((crew.distanceKm + 2.4).toFixed(1))
        crew.etaMinutes = (crew.etaMinutes ?? 15) + 12
      }
      this.manualDetourBinIds.add(bin.id)
      return { ...crew, stops: crew.stops.map(s => ({ ...s })) }
    },

    removeCrewDetour: async (crewId: string, binId: string): Promise<DriverCrewDto> => {
      const crew = this.crewsData.find(c => c.id === crewId)
      if (!crew) throw new Error(`Crew ${crewId} not found`)
      const before = crew.stops.length
      crew.stops = crew.stops.filter(s => s.binId !== binId)
      if (crew.stops.length < before) {
        crew.distanceKm = Math.max(0, Number((crew.distanceKm - 2.1).toFixed(1)))
        if (crew.stops.length === 0) {
          crew.status = 'Free'
          crew.etaMinutes = null
        } else if (crew.etaMinutes !== null) {
          crew.etaMinutes = Math.max(10, crew.etaMinutes - 10)
        }
      }
      this.manualDetourBinIds.delete(binId)
      return { ...crew, stops: crew.stops.map(s => ({ ...s })) }
    },

    reportStopIssue: async (req: ReportStopIssueRequest): Promise<void> => {
      const bin = this.binsData.find(b => b.id === req.binId)
      const now = new Date().toISOString()
      for (const crew of this.crewsData) {
        for (const stop of crew.stops) {
          if (stop.binId === req.binId) {
            stop.status = 'Issue'
            stop.issueReason = req.reason
          }
        }
      }
      if (bin) {
        this.alertsData.unshift({
          id: `alt-issue-${Date.now()}`,
          binId: bin.id,
          binName: bin.name,
          address: bin.address,
          type: 'CleaningTimeout',
          severity: 'Warning',
          title: req.reason,
          message: `Водитель сообщил о проблеме на площадке «${bin.address}»: ${req.reason}`,
          ts: now,
          isResolved: false,
          resolvedAt: null
        })
      }
    }
  }

  metrics = {
    getOverview: async (params?: {
      period?: MetricsPeriod
      district?: string
    }): Promise<MetricsOverviewDto> => {
      const period: MetricsPeriod = params?.period ?? 'week'
      const district = params?.district && params.district !== 'all' ? params.district : null

      const districtMap = new Map<string, BinDto[]>()
      for (const bin of this.binsData) {
        const list = districtMap.get(bin.district) ?? []
        list.push(bin)
        districtMap.set(bin.district, list)
      }

      const periodScale = period === 'today' ? 0.16 : period === 'month' ? 4.1 : 1
      const districts: DistrictMetricDto[] = Array.from(districtMap.entries())
        .map(([distName, bins]) => {
          const avg = Math.round(bins.reduce((s, b) => s + b.fillLevelPct, 0) / bins.length)
          const overdue = bins.filter(b => b.fillLevelPct >= 92).length
          const basePickups = bins.length * 11
          return {
            district: distName,
            avgFillPct: avg,
            pickupsCount: Math.max(2, Math.round(basePickups * periodScale)),
            overdueCount: overdue,
            totalBins: bins.length
          }
        })
        .sort((a, b) => b.avgFillPct - a.avgFillPct)

      const scopedBins = district
        ? this.binsData.filter(b => b.district === district)
        : this.binsData
      const avgFillPct = scopedBins.length
        ? Math.round(scopedBins.reduce((s, b) => s + b.fillLevelPct, 0) / scopedBins.length)
        : 0

      const baseSeries: Record<MetricsPeriod, Array<{ label: string; fill: number; pickups: number }>> = {
        today: [
          { label: '06:00', fill: 58, pickups: 4 },
          { label: '09:00', fill: 71, pickups: 9 },
          { label: '12:00', fill: 66, pickups: 7 },
          { label: '15:00', fill: 69, pickups: 6 },
          { label: '18:00', fill: 64, pickups: 5 },
          { label: '21:00', fill: 55, pickups: 3 }
        ],
        week: [
          { label: 'Пн', fill: 62, pickups: 29 },
          { label: 'Вт', fill: 68, pickups: 32 },
          { label: 'Ср', fill: 73, pickups: 36 },
          { label: 'Чт', fill: 65, pickups: 31 },
          { label: 'Пт', fill: 76, pickups: 38 },
          { label: 'Сб', fill: 69, pickups: 28 },
          { label: 'Вс', fill: 58, pickups: 24 }
        ],
        month: [
          { label: 'Нед 1', fill: 66, pickups: 214 },
          { label: 'Нед 2', fill: 71, pickups: 232 },
          { label: 'Нед 3', fill: 74, pickups: 248 },
          { label: 'Нед 4', fill: 65, pickups: 218 }
        ]
      }

      const distRatio = district && this.binsData.length > 0
        ? Math.max(0.2, scopedBins.length / this.binsData.length)
        : 1
      const fillRatio = avgFillPct > 0 ? avgFillPct / 67 : 1

      const series = baseSeries[period].map(pt => ({
        label: pt.label,
        avgFillPct: Math.min(98, Math.max(18, Math.round(pt.fill * fillRatio))),
        pickupsCount: Math.max(1, Math.round(pt.pickups * distRatio))
      }))

      const totalPickups = series.reduce((s, p) => s + p.pickupsCount, 0) + this.pickupsData.length
      const compliancePct = period === 'today' ? 97 : period === 'week' ? 95 : 94
      const delayedPickupsCount = Math.max(1, totalPickups - Math.round((totalPickups * compliancePct) / 100))

      const forecastRiskCount = scopedBins.filter(b => {
        const fc = this.forecastMap.get(b.id)
        return (fc?.tomorrow ?? b.fillLevelPct) >= 85
      }).length

      return {
        period,
        district,
        avgFillPct,
        avgFillDeltaPct: period === 'today' ? -3 : period === 'week' ? -4 : 2,
        pickupsCount: totalPickups,
        onTimePct: compliancePct,
        avgReactionMinutes: period === 'today' ? 38 : period === 'week' ? 42 : 46,
        reactionDeltaMinutes: period === 'today' ? -6 : period === 'week' ? -5 : -3,
        forecastRiskCount,
        compliancePct,
        delayedPickupsCount,
        avgOverflowHours: 1.8,
        ambientTempC: 4.5,
        sanpinIntervalDays: 3,
        series,
        districts
      }
    }
  }

  private demoBinsData: DemoBinDetailsResponse[] = []

  demo = {
    createIituBin: async (req?: CreateIituDemoRequest | null): Promise<DemoBinResponse> => {
      const deviceKey = req?.deviceKey?.trim() || 'iitu-esp32-01'
      const existing = this.demoBinsData.find(b => b.device?.deviceKey === deviceKey)
      if (existing) {
        const { history: _history, ...summary } = existing
        return structuredClone(summary)
      }

      const now = new Date().toISOString()
      const binId = `demo-bin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      const devId = `demo-dev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      const initialTelemetry: DemoTelemetrySnapshotResponse = {
        fillPercent: 42,
        distanceCm: 34.8,
        fillState: 'ok',
        smokeRaw: 388,
        smokeBaseline: 380,
        smokeState: 'ok',
        warmupLeftSeconds: 0,
        uptimeSeconds: 1840,
        recordedAt: now
      }
      const created: DemoBinDetailsResponse = {
        id: binId,
        name: req?.name?.trim() || 'IITU Main Entrance Bin',
        address: req?.address?.trim() || 'ул. Манаса, 34/1 (МУИТ)',
        latitude: req?.latitude ?? 43.235146,
        longitude: req?.longitude ?? 76.909746,
        device: {
          id: devId,
          deviceKey,
          name: req?.deviceName?.trim() || 'IITU ESP32 Sensor',
          mqttTopic: `openkoqis/devices/${deviceKey}/telemetry`,
          lastSeenAt: now,
          createdAt: now
        },
        latestTelemetry: initialTelemetry,
        history: [initialTelemetry],
        createdAt: now
      }
      this.demoBinsData.unshift(created)
      const { history: _history, ...summary } = created
      return structuredClone(summary)
    },

    getBins: async (): Promise<DemoBinResponse[]> => {
      return this.demoBinsData.map(({ history: _history, ...summary }) => structuredClone(summary))
    },

    getBinById: async (
      id: string,
      params?: { limit?: number }
    ): Promise<DemoBinDetailsResponse> => {
      const found = this.demoBinsData.find(b => b.id === id)
      if (!found) {
        throw new ApiError('Demo bin not found', { status: 404, title: 'Not Found' }, 404)
      }
      const limit = params?.limit && params.limit > 0 ? params.limit : found.history.length
      return structuredClone({
        ...found,
        history: found.history.slice(0, limit)
      })
    },

    deleteBin: async (id: string): Promise<void> => {
      const idx = this.demoBinsData.findIndex(b => b.id === id)
      if (idx === -1) {
        throw new ApiError('Demo bin not found', { status: 404, title: 'Not Found' }, 404)
      }
      this.demoBinsData.splice(idx, 1)
    },

    reset: async (): Promise<void> => {
      this.demoBinsData = []
    }
  }
}
