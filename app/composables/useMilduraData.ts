import { computed, ref, shallowRef } from 'vue'
import type {
  BinDto,
  DeviceDto,
  DriverCrewDto,
  DriverCrewStatus,
  DriverRouteStopDto,
  DriverStopStatus,
  UnboundBinOptionDto
} from '~/api/types'

interface RawBinMeta {
  bin_id: string
  site_id: string
  latitude: number
  longitude: number
  estimated_depth_mm: number
  median_interval_h: number
}

interface RawReading {
  bin_id: string
  site_id: string
  gathered_at: string
  fill_level: number
  cleaned_at: string
  hours_since_cleaned: number
  latitude: number
  longitude: number
  actual_peak_24h: number
  predictions: {
    persistence: number
    linear_regression: number
    gradient_boosting: number
  }
}

interface RawFrame {
  frame_at: string
  readings: RawReading[]
}

interface RawMilduraDataset {
  dataset_label: 'real'
  source: string
  licence: string
  timezone: 'Australia/Melbourne'
  default_threshold_pct: number
  bins: RawBinMeta[]
  frames: RawFrame[]
}

export type OperatorBinStatusKey = 'collect' | 'ok' | 'noReading'
export type OperatorBinStatus = string

export interface MilduraBinState {
  binId: string
  siteId: string
  siteLabel: string
  binNumber: number
  lat: number
  lon: number
  estimatedDepthMm: number
  medianIntervalH: number
  hasReading: boolean
  currentFillPct: number | null
  forecast24hPct: number | null
  hoursSinceCleaned: number | null
  lastEmptiedLabel: string
  cleanedAt: string | null
  gatheredAt: string | null
  collectToday: boolean
  statusKey: OperatorBinStatusKey
  statusLabel: OperatorBinStatus
}

export interface MilduraOperatorSummary {
  totalBins: number
  collectTodayCount: number
  averageFillPct: number | null
  highestForecast24hPct: number | null
  reportingCount: number
}

export interface MilduraSiteGroup {
  siteId: string
  siteLabel: string
  bins: MilduraBinState[]
  avgFillPct: number | null
  maxForecast24hPct: number | null
  collectTodayCount: number
  collectToday: boolean
}

export interface BinHistoryPoint {
  frameIdx: number
  frameAt: string
  fillLevelPct: number | null
  hoursSinceCleaned: number | null
}

export interface BinRecentRow {
  label: string
  time: string
  fillPct: number
  lastEmptied: string
  isForecast?: boolean
  statusKey?: OperatorBinStatusKey
  statusLabel?: string
}

export interface BinHistoryForecast {
  binId: string
  siteLabel: string
  history: BinHistoryPoint[]
  nowFrameAt: string
  currentFillPct: number | null
  forecast24hPct: number | null
  forecastAt: string
  targetPct: number
  collectToday: boolean
  recentRows: BinRecentRow[]
}

export interface FleetHistoryPoint {
  frameIdx: number
  frameAt: string
  label: string
  avgFillPct: number
  collectTodayCount: number
}

const COLLECT_FORECAST_THRESHOLD_PCT = 50
const HYGIENE_MAX_HOURS = 72
const TARGET_FILL_PCT = 60
const DEFAULT_FRAME_INDEX = 44 // 17 Feb 2023, 11:00 AEDT — daytime, 7/7 reporting, full 7-day history

const fullFormatterCache = new Map<string, Intl.DateTimeFormat>()
const shortFormatterCache = new Map<string, Intl.DateTimeFormat>()

function getFullFormatter(locale: string): Intl.DateTimeFormat {
  const key = locale || 'en-AU'
  let fmt = fullFormatterCache.get(key)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(key, {
      timeZone: 'Australia/Melbourne',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZoneName: 'short'
    })
    fullFormatterCache.set(key, fmt)
  }
  return fmt
}

function getShortFormatter(locale: string): Intl.DateTimeFormat {
  const key = locale || 'en-AU'
  let fmt = shortFormatterCache.get(key)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(key, {
      timeZone: 'Australia/Melbourne',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
    shortFormatterCache.set(key, fmt)
  }
  return fmt
}

export function formatMilduraDateTime(iso: string, locale = 'en-AU'): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return getFullFormatter(locale).format(d)
}

