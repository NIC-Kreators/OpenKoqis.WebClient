<template>
  <div class="driver-mode-root">
    <Transition name="ok-fade" mode="out-in">
      <div v-if="!hasLoaded" key="dm-loading" class="page-loader">
        <AppLoader size="md" />
      </div>

      <div v-else key="dm-ready" class="driver-mode-page">
        <!-- Driver Header -->
        <div class="driver-header">
          <div>
            <h1 class="page-title">{{ t('driverModePage.title') }}</h1>
            <p v-if="activeCrew" class="page-subtitle">
              {{
                t('driverModePage.subtitle', {
                  driver: activeCrew.fullName,
                  truck: activeCrew.truckLabel,
                  district: activeCrew.districtLabel
                })
              }}
            </p>
          </div>

          <div class="header-right">
            <select
              v-if="crews.length > 1"
              v-model="selectedCrewId"
              class="select-ctrl"
              :aria-label="t('driverModePage.crewSelectLabel')"
              @change="onCrewSwitch"
            >
              <option v-for="c in crews" :key="c.id" :value="c.id">
                {{ c.fullName }} · {{ c.truckLabel }}
              </option>
            </select>

            <div v-if="activeCrew" class="progress-pill tabular-nums">
              <span class="progress-dot" />
              <span>
                {{
                  t('driverModePage.completedPill', {
                    done: completedStopsCount,
                    total: stops.length
                  })
                }}
              </span>
            </div>
          </div>
        </div>

        <!-- Main Driver Grid -->
        <div class="driver-grid">
          <!-- Left: Hero Stop / Completed / Empty -->
          <section
            v-if="stops.length === 0"
            class="hero-card"
          >
            <div class="done-state">
              <div class="done-ico is-muted">
                <Truck :size="30" />
              </div>
              <h2 class="done-title">{{ t('driverModePage.noStopsTitle') }}</h2>
              <p class="done-desc">{{ t('driverModePage.noStopsDesc') }}</p>
              <NuxtLink to="/drivers" class="btn btn-secondary">
                {{ t('driverModePage.backToDrivers') }}
              </NuxtLink>
            </div>
          </section>

          <section
            v-else-if="allDone || !currentStop"
            class="hero-card"
          >
            <div class="done-state">
              <div class="done-ico is-green">
                <CheckCircle2 :size="32" />
              </div>
              <h2 class="done-title">{{ t('driverModePage.doneTitle') }}</h2>
              <p class="done-desc">
                {{ t('driverModePage.doneDesc', { count: stops.length }) }}
              </p>
              <NuxtLink to="/drivers" class="btn btn-secondary">
                {{ t('driverModePage.backToDrivers') }}
              </NuxtLink>
            </div>
          </section>

          <section
            v-else
            class="hero-card"
            :class="{ cleaning: isCleaning }"
          >
            <div>
              <div class="hero-top">
                <span class="pill" :class="isCleaning ? 'blue' : 'amber'">
                  {{
                    isCleaning
                      ? t('driverModePage.cleaningBadge')
                      : t('driverModePage.stopOf', {
                          current: activeStopIndex + 1,
                          total: stops.length
                        })
                  }}
                </span>
                <span v-if="currentStop.distanceHint" class="hero-dist">
                  {{ currentStop.distanceHint }}
                </span>
              </div>

              <h2 class="hero-addr">{{ currentStop.address }}</h2>
              <div class="hero-meta">
                {{ currentStop.district }} · {{ formatSiteType(currentStop.siteType) }}
              </div>
            </div>

            <div class="hero-stats">
              <div class="hstat">
                <div class="hstat-lbl">{{ t('driverModePage.stats.fillLevel') }}</div>
                <div
                  class="hstat-val tabular-nums"
                  :style="{ color: currentStop.fillLevelPct >= 85 ? 'var(--danger)' : 'var(--amber)' }"
                >
                  {{ Math.round(currentStop.fillLevelPct) }}%
                </div>
              </div>
              <div class="hstat">
                <div class="hstat-lbl">{{ isMockMode ? t('forecastUi.fields.forecast24h') : t('driverModePage.stats.volume') }}</div>
                <div class="hstat-val tabular-nums">
                  <template v-if="isMockMode">
                    {{ currentStopForecastLabel }}
                  </template>
                  <template v-else>
                    {{ currentStop.volumeM3 }} {{ t('dashboard.volumeUnit') }}
                  </template>
                </div>
              </div>
              <div class="hstat">
                <div class="hstat-lbl">{{ t('driverModePage.stats.pointStatus') }}</div>
                <div class="hstat-val is-sm">
                  {{
                    isCleaning
                      ? t('driverModePage.stats.unloading')
                      : t('driverModePage.stats.waiting')
                  }}
                </div>
              </div>
            </div>

            <!-- Cleaning Banner + Note OR Access Hint -->
            <template v-if="isCleaning">
              <div class="cleaning-banner">
                <div>
                  <div class="cleaning-title">{{ t('driverModePage.cleaningBannerTitle') }}</div>
                  <div class="cleaning-sub">{{ t('driverModePage.cleaningBannerSub') }}</div>
                </div>
                <div class="timer-val tabular-nums">{{ formattedTimer }}</div>
              </div>

              <textarea
                v-model="pickupNote"
                class="note-input"
                rows="2"
                :placeholder="t('driverModePage.notePlaceholder')"
              />
            </template>

            <div v-else class="hint-banner">
              <MapPin :size="17" class="hint-ico" />
              <span>{{ currentStop.accessHint || t('driverModePage.defaultHint') }}</span>
            </div>

            <!-- Large Cabin Actions -->
            <div class="big-actions">
              <button
                v-if="isCleaning"
                type="button"
                class="btn-xl confirm"
                :disabled="isSubmitting"
                @click="handleConfirmPickup"
              >
                <Check :size="20" />
                <span>{{ t('driverModePage.confirmPickup') }}</span>
              </button>

              <button
                v-else
                type="button"
                class="btn-xl start"
                :disabled="isSubmitting"
                @click="handleStartCleaning"
              >
                <Play :size="19" />
                <span>{{ t('driverModePage.startCleaning') }}</span>
              </button>

              <div class="sec-actions">
                <button
                  type="button"
                  class="btn btn-secondary btn-lg"
                  @click="handleOpenNavigation(currentStop)"
                >
                  <Navigation :size="16" />
                  <span>{{ t('driverModePage.navigation') }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-secondary btn-lg"
                  :disabled="isSubmitting"
                  @click="issueModalOpen = true"
                >
                  <AlertTriangle :size="16" />
                  <span>{{ t('driverModePage.reportIssue') }}</span>
                </button>
              </div>
            </div>
          </section>

          <!-- Right: Map & Stop Queue -->
          <section class="panel">
            <div class="queue-head">
              <strong class="queue-title">{{ t('driverModePage.queueTitle') }}</strong>
              <span class="pill muted tabular-nums">
                {{ t('driverModePage.remainingBadge', { count: remainingStopsCount }) }}
              </span>
            </div>

            <div class="mini-map-box">
              <ClientOnly>
                <RouteStopsMap
                  :stops="stops"
                  :active-bin-id="currentStop?.binId ?? null"
                  :dark="isDark"
                  :default-center="isMockMode ? [-34.80, 141.90] : [43.2389, 76.925]"
                  :default-zoom="isMockMode ? 8 : 12"
                  @select="handleMapSelect"
                />
              </ClientOnly>
            </div>

            <div class="queue">
              <button
                v-for="(stop, idx) in stops"
                :key="stop.binId"
                type="button"
                class="q-item"
                :class="{ current: !allDone && idx === activeStopIndex }"
                @click="selectStop(idx)"
              >
                <span
                  class="q-num"
                  :class="{
                    done: stop.status === 'Completed',
                    current: !allDone && idx === activeStopIndex && stop.status !== 'Completed'
                  }"
                >
                  <Check v-if="stop.status === 'Completed'" :size="13" />
                  <template v-else>{{ idx + 1 }}</template>
                </span>

                <div class="q-info">
                  <div
                    class="q-addr"
                    :class="{ 'is-done': stop.status === 'Completed' }"
                  >
                    {{ stop.address }}
                  </div>
                  <div class="q-sub">
                    {{ stop.district }} · {{ stop.volumeM3 }} {{ t('dashboard.volumeUnit') }}
                  </div>
                </div>

                <div>
                  <span class="pill" :class="queueBadge(stop, idx).cls">
                    {{ queueBadge(stop, idx).label }}
                  </span>
                </div>
              </button>
            </div>
          </section>
        </div>
      </div>
    </Transition>

    <!-- Report Issue Modal -->
    <Transition name="ok-modal">
      <div
        v-if="issueModalOpen"
        class="modal-wrap"
        @click.self="issueModalOpen = false"
      >
        <div class="modal auth-modal-box" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h3 class="modal-title">{{ t('driverModePage.issueModal.title') }}</h3>
            <button
              type="button"
              class="icon-close-btn"
              :aria-label="t('common.close')"
              @click="issueModalOpen = false"
            >
              <X :size="18" />
            </button>
          </div>
          <div class="modal-body">
            <button
              v-for="reason in issueReasons"
              :key="reason.id"
              type="button"
              class="issue-btn"
              :disabled="isSubmitting"
              @click="handleReportIssue(reason.label)"
            >
              <component :is="reason.icon" :size="16" class="issue-ico" />
              <span>{{ reason.label }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  AlertTriangle,
  Ban,
  Car,
  Check,
  CheckCircle2,
  MapPin,
  Navigation,
  Package,
  Play,
  Truck,
  Wrench,
  X
} from 'lucide-vue-next'
import type { BinType, DriverCrewDto, DriverRouteStopDto } from '~/api/types'
import { useApi } from '~/composables/useApi'
import { isMilduraMockMode, useMilduraData } from '~/composables/useMilduraData'
import { useTheme } from '~/composables/useTheme'
import { useToast } from '~/composables/useToast'
import { useWasteStore } from '~/composables/useWasteStore'

