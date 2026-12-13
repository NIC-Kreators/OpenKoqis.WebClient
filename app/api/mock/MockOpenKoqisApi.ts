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
  TruckDto,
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
        accesses: ['bins:read,edit', 'alerts:read,resolve', 'routes:read,edit', 'pickups:read,create'],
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
    this.telemetryHistory = new Map(
      this.binsData.map(bin => [bin.id, [bin.lastTelemetry]])
    )

    this.alertsData = [
      {
        id: 'alt-alm-001',
        binId: 'alm-bin-102',
        binName: 'ALM-BIN-102',
        address: 'пр. Аль-Фараби, 77 (ТРЦ Esentai Mall)',
        type: 'Overflow',
        severity: 'Critical',
        title: 'Контейнер переполнен',
        message: 'Уровень заполнения превысил 95% и требует срочного вывоза.',
        ts: '2026-11-16T17:22:00Z',
        isResolved: false,
        resolvedAt: null
      },
      {
        id: 'alt-alm-002',
        binId: 'alm-bin-109',
        binName: 'ALM-BIN-109',
        address: 'ул. Тимирязева, 42 (КазНУ)',
        type: 'CleaningTimeout',
        severity: 'Warning',
        title: 'Задержка обслуживания контейнера',
        message: 'Обслуживание контейнера длится более 1 часа.',
        ts: '2026-11-16T17:10:00Z',
        isResolved: false,
        resolvedAt: null
      },
      {
        id: 'alt-alm-003',
        binId: 'alm-bin-110',
        binName: 'ALM-BIN-110',
        address: 'ул. Толе би / ул. Ауэзова',
        type: 'UnmarkedEmptying',
        severity: 'Info',
        title: 'Зафиксирован внеплановый вывоз',
        message: 'Уровень заполнения снизился — вывоз отмечен автоматически.',
        ts: '2026-11-16T15:15:00Z',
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
      batteryV: number
      modemType: string
      rssi: number
      tomorrow: number
      upper90: number
    }> = [
      {
        id: 'alm-bin-101',
        name: 'ALM-BIN-101',
        address: 'пр. Достык, 89 (гостиница Казахстан)',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2425,
        lon: 76.9582,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-15T08:30:00Z',
        fillLevelPct: 88.5,
        tempC: 4.5,
        batteryV: 3.84,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -68,
        tomorrow: 96.0,
        upper90: 104.2
      },
      {
        id: 'alm-bin-102',
        name: 'ALM-BIN-102',
        address: 'пр. Аль-Фараби, 77 (ТРЦ Esentai Mall)',
        district: 'Бостандыкский район',
        type: 'Commercial',
        lat: 43.2185,
        lon: 76.9288,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-15T19:00:00Z',
        fillLevelPct: 96.2,
        tempC: 4.8,
        batteryV: 3.79,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -62,
        tomorrow: 100.0,
        upper90: 100.0
      },
      {
        id: 'alm-bin-103',
        name: 'ALM-BIN-103',
        address: 'ул. Панфилова / ул. Толе би (Пешеходная зона)',
        district: 'Алмалинский район',
        type: 'Public',
        lat: 43.2558,
        lon: 76.9452,
        volumeM3: 0.24,
        status: 'Working',
        lastCleanedAt: '2026-11-16T06:00:00Z',
        fillLevelPct: 45.0,
        tempC: 5.1,
        batteryV: 3.91,
        modemType: 'Wi-Fi',
        rssi: -52,
        tomorrow: 62.0,
        upper90: 73.9
      },
      {
        id: 'alm-bin-104',
        name: 'ALM-BIN-104',
        address: 'ул. Розыбакиева, 247 (ТРЦ Mega Center)',
        district: 'Бостандыкский район',
        type: 'Commercial',
        lat: 43.2032,
        lon: 76.8924,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-15T14:10:00Z',
        fillLevelPct: 74.5,
        tempC: 4.2,
        batteryV: 3.82,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -65,
        tomorrow: 88.0,
        upper90: 99.9
      },
      {
        id: 'alm-bin-105',
        name: 'ALM-BIN-105',
        address: 'пр. Абая / ул. Байтурсынова (Дворец Спорта)',
        district: 'Алмалинский район',
        type: 'Public',
        lat: 43.2398,
        lon: 76.9238,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-16T07:15:00Z',
        fillLevelPct: 32.0,
        tempC: 4.9,
        batteryV: 3.88,
        modemType: 'Wi-Fi',
        rssi: -58,
        tomorrow: 48.0,
        upper90: 59.9
      },
      {
        id: 'alm-bin-106',
        name: 'ALM-BIN-106',
        address: 'мкр. Самал-2, дом 15',
        district: 'Медеуский район',
        type: 'Residential',
        lat: 43.2285,
        lon: 76.9542,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-15T09:00:00Z',
        fillLevelPct: 91.2,
        tempC: 4.6,
        batteryV: 3.75,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -72,
        tomorrow: 98.5,
        upper90: 100.0
      },
      {
        id: 'alm-bin-107',
        name: 'ALM-BIN-107',
        address: 'ул. Гоголя, 58 (Парк 28 панфиловцев)',
        district: 'Медеуский район',
        type: 'Public',
        lat: 43.2592,
        lon: 76.9535,
        volumeM3: 0.24,
        status: 'Working',
        lastCleanedAt: '2026-11-15T11:20:00Z',
        fillLevelPct: 68.0,
        tempC: 5.0,
        batteryV: 3.86,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -67,
        tomorrow: 82.0,
        upper90: 93.9
      },
      {
        id: 'alm-bin-108',
        name: 'ALM-BIN-108',
        address: 'пр. Алтынсарина / ул. Жандосова',
        district: 'Ауэзовский район',
        type: 'Residential',
        lat: 43.2198,
        lon: 76.8585,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-16T12:00:00Z',
        fillLevelPct: 18.2,
        tempC: 4.3,
        batteryV: 3.89,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -64,
        tomorrow: 35.0,
        upper90: 46.9
      },
      {
        id: 'alm-bin-109',
        name: 'ALM-BIN-109',
        address: 'ул. Тимирязева, 42 (КазНУ им. аль-Фараби)',
        district: 'Бостандыкский район',
        type: 'Residential',
        lat: 43.2241,
        lon: 76.9142,
        volumeM3: 1.1,
        status: 'Cleaning',
        cleaningStartedAt: '2026-11-16T16:05:00Z',
        lastCleanedAt: '2026-11-16T16:00:00Z',
        fillLevelPct: 5.0,
        tempC: 4.7,
        batteryV: 3.81,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -70,
        tomorrow: 25.0,
        upper90: 36.9
      },
      {
        id: 'alm-bin-110',
        name: 'ALM-BIN-110',
        address: 'ул. Толе би / ул. Ауэзова',
        district: 'Алмалинский район',
        type: 'Residential',
        lat: 43.2520,
        lon: 76.9035,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-16T15:10:00Z',
        fillLevelPct: 14.5,
        tempC: 5.2,
        batteryV: 3.78,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -71,
        tomorrow: 30.0,
        upper90: 41.9
      },
      {
        id: 'alm-bin-111',
        name: 'ALM-BIN-111',
        address: 'мкр. Орбита-3, дом 22',
        district: 'Бостандыкский район',
        type: 'Residential',
        lat: 43.1975,
        lon: 76.8785,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-15T10:00:00Z',
        fillLevelPct: 82.0,
        tempC: 4.1,
        batteryV: 3.83,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -66,
        tomorrow: 94.0,
        upper90: 100.0
      },
      {
        id: 'alm-bin-112',
        name: 'ALM-BIN-112',
        address: 'пр. Сейфуллина / пр. Райымбека (Саяхат)',
        district: 'Жетысуский район',
        type: 'Commercial',
        lat: 43.2685,
        lon: 76.9421,
        volumeM3: 1.1,
        status: 'Working',
        lastCleanedAt: '2026-11-16T08:00:00Z',
        fillLevelPct: 54.0,
        tempC: 5.4,
        batteryV: 3.87,
        modemType: 'SIM7080G (NB-IoT)',
        rssi: -63,
        tomorrow: 70.0,
        upper90: 81.9
      }
    ]

    return seeds.map((s, idx) => {
      this.forecastMap.set(s.id, { tomorrow: s.tomorrow, upper90: s.upper90 })
      const telemetry: BinTelemetryDto = {
        binId: s.id,
        ts: now,
        fillLevelPct: s.fillLevelPct,
        tempC: s.tempC,
        isSmokeDetected: false,
        isOverloaded: s.fillLevelPct >= 95,
        isFault: false,
        batteryV: s.batteryV
      }
      return {
        id: s.id,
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
        isSmokeDetected: false,
        isOverloaded: s.fillLevelPct >= 95,
        sensor: {
          deviceId: `018f4c22-7b11-70${String(idx + 1).padStart(2, '0')}-esp32`,
          firmware: 'v2.4.1-esp32',
          batteryV: s.batteryV,
          modemType: s.modemType,
          lastRssiDbm: s.rssi
        },
        lastTelemetry: telemetry
      }
    })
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
}