export function formatMilduraShort(iso: string, locale = 'en-AU'): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return getShortFormatter(locale).format(d)
}

export function formatLastEmptied(
  hours: number | null,
  tr?: (key: string, params?: Record<string, unknown>) => string
): string {
  if (hours === null || !Number.isFinite(hours) || hours < 0) return '—'
  if (hours < 1) return tr ? tr('forecastUi.timeAgo.lessThanHour') : '<1h ago'
  if (hours < 24) {
    const h = Math.round(hours)
    return tr ? tr('forecastUi.timeAgo.hours', { h }) : `${h}h ago`
  }
  let days = Math.floor(hours / 24)
  let rem = Math.round(hours % 24)
  if (rem === 24) {
    days += 1
    rem = 0
  }
  if (rem === 0) {
    return tr ? tr('forecastUi.timeAgo.days', { d: days }) : `${days}d ago`
  }
  return tr ? tr('forecastUi.timeAgo.daysHours', { d: days, h: rem }) : `${days}d ${rem}h ago`
}

export function formatSiteLabel(siteId: string): string {
  const mapped: Record<string, string> = {
    site_01_02: 'Site 01–02',
    site_03_04: 'Site 03–04',
    site_06: 'Site 06',
    site_07: 'Site 07',
    site_08: 'Site 08'
  }
  if (mapped[siteId]) return mapped[siteId]
  return siteId.replace(/_/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase())
}

function parseBinNumber(binId: string): number {
  const match = binId.match(/(\d+)$/)
  return match?.[1] ? parseInt(match[1], 10) : 1
}

export function isMilduraMockMode(): boolean {
  try {
    return Boolean(useRuntimeConfig().public.useMockApi)
  } catch {
    return false
  }
}

// Module-level shared state so Home, Metrics, Containers, Devices, Drivers, and the topbar control stay synced
const rawDataset = shallowRef<RawMilduraDataset | null>(null)
const isLoading = ref(false)
const loadError = ref<string | null>(null)
const frameIndex = ref(DEFAULT_FRAME_INDEX)
const hygieneRuleEnabled = ref(false)
const isPlaying = ref(false)

// Interactive mock state for Devices, Drivers, and Driver Mode
const MILDURA_BATTERY_BY_BIN: Record<string, number> = {
  'mil-bin01': 88,
  'mil-bin02': 76,
  'mil-bin03': 84,
  'mil-bin04': 62,
  'mil-bin06': 79,
  'mil-bin07': 22,
  'mil-bin08': 91
}
const unboundDeviceIds = ref<Set<string>>(new Set())
const pingedDeviceTimestamps = ref<Record<string, string>>({})
const manualDetoursByCrew = ref<Record<string, string[]>>({
  'crew-mil-1': [],
  'crew-mil-2': []
})
const stopStatusByFrameBin = ref<Record<string, DriverStopStatus>>({})
const stopIssueReasonByFrameBin = ref<Record<string, string>>({})

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function routeDistanceKm(stops: DriverRouteStopDto[]): number {
  if (stops.length <= 1) return 0
  let sum = 0
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1]!
    const curr = stops[i]!
    sum += haversineKm(prev.lat, prev.lon, curr.lat, curr.lon)
  }
  return Math.round(sum * 10) / 10
}

let playTimer: ReturnType<typeof setInterval> | null = null
let pendingLoad: Promise<void> | null = null

function stopPlayback() {
  isPlaying.value = false
  if (playTimer) {
    clearInterval(playTimer)
    playTimer = null
  }
}

function startPlayback() {
  if (!import.meta.client) return
  const count = rawDataset.value?.frames.length ?? 0
  if (count === 0) return

  if (frameIndex.value >= count - 1) {
    frameIndex.value = 0
  }

  stopPlayback()
  isPlaying.value = true
  playTimer = setInterval(() => {
    const total = rawDataset.value?.frames.length ?? 0
    if (total === 0 || frameIndex.value >= total - 1) {
      stopPlayback()
      return
    }
    frameIndex.value += 1
  }, 750)
}