definePageMeta({
  breadcrumbKeys: ['nav.sections.operations', 'nav.items.driverView']
})

const { t } = useI18n()
const api = useApi()
const { isDark } = useTheme()
const toast = useToast()
const { loadDashboardData } = useWasteStore()
const isMockMode = isMilduraMockMode()
const mildura = useMilduraData()

const hasLoaded = ref(false)
const isSubmitting = ref(false)
const crews = ref<DriverCrewDto[]>([])
const selectedCrewId = ref<string>('')
const activeStopIndex = ref(0)
const pickupNote = ref('')
const issueModalOpen = ref(false)

const elapsedSec = ref(0)
let timerHandle: ReturnType<typeof setInterval> | null = null

const activeCrew = computed(
  () => crews.value.find(c => c.id === selectedCrewId.value) ?? crews.value[0] ?? null
)

const stops = computed<DriverRouteStopDto[]>(() => activeCrew.value?.stops ?? [])

const completedStopsCount = computed(
  () => stops.value.filter(s => s.status === 'Completed').length
)

const remainingStopsCount = computed(
  () => stops.value.filter(s => s.status === 'Pending' || s.status === 'Cleaning').length
)

const allDone = computed(
  () => stops.value.length > 0 && remainingStopsCount.value === 0
)

const currentStop = computed<DriverRouteStopDto | null>(() => {
  if (allDone.value || stops.value.length === 0) return null
  return stops.value[activeStopIndex.value] ?? null
})

