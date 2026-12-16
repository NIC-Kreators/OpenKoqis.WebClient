import { ref, computed } from 'vue'
import type {
  AlertDto,
  BinDto,
  BinTelemetryDto,
  DashboardSummaryDto,
  ForecastOverviewDto,
  WasteRouteDto
} from '~/api/types'
import { isNetworkError } from '~/api/http/HttpOpenKoqisApi'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const containers = ref<BinDto[]>([])
const alerts = ref<AlertDto[]>([])
const currentRoute = ref<WasteRouteDto | null>(null)
const summary = ref<DashboardSummaryDto | null>(null)
const forecastOverview = ref<ForecastOverviewDto | null>(null)
const isLoading = ref(false)
const hasLoaded = ref(false)
const lastError = ref<string | null>(null)

export function useWasteStore() {
  const api = useApi()
  const tr = (key: string, params?: Record<string, unknown>): string => {
    try {
      const i18n = useNuxtApp().$i18n as {
        t?: (k: string, p?: Record<string, unknown>) => string
      } | undefined
      return i18n?.t ? i18n.t(key, params) : key
    } catch {
      return key
    }
  }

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

  const loadDashboardData = async (options?: { silentErrorToast?: boolean; silent?: boolean }) => {
    if (!options?.silent) {
      isLoading.value = true
    }
    lastError.value = null
    try {
      const [binsRes, alertsRes, routeRes, summaryRes, forecastRes] = await Promise.allSettled([
        api.bins.getAll(),
        api.alerts.getAll({ isResolved: false }),
        api.routes.getCurrentRoute(),
        api.system.getDashboardSummary(),
        api.forecasts.getOverview()
      ])

      if (binsRes.status === 'fulfilled') {
        containers.value = binsRes.value
      } else {
        throw binsRes.reason
      }

      alerts.value = alertsRes.status === 'fulfilled' ? alertsRes.value : []
      currentRoute.value = routeRes.status === 'fulfilled' ? routeRes.value : null
      summary.value = summaryRes.status === 'fulfilled' ? summaryRes.value : null
      forecastOverview.value = forecastRes.status === 'fulfilled' ? forecastRes.value : null
    } catch (err: unknown) {
      lastError.value = err instanceof Error ? err.message : tr('waste.loadFailed')
      if (!options?.silentErrorToast && !options?.silent && isNetworkError(err)) {
        useToast().showNetworkError(err, {
          actionLabel: tr('waste.refreshData'),
          onRetry: () => loadDashboardData()
        })
      }
    } finally {
      if (!options?.silent) {
        isLoading.value = false
      }
      hasLoaded.value = true
    }
  }

  const refreshOperationalState = async () => {
    const [binsRes, alertsRes, routeRes, summaryRes] = await Promise.allSettled([
      api.bins.getAll(),
      api.alerts.getAll({ isResolved: false }),
      api.routes.getCurrentRoute(),
      api.system.getDashboardSummary()
    ])
    if (binsRes.status === 'fulfilled') {
      containers.value = binsRes.value
    }
    if (alertsRes.status === 'fulfilled') {
      alerts.value = alertsRes.value
    }
    if (routeRes.status === 'fulfilled') {
      currentRoute.value = routeRes.value
    }
    if (summaryRes.status === 'fulfilled') {
      summary.value = summaryRes.value
    }
  }

  const toggleContainerStatus = async (binId: string) => {
    const target = containers.value.find(c => c.id === binId)
    if (!target) return
    const nextStatus = target.status === 'Cleaning' ? 'Working' : 'Cleaning'
    try {
      await api.bins.updateStatus(binId, nextStatus)
      await refreshOperationalState()
    } catch (err: unknown) {
      if (isNetworkError(err)) {
        useToast().showNetworkError(err, {
          actionLabel: tr('waste.updateStatusAction', { address: target.address }),
          onRetry: () => toggleContainerStatus(binId)
        })
        return
      }
      throw err
    }
  }

  const confirmPickup = async (binId: string, notes?: string) => {
    const target = containers.value.find(c => c.id === binId)
    const label = target
      ? tr('waste.confirmPickupAction', { address: target.address })
      : tr('waste.confirmPickupGeneric')
    try {
      await api.pickups.confirmPickup({ binId, notes })
      await refreshOperationalState()
    } catch (err: unknown) {
      if (isNetworkError(err)) {
        useToast().showNetworkError(err, {
          actionLabel: label,
          onRetry: () => confirmPickup(binId, notes)
        })
        return
      }
      throw err
    }
  }

  const resolveAlert = async (alertId: string) => {
    const target = alerts.value.find(a => a.id === alertId)
    const label = target
      ? tr('waste.resolveAlertAction', { address: target.address })
      : tr('waste.resolveAlertGeneric')
    try {
      await api.alerts.resolve(alertId)
      alerts.value = alerts.value.filter(a => a.id !== alertId)
      summary.value = await api.system.getDashboardSummary()
    } catch (err: unknown) {
      if (isNetworkError(err)) {
        useToast().showNetworkError(err, {
          actionLabel: label,
          onRetry: () => resolveAlert(alertId)
        })
        return
      }
      throw err
    }
  }

  const isManualDetour = (binId: string): boolean => {
    return manualDetourBinIds.value.includes(binId)
  }

  const toggleManualDetour = async (binId: string) => {
    const target = containers.value.find(c => c.id === binId)
    const label = target
      ? tr('waste.updateRouteAction', { address: target.address })
      : tr('waste.updateRouteGeneric')
    try {
      if (isManualDetour(binId)) {
        currentRoute.value = await api.routes.removeDetour(binId)
      } else {
        currentRoute.value = await api.routes.addDetour(binId)
      }
    } catch (err: unknown) {
      if (isNetworkError(err)) {
        useToast().showNetworkError(err, {
          actionLabel: label,
          onRetry: () => toggleManualDetour(binId)
        })
        return
      }
      throw err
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
    hasLoaded,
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