function togglePlayback() {
  if (isPlaying.value) {
    stopPlayback()
  } else {
    startPlayback()
  }
}

function setFrameIndex(next: number) {
  const total = rawDataset.value?.frames.length ?? 0
  if (total === 0) {
    frameIndex.value = 0
    return
  }
  frameIndex.value = Math.max(0, Math.min(total - 1, Math.round(next)))
}

function stepFrame(delta: number) {
  stopPlayback()
  setFrameIndex(frameIndex.value + delta)
}

function isValidDataset(val: unknown): val is RawMilduraDataset {
  if (!val || typeof val !== 'object') return false
  const candidate = val as Partial<RawMilduraDataset>
  return (
    Array.isArray(candidate.bins) &&
    candidate.bins.length > 0 &&
    Array.isArray(candidate.frames) &&
    candidate.frames.length > 0
  )
}

function isCollectToday(forecast24hPct: number, hoursSinceCleaned: number, useHygiene: boolean): boolean {
  return forecast24hPct >= COLLECT_FORECAST_THRESHOLD_PCT || (useHygiene && hoursSinceCleaned >= HYGIENE_MAX_HOURS)
}

export function useMilduraData() {
  const getI18n = () => {
    try {
      return useNuxtApp().$i18n as {
        t?: (k: string, p?: Record<string, unknown>) => string
        locale?: { value?: string }
        localeProperties?: { value?: { language?: string } }
      } | undefined
    } catch {
      return undefined
    }
  }

  const tr = (key: string, params?: Record<string, unknown>): string => {
    const i18n = getI18n()
    // Read locale ref so computed properties re-run cleanly on language switch
    void i18n?.locale?.value
    return i18n?.t ? i18n.t(key, params) : key
  }

  const activeLocaleTag = (): string => {
    const i18n = getI18n()
    void i18n?.locale?.value
    return i18n?.localeProperties?.value?.language || 'en-AU'
  }

  const loadMilduraData = async (force = false): Promise<void> => {
    if (!import.meta.client) return
    if (!force && rawDataset.value) return
    if (pendingLoad && !force) return pendingLoad

    isLoading.value = true
    loadError.value = null

    pendingLoad = (async () => {
      try {
        const res = await fetch('/mock/mildura_replay.json', { cache: 'force-cache' })
        if (!res.ok) {
          throw new Error(`Unable to load Mildura sensor data (HTTP ${res.status})`)
        }
        const json: unknown = await res.json()
        if (!isValidDataset(json)) {
          throw new Error('Invalid Mildura sensor dataset format')
        }
        rawDataset.value = json
        const maxIdx = Math.max(0, json.frames.length - 1)
        if (frameIndex.value > maxIdx) {
          frameIndex.value = maxIdx
        }
      } catch (err: unknown) {
        loadError.value = err instanceof Error ? err.message : 'Unable to load Mildura sensor data'
      } finally {
        isLoading.value = false
        pendingLoad = null
      }
    })()

    return pendingLoad
  }

  const hasLoaded = computed(() => Boolean(rawDataset.value))
  const frameCount = computed(() => rawDataset.value?.frames.length ?? 0)
  const targetPct = computed(() => rawDataset.value?.default_threshold_pct ?? TARGET_FILL_PCT)

  const currentFrame = computed<RawFrame | null>(() => {
    const frames = rawDataset.value?.frames
    if (!frames || frames.length === 0) return null
    const idx = Math.max(0, Math.min(frames.length - 1, frameIndex.value))
    return frames[idx] ?? null
  })

  const currentFrameAt = computed(() => currentFrame.value?.frame_at ?? null)

  const bins = computed<MilduraBinState[]>(() => {
    const data = rawDataset.value
    const frame = currentFrame.value
    if (!data || !frame) return []

    const readingByBin = new Map<string, RawReading>()
    for (const r of frame.readings) {
      readingByBin.set(r.bin_id, r)
    }
    const useHygiene = hygieneRuleEnabled.value

    return data.bins.map(meta => {
      const reading = readingByBin.get(meta.bin_id) ?? null
      const siteLabel = formatSiteLabel(meta.site_id)
      const binNumber = parseBinNumber(meta.bin_id)

      if (!reading) {
        return {
          binId: meta.bin_id,
          siteId: meta.site_id,
          siteLabel,
          binNumber,
          lat: meta.latitude,
          lon: meta.longitude,
          estimatedDepthMm: meta.estimated_depth_mm,
          medianIntervalH: meta.median_interval_h,
          hasReading: false,
          currentFillPct: null,
          forecast24hPct: null,
          hoursSinceCleaned: null,
          lastEmptiedLabel: '—',
          cleanedAt: null,
          gatheredAt: null,
          collectToday: false,
          statusKey: 'noReading' as OperatorBinStatusKey,
          statusLabel: tr('forecastUi.status.noReading')
        }
      }

      const forecast24hPct = Math.round(reading.predictions.gradient_boosting)
      const shouldCollect = isCollectToday(forecast24hPct, reading.hours_since_cleaned, useHygiene)
      const statusKey: OperatorBinStatusKey = shouldCollect ? 'collect' : 'ok'

      return {
        binId: meta.bin_id,
        siteId: meta.site_id,
        siteLabel,
        binNumber,
        lat: meta.latitude,
        lon: meta.longitude,
        estimatedDepthMm: meta.estimated_depth_mm,
        medianIntervalH: meta.median_interval_h,
        hasReading: true,
        currentFillPct: reading.fill_level,
        forecast24hPct,
        hoursSinceCleaned: reading.hours_since_cleaned,
        lastEmptiedLabel: formatLastEmptied(reading.hours_since_cleaned, tr),
        cleanedAt: reading.cleaned_at,
        gatheredAt: reading.gathered_at,
        collectToday: shouldCollect,
        statusKey,
        statusLabel: shouldCollect ? tr('forecastUi.status.collect') : tr('forecastUi.status.ok')
      }
    })
  })

  const siteGroups = computed<MilduraSiteGroup[]>(() => {
    const grouped = new Map<string, MilduraBinState[]>()
    for (const bin of bins.value) {
      const list = grouped.get(bin.siteId) ?? []
      list.push(bin)
      grouped.set(bin.siteId, list)
    }

    return Array.from(grouped.entries()).map(([siteId, list]) => {
      const sorted = [...list].sort((a, b) => a.binNumber - b.binNumber)
      const reporting = sorted.filter(b => b.hasReading && b.currentFillPct !== null)
      const avgFillPct =
        reporting.length > 0
          ? Math.round(reporting.reduce((s, b) => s + (b.currentFillPct ?? 0), 0) / reporting.length)
          : null
      const forecasts = reporting
        .map(b => b.forecast24hPct)
        .filter((v): v is number => v !== null)
      const maxForecast24hPct = forecasts.length > 0 ? Math.max(...forecasts) : null
      const collectTodayCount = sorted.filter(b => b.collectToday).length

      return {
        siteId,
        siteLabel: sorted[0]?.siteLabel ?? formatSiteLabel(siteId),
        bins: sorted,
        avgFillPct,
        maxForecast24hPct,
        collectTodayCount,
        collectToday: collectTodayCount > 0
      }
    })
  })

  const summary = computed<MilduraOperatorSummary>(() => {
    const list = bins.value
    const reporting = list.filter(b => b.hasReading && b.currentFillPct !== null)
    const collectTodayCount = list.filter(b => b.collectToday).length
    const averageFillPct =
      reporting.length > 0
        ? Math.round(reporting.reduce((s, b) => s + (b.currentFillPct ?? 0), 0) / reporting.length)
        : null
    const forecasts = reporting
      .map(b => b.forecast24hPct)
      .filter((v): v is number => v !== null)
    const highestForecast24hPct = forecasts.length > 0 ? Math.max(...forecasts) : null

    return {
      totalBins: list.length,
      collectTodayCount,
      averageFillPct,
      highestForecast24hPct,
      reportingCount: reporting.length
    }
  })

  const mapContainers = computed<BinDto[]>(() => {
    const nowIso = currentFrameAt.value ?? new Date().toISOString()
    return bins.value.map(b => ({
      id: b.binId,
      name: b.binId,
      siteId: b.siteId,
      binNumber: b.binNumber,
      address: b.siteLabel,
      district: 'Mildura RRC',
      type: 'Public',
      lat: b.lat,
      lon: b.lon,
      volumeM3: 1.1,
      status: 'Working',
      cleaningStartedAt: null,
      lastCleanedAt: b.cleanedAt,
      fillLevelPct: b.currentFillPct ?? 0,
      tempC: 22,
      isSmokeDetected: false,
      isOverloaded: b.collectToday,
      sensor: {
        deviceId: b.binId,
        barcode: b.binId.toUpperCase(),
        firmware: '1.0',
        batteryV: 3.9,
        batteryPct: 88,
        isOnline: b.hasReading,
        signalBars: b.hasReading ? 4 : 0,
        modemType: 'NB-IoT',
        lastRssiDbm: -72,
        lastSeenAt: b.gatheredAt ?? nowIso
      },
      lastTelemetry: {
        binId: b.binId,
        ts: b.gatheredAt ?? nowIso,
        fillLevelPct: b.currentFillPct ?? 0,
        fillState: !b.hasReading ? 'error' : b.collectToday ? 'warn' : 'ok',
        tempC: 22,
        isSmokeDetected: false,
        isOverloaded: b.collectToday,
        isFault: !b.hasReading
      }
    }))
  })

  const collectTodayIds = computed(() =>
    bins.value.filter(b => b.collectToday).map(b => b.binId)
  )

  const noReadingIds = computed(() =>
    bins.value.filter(b => !b.hasReading).map(b => b.binId)
  )

  const forecastByBinId = computed<Record<string, number | null>>(() => {
    const out: Record<string, number | null> = {}
    for (const b of bins.value) {
      out[b.binId] = b.forecast24hPct
    }
    return out
  })

  const lastEmptiedByBinId = computed<Record<string, string>>(() => {
    const out: Record<string, string> = {}
    for (const b of bins.value) {
      out[b.binId] = b.lastEmptiedLabel
    }
    return out
  })

  const getBinHistoryForecast = (binId: string): BinHistoryForecast | null => {
    const data = rawDataset.value
    const frame = currentFrame.value
    const binState = bins.value.find(b => b.binId === binId)
    if (!data || !frame || !binState) return null

    const endIdx = Math.max(0, Math.min(data.frames.length - 1, frameIndex.value))
    const startIdx = Math.max(0, endIdx - 27)
    const history: BinHistoryPoint[] = []

    for (let i = startIdx; i <= endIdx; i++) {
      const f = data.frames[i]
      if (!f) continue
      const r = f.readings.find(item => item.bin_id === binId) ?? null
      history.push({
        frameIdx: i,
        frameAt: f.frame_at,
        fillLevelPct: r ? r.fill_level : null,
        hoursSinceCleaned: r ? r.hours_since_cleaned : null
      })
    }

    const forecastDate = new Date(new Date(frame.frame_at).getTime() + 24 * 60 * 60 * 1000)
    const forecastAt = Number.isNaN(forecastDate.getTime()) ? frame.frame_at : forecastDate.toISOString()
    const langTag = activeLocaleTag()

    const recentRows: BinRecentRow[] = []
    if (binState.hasReading && binState.forecast24hPct !== null) {
      recentRows.push({
        label: tr('forecastUi.chart.next24hForecastRow'),
        time: formatMilduraShort(forecastAt, langTag),
        fillPct: binState.forecast24hPct,
        lastEmptied: tr('forecastUi.chart.projectedPeak'),
        isForecast: true,
        statusKey: binState.collectToday ? 'collect' : 'ok',
        statusLabel: binState.collectToday ? tr('forecastUi.status.collect') : tr('forecastUi.status.ok')
      })
    }

    const realReadings = history
      .filter((pt): pt is BinHistoryPoint & { fillLevelPct: number } => pt.fillLevelPct !== null)
      .slice(-6)
      .reverse()

    realReadings.forEach((pt, idx) => {
      recentRows.push({
        label: idx === 0 && pt.frameIdx === endIdx ? tr('forecastUi.chart.now') : formatMilduraShort(pt.frameAt, langTag),
        time: formatMilduraShort(pt.frameAt, langTag),
        fillPct: pt.fillLevelPct,
        lastEmptied: formatLastEmptied(pt.hoursSinceCleaned, tr)
      })
    })

    return {
      binId: binState.binId,
      siteLabel: binState.siteLabel,
      history,
      nowFrameAt: frame.frame_at,
      currentFillPct: binState.currentFillPct,
      forecast24hPct: binState.forecast24hPct,
      forecastAt,
      targetPct: targetPct.value,
      collectToday: binState.collectToday,
      recentRows
    }
  }

  const fleetHistory = computed<FleetHistoryPoint[]>(() => {
    const data = rawDataset.value
    if (!data || data.frames.length === 0) return []

    const endIdx = Math.max(0, Math.min(data.frames.length - 1, frameIndex.value))
    const startIdx = Math.max(0, endIdx - 27)
    const useHygiene = hygieneRuleEnabled.value
    const points: FleetHistoryPoint[] = []

    for (let i = startIdx; i <= endIdx; i++) {
      const f = data.frames[i]
      if (!f || f.readings.length === 0) continue
      const avgFillPct = Math.round(
        f.readings.reduce((s, r) => s + r.fill_level, 0) / f.readings.length
      )
      const collectTodayCount = f.readings.filter(r =>
        isCollectToday(Math.round(r.predictions.gradient_boosting), r.hours_since_cleaned, useHygiene)
      ).length
      points.push({
        frameIdx: i,
        frameAt: f.frame_at,
        label: formatMilduraShort(f.frame_at, activeLocaleTag()),
        avgFillPct,
        collectTodayCount
      })
    }
    return points
  })

  const milduraDevices = computed<DeviceDto[]>(() => {
    const nowIso = currentFrameAt.value ?? new Date().toISOString()
    return bins.value.map(b => {
      const id = `dev-${b.binId}`
      const barcode = `MIL-${String(b.binNumber).padStart(2, '0')}04`
      const batteryPct = MILDURA_BATTERY_BY_BIN[b.binId] ?? 80
      const batteryV = Math.round((3.2 + (batteryPct / 100) * 0.95) * 100) / 100
      const isUnbound = unboundDeviceIds.value.has(id)
      const signalBars = b.hasReading ? (b.medianIntervalH <= 1 ? 4 : 3) : 0
      const lastRssiDbm = b.hasReading ? (b.medianIntervalH <= 1 ? -69 : -78) : -115
      const lastSeenAt = pingedDeviceTimestamps.value[id] ?? b.gatheredAt ?? nowIso

      return {
        id,
        barcode,
        controller: 'ESP32-S3',
        firmware: '2.1.4',
        isOnline: b.hasReading,
        signalBars,
        lastRssiDbm,
        batteryPct,
        batteryV,
        lastSeenAt,
        binId: isUnbound ? null : b.binId,
        binAddress: isUnbound ? null : `${b.binId} · ${b.siteLabel}`,
        binPositionLabel: isUnbound ? null : 'Mildura RRC',
        binFillLevelPct: isUnbound ? null : b.currentFillPct,
        tags: [
          tr('forecastUi.devices.cadenceTag', { h: b.medianIntervalH }),
          `${Math.round(b.estimatedDepthMm)} mm`
        ],
        capabilities: [
          { category: tr('forecastUi.devices.capDepth'), value: `${Math.round(b.estimatedDepthMm)} mm` },
          {
            category: tr('forecastUi.devices.capCadence'),
            value: tr('forecastUi.devices.capCadenceVal', { h: b.medianIntervalH })
          },
          {
            category: tr('forecastUi.devices.capCurrentFill'),
            value: b.hasReading && b.currentFillPct !== null
              ? `${b.currentFillPct}%`
              : tr('forecastUi.status.noReading')
          },
          {
            category: tr('forecastUi.devices.capForecast24h'),
            value: b.hasReading && b.forecast24hPct !== null ? `${b.forecast24hPct}%` : '—'
          },
          { category: tr('forecastUi.devices.capLastEmptied'), value: b.lastEmptiedLabel }
        ]
      }
    })
  })

  const milduraUnboundBins = computed<UnboundBinOptionDto[]>(() => {
    const boundBinIds = new Set(
      milduraDevices.value.map(d => d.binId).filter((id): id is string => Boolean(id))
    )
    return bins.value
      .filter(b => !boundBinIds.has(b.binId))
      .map(b => ({
        binId: b.binId,
        address: `${b.binId} · ${b.siteLabel}`,
        positionLabel: 'Mildura RRC'
      }))
  })

  const unbindMilduraDevice = (deviceId: string): DeviceDto | null => {
    const next = new Set(unboundDeviceIds.value)
    next.add(deviceId)
    unboundDeviceIds.value = next
    return milduraDevices.value.find(d => d.id === deviceId) ?? null
  }

  const bindMilduraDevice = (deviceId: string, _binId: string): DeviceDto | null => {
    const next = new Set(unboundDeviceIds.value)
    next.delete(deviceId)
    unboundDeviceIds.value = next
    return milduraDevices.value.find(d => d.id === deviceId) ?? null
  }

  const pingMilduraDevice = (deviceId: string): DeviceDto | null => {
    const ts = currentFrameAt.value ?? new Date().toISOString()
    pingedDeviceTimestamps.value = {
      ...pingedDeviceTimestamps.value,
      [deviceId]: ts
    }
    return milduraDevices.value.find(d => d.id === deviceId) ?? null
  }

  const buildMilduraStop = (b: MilduraBinState, isManualDetour: boolean): DriverRouteStopDto => {
    const key = `${frameIndex.value}:${b.binId}`
    const status = stopStatusByFrameBin.value[key] ?? 'Pending'
    const issueReason = stopIssueReasonByFrameBin.value[key] ?? null
    const accessHint = b.hasReading
      ? tr('forecastUi.drivers.stopHint', {
          fill: b.currentFillPct,
          fc: b.forecast24hPct,
          ago: b.lastEmptiedLabel
        })
      : tr('forecastUi.status.noReading')
    const distanceHint =
      b.hasReading && b.forecast24hPct !== null
        ? tr('forecastUi.drivers.forecastHint', { fc: b.forecast24hPct })
        : null

    return {
      binId: b.binId,
      address: `${b.binId} · ${b.siteLabel}`,
      district: 'Mildura RRC',
      siteType: 'Public',
      volumeM3: 1.1,
      lat: b.lat,
      lon: b.lon,
      fillLevelPct: b.currentFillPct ?? 0,
      status,
      isManualDetour,
      distanceHint,
      accessHint,
      issueReason
    }
  }

  const milduraCrews = computed<DriverCrewDto[]>(() => {
    const byId = new Map(bins.value.map(b => [b.binId, b]))
    const crew2DetourIds = manualDetoursByCrew.value['crew-mil-2'] ?? []
    const crew1DetourIds = manualDetoursByCrew.value['crew-mil-1'] ?? []
    const crew2Set = new Set(crew2DetourIds)

    // Crew 1: all current Collect today bins (highest forecast first) + Crew 1 manual detours
    const crew1StopsMap = new Map<string, DriverRouteStopDto>()
    const autoCollect = [...bins.value]
      .filter(b => b.collectToday && !crew2Set.has(b.binId))
      .sort((a, b) => (b.forecast24hPct ?? -1) - (a.forecast24hPct ?? -1))

    for (const b of autoCollect) {
      crew1StopsMap.set(b.binId, buildMilduraStop(b, false))
    }
    for (const binId of crew1DetourIds) {
      if (crew1StopsMap.has(binId) || crew2Set.has(binId)) continue
      const b = byId.get(binId)
      if (b) {
        crew1StopsMap.set(b.binId, buildMilduraStop(b, true))
      }
    }
    const crew1Stops = Array.from(crew1StopsMap.values())

    // Crew 2: manual detours assigned to standby crew
    const crew2Stops: DriverRouteStopDto[] = []
    for (const binId of crew2DetourIds) {
      const b = byId.get(binId)
      if (b) {
        crew2Stops.push(buildMilduraStop(b, true))
      }
    }

    const computeStatus = (stops: DriverRouteStopDto[]): DriverCrewStatus => {
      if (stops.some(s => s.status === 'Cleaning')) return 'Cleaning'
      if (stops.some(s => s.status === 'Pending')) return 'OnRoute'
      return 'Free'
    }

    const computeEta = (stops: DriverRouteStopDto[]): number | null => {
      const remaining = stops.filter(s => s.status === 'Pending' || s.status === 'Cleaning').length
      return remaining > 0 ? remaining * 18 : null
    }

    return [
      {
        id: 'crew-mil-1',
        fullName: 'Liam Henderson',
        phoneNumber: '+61 3 5018 8100',
        truckLabel: 'Iveco ACCO 2350 (Mildura 01)',
        districtLabel: 'Mildura RRC — Daily Collection',
        status: computeStatus(crew1Stops),
        distanceKm: routeDistanceKm(crew1Stops),
        etaMinutes: computeEta(crew1Stops),
        stops: crew1Stops
      },
      {
        id: 'crew-mil-2',
        fullName: 'Sarah Mitchell',
        phoneNumber: '+61 3 5018 8102',
        truckLabel: 'Hino 500 Compactor (Mildura 02)',
        districtLabel: 'Mildura RRC — Standby / Overflow',
        status: computeStatus(crew2Stops),
        distanceKm: routeDistanceKm(crew2Stops),
        etaMinutes: computeEta(crew2Stops),
        stops: crew2Stops
      }
    ]
  })

  const addMilduraDetour = (crewId: string, binId: string): DriverCrewDto | null => {
    const otherId = crewId === 'crew-mil-1' ? 'crew-mil-2' : 'crew-mil-1'
    const current = new Set(manualDetoursByCrew.value[crewId] ?? [])
    current.add(binId)
    const other = (manualDetoursByCrew.value[otherId] ?? []).filter(id => id !== binId)
    manualDetoursByCrew.value = {
      ...manualDetoursByCrew.value,
      [crewId]: Array.from(current),
      [otherId]: other
    }
    return milduraCrews.value.find(c => c.id === crewId) ?? null
  }

  const removeMilduraDetour = (crewId: string, binId: string): DriverCrewDto | null => {
    manualDetoursByCrew.value = {
      ...manualDetoursByCrew.value,
      [crewId]: (manualDetoursByCrew.value[crewId] ?? []).filter(id => id !== binId)
    }
    return milduraCrews.value.find(c => c.id === crewId) ?? null
  }

  const setMilduraStopStatus = (
    binId: string,
    status: DriverStopStatus,
    reason?: string
  ) => {
    const key = `${frameIndex.value}:${binId}`
    stopStatusByFrameBin.value = {
      ...stopStatusByFrameBin.value,
      [key]: status
    }
    if (status === 'Issue' && reason) {
      stopIssueReasonByFrameBin.value = {
        ...stopIssueReasonByFrameBin.value,
        [key]: reason
      }
    }
  }

  return {
    isLoading,
    loadError,
    hasLoaded,
    frameIndex,
    frameCount,
    hygieneRuleEnabled,
    isPlaying,
    targetPct,
    currentFrameAt,
    bins,
    siteGroups,
    summary,
    mapContainers,
    collectTodayIds,
    noReadingIds,
    forecastByBinId,
    lastEmptiedByBinId,
    fleetHistory,
    milduraDevices,
    milduraUnboundBins,
    milduraCrews,
    loadMilduraData,
    setFrameIndex,
    stepFrame,
    startPlayback,
    stopPlayback,
    togglePlayback,
    getBinHistoryForecast,
    unbindMilduraDevice,
    bindMilduraDevice,
    pingMilduraDevice,
    addMilduraDetour,
    removeMilduraDetour,
    setMilduraStopStatus
  }
}