const isCleaning = computed(() => currentStop.value?.status === 'Cleaning')

const currentStopForecastLabel = computed(() => {
  const stop = currentStop.value
  if (!stop) return '—'
  const val = mildura.forecastByBinId.value[stop.binId]
  return val !== null && val !== undefined ? `${val}%` : '—'
})

const formattedTimer = computed(() => {
  const m = String(Math.floor(elapsedSec.value / 60)).padStart(2, '0')
  const s = String(elapsedSec.value % 60).padStart(2, '0')
  return `${m}:${s}`
})

const issueReasons = computed(() => [
  { id: 'blocked', label: t('driverModePage.issueModal.blocked'), icon: Ban },
  { id: 'parked', label: t('driverModePage.issueModal.parkedCars'), icon: Car },
  { id: 'damaged', label: t('driverModePage.issueModal.damaged'), icon: Wrench },
  { id: 'bulky', label: t('driverModePage.issueModal.bulky'), icon: Package }
])

const startTimer = () => {
  stopTimer()
  elapsedSec.value = 0
  timerHandle = setInterval(() => {
    elapsedSec.value++
  }, 1000)
}

const stopTimer = () => {
  if (timerHandle) {
    clearInterval(timerHandle)
    timerHandle = null
  }
}

const syncActiveStopIndex = () => {
  const cleaningIdx = stops.value.findIndex(s => s.status === 'Cleaning')
  if (cleaningIdx !== -1) {
    activeStopIndex.value = cleaningIdx
    startTimer()
    return
  }
  const pendingIdx = stops.value.findIndex(s => s.status === 'Pending')
  if (pendingIdx !== -1) {
    activeStopIndex.value = pendingIdx
  }
  stopTimer()
}

