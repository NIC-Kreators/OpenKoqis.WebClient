import { ref, computed } from 'vue'
import type {
  AlertDto,
  BinDto,
  BinTelemetryDto,
  DashboardSummaryDto,
  ForecastOverviewDto,
  WasteRouteDto
} from '~/api/types'
import { useApi } from '~/composables/useApi'

const containers = ref<BinDto[]>([])
const alerts = ref<AlertDto[]>([])
const currentRoute = ref<WasteRouteDto | null>(null)
const summary = ref<DashboardSummaryDto | null>(null)
const forecastOverview = ref<ForecastOverviewDto | null>(null)
const isLoading = ref(false)
const lastError = ref<string | null>(null)

export function useWasteStore() {
  const api = useApi()

  const totalContainers = computed(() => summary.value?.totalBins ?? containers.value.length)
  const criticalCount = computed(
    () => summary.value?.criticalCount ?? containers.value.filter(c => c.fillLevelPct >= 85).length
  )
  const warningCount = computed(
    () =>
      summary.value?.warningCount ??
      containers.value.filter(c => c.fillLevelPct >= 60 && c.fillLevelPct < 85).length
  )
  const normalCount = computed(
    () => summary.value?.normalCount ?? containers.value.filter(c => c.fillLevelPct < 60).length
  )
  const cleaningCount = computed(
    () => summary.value?.cleaningCount ?? containers.value.filter(c => c.status === 'Cleaning').length
  )
  const activeAlerts = computed(() => alerts.value.filter(a => !a.isResolved))
  const manualDetourBinIds = computed(() => currentRoute.value?.manualDetourBinIds ?? [])

  const loadDashboardData = async () => {
    isLoading.value = true
    lastError.value = null
    try {
      const [binsRes, alertsRes, routeRes, summaryRes, forecastRes] = await Promise.all([
        api.bins.getAll(),
        api.alerts.getAll({ isResolved: false }),
        api.routes.getCurrentRoute(),
        api.system.getDashboardSummary(),
        api.forecasts.getOverview()
      ])
      containers.value = binsRes
      alerts.value = alertsRes
      currentRoute.value = routeRes
      summary.value = summaryRes
      forecastOverview.value = forecastRes
    } catch (err: unknown) {
      lastError.value = err instanceof Error ? err.message : 'Не удалось загрузить данные с сервера.'
    } finally {
      isLoading.value = false
    }
  }

  const refreshOperationalState = async () => {
    const [binsRes, alertsRes, routeRes, summaryRes] = await Promise.all([
      api.bins.getAll(),
      api.alerts.getAll({ isResolved: false }),
      api.routes.getCurrentRoute(),
      api.system.getDashboardSummary()
    ])
    containers.value = binsRes
    alerts.value = alertsRes
    currentRoute.value = routeRes
    summary.value = summaryRes
  }

  const toggleContainerStatus = async (binId: string) => {
    const target = containers.value.find(c => c.id === binId)
    if (!target) return
    const nextStatus = target.status === 'Cleaning' ? 'Working' : 'Cleaning'
    await api.bins.updateStatus(binId, nextStatus)
    await refreshOperationalState()
  }

  const confirmPickup = async (binId: string, notes?: string) => {
    await api.pickups.confirmPickup({ binId, notes })
    await refreshOperationalState()
  }

  const resolveAlert = async (alertId: string) => {
    await api.alerts.resolve(alertId)
    alerts.value = alerts.value.filter(a => a.id !== alertId)
    summary.value = await api.system.getDashboardSummary()
  }

  const isManualDetour = (binId: string): boolean => {
    return manualDetourBinIds.value.includes(binId)
  }

  const toggleManualDetour = async (binId: string) => {
    if (isManualDetour(binId)) {
      currentRoute.value = await api.routes.removeDetour(binId)
    } else {
      currentRoute.value = await api.routes.addDetour(binId)
    }
  }

  const loadBinTelemetry = async (binId: string): Promise<BinTelemetryDto[]> => {
    return api.bins.getTelemetryHistory(binId)
  }

  return {
    containers,
    alerts: activeAlerts,
    currentRoute,
    summary,
    forecastOverview,
    isLoading,
    lastError,
    totalContainers,
    criticalCount,
    warningCount,
    normalCount,
    cleaningCount,
    manualDetourBinIds,
    loadDashboardData,
    toggleContainerStatus,
    confirmPickup,
    resolveAlert,
    isManualDetour,
    toggleManualDetour,
    loadBinTelemetry
  }
}