const formatSiteType = (type: BinType) => {
  const key = `dashboard.siteTypes.${type}`
  const translated = t(key)
  return translated !== key ? translated : type
}

const queueBadge = (stop: DriverRouteStopDto, idx: number) => {
  if (stop.status === 'Completed') {
    return { label: t('driverModePage.status.Completed'), cls: 'green' }
  }
  if (stop.status === 'Issue') {
    return { label: t('driverModePage.status.Issue'), cls: 'amber' }
  }
  if (!allDone.value && idx === activeStopIndex.value) {
    return {
      label: isCleaning.value
        ? t('driverModePage.status.Cleaning')
        : t('driverModePage.status.Current'),
      cls: 'blue'
    }
  }
  return { label: `${Math.round(stop.fillLevelPct)}%`, cls: 'danger' }
}

const selectStop = (idx: number) => {
  const target = stops.value[idx]
  if (!target || target.status === 'Completed' || target.status === 'Issue') return
  activeStopIndex.value = idx
  if (target.status === 'Cleaning') {
    startTimer()
  } else {
    stopTimer()
  }
}

const handleMapSelect = (_stop: DriverRouteStopDto, idx: number) => {
  selectStop(idx)
}

const onCrewSwitch = () => {
  pickupNote.value = ''
  syncActiveStopIndex()
}

const syncMilduraCrews = () => {
  const list = mildura.milduraCrews.value
  crews.value = list
  if (!selectedCrewId.value || !list.some(c => c.id === selectedCrewId.value)) {
    const active = list.find(c => c.stops.some(s => s.status === 'Cleaning' || s.status === 'Pending'))
    selectedCrewId.value = (active ?? list[0])?.id ?? ''
  }
  syncActiveStopIndex()
  hasLoaded.value = mildura.hasLoaded.value
}

const loadCrews = async () => {
  if (isMockMode) {
    await mildura.loadMilduraData()
    syncMilduraCrews()
    return
  }
  const list = await api.drivers.getCrews()
  crews.value = list
  if (!selectedCrewId.value && list.length > 0) {
    const active = list.find(c => c.stops.some(s => s.status === 'Cleaning' || s.status === 'Pending'))
    selectedCrewId.value = (active ?? list[0]!).id
  }
  syncActiveStopIndex()
  hasLoaded.value = true
}

const handleStartCleaning = async () => {
  if (!currentStop.value || isSubmitting.value) return
  isSubmitting.value = true
  try {
    if (isMockMode) {
      mildura.setMilduraStopStatus(currentStop.value.binId, 'Cleaning')
      syncMilduraCrews()
      toast.push({
        tone: 'green',
        title: t('driverModePage.toasts.cleaningStarted'),
        autoHideMs: 3000
      })
      return
    }
    await api.bins.updateStatus(currentStop.value.binId, 'Cleaning')
    await loadCrews()
    void loadDashboardData({ silentErrorToast: true })
    toast.push({
      tone: 'green',
      title: t('driverModePage.toasts.cleaningStarted'),
      autoHideMs: 3000
    })
  } finally {
    isSubmitting.value = false
  }
}

const handleConfirmPickup = async () => {
  if (!currentStop.value || isSubmitting.value) return
  isSubmitting.value = true
  try {
    if (isMockMode) {
      mildura.setMilduraStopStatus(currentStop.value.binId, 'Completed')
      pickupNote.value = ''
      stopTimer()
      syncMilduraCrews()
      toast.push({
        tone: 'green',
        title: t('driverModePage.toasts.pickupConfirmed'),
        autoHideMs: 3500
      })
      return
    }
    await api.pickups.confirmPickup({
      binId: currentStop.value.binId,
      notes: pickupNote.value.trim() || undefined
    })
    pickupNote.value = ''
    stopTimer()
    await loadCrews()
    void loadDashboardData({ silentErrorToast: true })
    toast.push({
      tone: 'green',
      title: t('driverModePage.toasts.pickupConfirmed'),
      autoHideMs: 3500
    })
  } finally {
    isSubmitting.value = false
  }
}

const handleReportIssue = async (reason: string) => {
  if (!currentStop.value || isSubmitting.value) return
  isSubmitting.value = true
  try {
    if (isMockMode) {
      mildura.setMilduraStopStatus(currentStop.value.binId, 'Issue', reason)
      issueModalOpen.value = false
      stopTimer()
      syncMilduraCrews()
      toast.push({
        tone: 'amber',
        title: t('driverModePage.toasts.issueReported'),
        message: reason,
        autoHideMs: 3500
      })
      return
    }
    await api.drivers.reportStopIssue({
      binId: currentStop.value.binId,
      reason
    })
    issueModalOpen.value = false
    stopTimer()
    await loadCrews()
    void loadDashboardData({ silentErrorToast: true })
    toast.push({
      tone: 'amber',
      title: t('driverModePage.toasts.issueReported'),
      message: reason,
      autoHideMs: 3500
    })
  } finally {
    isSubmitting.value = false
  }
}

if (isMockMode) {
  watch(
    () => mildura.milduraCrews.value,
    () => {
      if (mildura.hasLoaded.value) {
        syncMilduraCrews()
      }
    }
  )
}

const handleOpenNavigation = (stop: DriverRouteStopDto) => {
  if (import.meta.client) {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lon}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  toast.push({
    tone: 'green',
    title: t('driverModePage.navigationToast', { address: stop.address }),
    autoHideMs: 2800
  })
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && issueModalOpen.value) {
    issueModalOpen.value = false
  }
}

onMounted(() => {
  if (import.meta.client) {
    document.addEventListener('keydown', handleKeydown)
  }
  void loadCrews()
})

onUnmounted(() => {
  stopTimer()
  if (import.meta.client) {
    document.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<style scoped>
.driver-mode-root {
  width: 100%;
}

.page-loader {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 140px);
}

.driver-mode-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.driver-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.page-title {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-1);
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--text-3);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.select-ctrl {
  height: 38px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.progress-pill {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  height: 38px;
  padding: 0 14px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
}

.progress-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--green);
}

/* Grid */
.driver-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.95fr);
  gap: 20px;
  align-items: start;
}

/* Hero Card */
.hero-card {
  background: var(--bg-surface);
  border: 1.5px solid var(--border);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.hero-card.cleaning {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.14);
}

.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.hero-dist {
  font-size: 13px;
  color: var(--text-3);
  font-weight: 500;
}

.hero-addr {
  margin: 8px 0 0;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.15;
  color: var(--text-1);
}

.hero-meta {
  margin-top: 6px;
  font-size: 14px;
  color: var(--text-3);
}

.hero-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.hstat {
  padding: 12px 14px;
  border-radius: 11px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
}

.hstat-lbl {
  font-size: 12px;
  color: var(--text-3);
}

.hstat-val {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-1);
  margin-top: 3px;
}

.hstat-val.is-sm {
  font-size: 14.5px;
}

.hint-banner {
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 10px;
}

.hint-ico {
  flex: none;
}

.cleaning-banner {
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--badge-blue-bg);
  color: var(--badge-blue-ink);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.cleaning-title {
  font-weight: 700;
  font-size: 14px;
}

.cleaning-sub {
  font-size: 12.5px;
  opacity: 0.85;
  margin-top: 2px;
}

.timer-val {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 20px;
  font-weight: 700;
}

.note-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface-2);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13.5px;
  resize: none;
  outline: none;
}

.note-input:focus {
  border-color: var(--blue);
}

.big-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn-xl {
  height: 54px;
  border-radius: 12px;
  border: none;
  font-family: inherit;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  transition: transform 0.1s ease, background 0.15s ease;
}

.btn-xl:active:not(:disabled) {
  transform: scale(0.99);
}

.btn-xl:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-xl.start {
  background: var(--blue);
  color: #ffffff;
}

.btn-xl.start:hover:not(:disabled) {
  background: #2563eb;
}

.btn-xl.confirm {
  background: var(--green);
  color: #092106;
}

.btn-xl.confirm:hover:not(:disabled) {
  background: var(--green-hover);
}

.sec-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 36px;
  padding: 0 14px;
  border-radius: 10px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

.btn-secondary {
  background: var(--bg-surface);
  color: var(--text-2);
  border-color: var(--border-strong);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-1);
}

.btn-lg {
  height: 44px;
}

/* Done / Empty State */
.done-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 44px 24px;
  gap: 12px;
}

.done-ico {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.done-ico.is-green {
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
}

.done-ico.is-muted {
  background: var(--badge-muted-bg);
  color: var(--badge-muted-ink);
}

.done-title {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
  color: var(--text-1);
}

.done-desc {
  margin: 0;
  color: var(--text-3);
  max-width: 390px;
  font-size: 13.5px;
  line-height: 1.5;
}

/* Right Panel */
.panel {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.queue-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.queue-title {
  font-size: 15px;
  color: var(--text-1);
}

.mini-map-box {
  height: 195px;
  width: 100%;
}

.queue {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.q-item {
  width: 100%;
  text-align: left;
  font-family: inherit;
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  align-items: center;
  gap: 11px;
  padding: 11px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.q-item:hover {
  border-color: var(--border-strong);
}

.q-item.current {
  border-color: var(--blue);
  background: var(--badge-blue-bg);
}

.q-num {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  background: var(--bg-surface);
  border: 1.5px solid var(--border-strong);
  color: var(--text-2);
}

.q-num.done {
  background: var(--green);
  border-color: var(--green);
  color: #092106;
}

.q-num.current {
  background: var(--blue);
  border-color: var(--blue);
  color: #ffffff;
}

.q-info {
  min-width: 0;
}

.q-addr {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text-1);
}

.q-addr.is-done {
  text-decoration: line-through;
  color: var(--text-3);
}

.q-sub {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

.pill {
  display: inline-flex;
  align-items: center;
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  white-space: nowrap;
}

.pill.green {
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
}

.pill.blue {
  background: var(--badge-blue-bg);
  color: var(--badge-blue-ink);
}

.pill.amber {
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
}

.pill.danger {
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

.pill.muted {
  background: var(--badge-muted-bg);
  color: var(--badge-muted-ink);
}

/* Modal */
.modal-wrap {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.42);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.modal {
  width: 100%;
  max-width: 420px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow-pop);
  overflow: hidden;
}

.modal-head {
  padding: 15px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.modal-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-1);
}

.icon-close-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-3);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.icon-close-btn:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.modal-body {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.issue-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.issue-btn:hover:not(:disabled) {
  border-color: var(--amber);
  background: var(--badge-amber-bg);
}

.issue-ico {
  color: var(--amber);
  flex: none;
}

@media (max-width: 1050px) {
  .driver-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .hero-stats,
  .sec-actions {
    grid-template-columns: 1fr;
  }
}
</style>
