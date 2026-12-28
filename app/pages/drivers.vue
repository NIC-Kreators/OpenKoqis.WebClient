<template>
  <div class="drivers-page-root">
    <Transition name="ok-fade" mode="out-in">
      <div v-if="!hasLoaded" key="drivers-loading" class="page-loader">
        <AppLoader size="md" />
      </div>

      <div v-else key="drivers-ready" class="drivers-page">
        <!-- Page Header -->
        <div class="page-header">
          <div>
            <h1 class="page-title">{{ t('driversPage.title') }}</h1>
            <p class="page-subtitle">{{ t('driversPage.subtitle') }}</p>
          </div>

          <NuxtLink to="/driver-mode" class="btn btn-secondary">
            <Navigation :size="15" />
            <span>{{ t('driversPage.openDriverMode') }}</span>
            <ArrowRight :size="14" />
          </NuxtLink>
        </div>

        <!-- Split Layout -->
        <div v-if="selectedCrew" class="split">
          <!-- Left: Shift Crews -->
          <section class="panel">
            <div class="panel-top">
              <h2 class="panel-title">
                {{ t('driversPage.crewsTitle', { count: crews.length }) }}
              </h2>
              <span class="pill green">
                {{ t('driversPage.onLineBadge', { count: activeCrewsCount }) }}
              </span>
            </div>

            <div class="driver-list">
              <button
                v-for="crew in crews"
                :key="crew.id"
                type="button"
                class="driver-card"
                :class="{ active: crew.id === selectedCrew.id }"
                @click="selectedCrewId = crew.id"
              >
                <div class="drv-top">
                  <div class="drv-id">
                    <span
                      class="drv-av"
                      :style="avatarStyle(crew.fullName)"
                    >
                      {{ getUserInitials(crew.fullName) }}
                    </span>
                    <div class="drv-names">
                      <div class="drv-name">{{ crew.fullName }}</div>
                      <div class="drv-truck">{{ crew.truckLabel }}</div>
                    </div>
                  </div>
                  <span class="pill" :class="crewStatusClass(crew.status)">
                    {{ t(`driversPage.crewStatus.${crew.status}`) }}
                  </span>
                </div>

                <div class="drv-meta">
                  <span>{{ crew.districtLabel }}</span>
                  <span class="tabular-nums">
                    {{
                      crew.stops.length > 0
                        ? t('driversPage.stopsProgress', { done: completedCount(crew), total: crew.stops.length })
                        : t('driversPage.noRoute')
                    }}
                  </span>
                </div>

                <div v-if="crew.stops.length > 0" class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{ width: `${progressPct(crew)}%` }"
                  />
                </div>
              </button>
            </div>
          </section>

          <!-- Right: Active Crew Route & Stops -->
          <section class="panel">
            <div class="crew-head">
              <div>
                <h2 class="crew-title">
                  {{ selectedCrew.fullName }} · {{ selectedCrew.truckLabel }}
                </h2>
                <div class="crew-sub">
                  {{
                    t('driversPage.zoneAndPhone', {
                      zone: selectedCrew.districtLabel,
                      phone: selectedCrew.phoneNumber || '—'
                    })
                  }}
                </div>
              </div>

              <div class="crew-actions">
                <button
                  type="button"
                  class="btn btn-secondary"
                  @click="handleContact(selectedCrew)"
                >
                  <Phone :size="14" />
                  <span>{{ t('driversPage.contact') }}</span>
                </button>
                <button
                  v-if="canEditRoutes"
                  type="button"
                  class="btn btn-primary"
                  @click="openDetourModal"
                >
                  <Plus :size="15" />
                  <span>{{ t('driversPage.addDetour') }}</span>
                </button>
              </div>
            </div>

            <!-- Route Metrics -->
            <div class="route-metrics">
              <div class="rm-box">
                <div class="rm-lbl">{{ t('driversPage.metrics.progress') }}</div>
                <div class="rm-val tabular-nums">
                  {{
                    selectedCrew.stops.length > 0
                      ? t('driversPage.metrics.stopsSlash', {
                          done: completedCount(selectedCrew),
                          total: selectedCrew.stops.length
                        })
                      : '—'
                  }}
                </div>
              </div>
              <div class="rm-box">
                <div class="rm-lbl">{{ t('driversPage.metrics.distance') }}</div>
                <div class="rm-val tabular-nums">
                  {{
                    selectedCrew.distanceKm > 0
                      ? t('driversPage.metrics.distanceVal', { km: selectedCrew.distanceKm })
                      : '—'
                  }}
                </div>
              </div>
              <div class="rm-box">
                <div class="rm-lbl">{{ t('driversPage.metrics.eta') }}</div>
                <div class="rm-val tabular-nums">{{ formatEta(selectedCrew.etaMinutes) }}</div>
              </div>
            </div>

            <!-- Route Map -->
            <div class="route-map-box">
              <ClientOnly>
                <RouteStopsMap
                  :stops="selectedCrew.stops"
                  :dark="isDark"
                  :empty-text="t('driversPage.mapEmpty')"
                  :default-center="isMockMode ? [-34.80, 141.90] : [43.2389, 76.925]"
                  :default-zoom="isMockMode ? 8 : 12"
                />
              </ClientOnly>
            </div>

            <!-- Stops List -->
            <div>
              <div class="sec-lbl">{{ t('driversPage.stopsTitle') }}</div>
              <div v-if="selectedCrew.stops.length > 0" class="stop-list">
                <div
                  v-for="(stop, idx) in selectedCrew.stops"
                  :key="stop.binId"
                  class="stop-row"
                >
                  <span class="stop-num" :class="stopNumClass(stop)">
                    <Check v-if="stop.status === 'Completed'" :size="13" />
                    <template v-else>{{ idx + 1 }}</template>
                  </span>

                  <div class="stop-info">
                    <div
                      class="stop-addr"
                      :class="{ 'is-done': stop.status === 'Completed' }"
                    >
                      {{ stop.address }}
                    </div>
                    <div class="stop-sub">
                      <span>{{ stop.district }}</span>
                      <span v-if="stop.isManualDetour">
                        · {{ t('driversPage.addedByDispatcher') }}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span class="pill" :class="stopBadge(stop).cls">
                      {{ stopBadge(stop).label }}
                    </span>
                  </div>

                  <div>
                    <button
                      v-if="canEditRoutes && stop.isManualDetour && stop.status !== 'Completed'"
                      type="button"
                      class="btn btn-secondary btn-xs"
                      :disabled="isMutating"
                      @click="handleRemoveDetour(selectedCrew.id, stop.binId)"
                    >
                      {{ t('driversPage.remove') }}
                    </button>
                  </div>
                </div>
              </div>

              <div v-else class="stops-empty">
                {{ t('driversPage.stopsEmpty') }}
              </div>
            </div>
          </section>
        </div>
      </div>
    </Transition>

    <!-- Add Detour Modal -->
    <Transition name="ok-modal">
      <div
        v-if="detourModalOpen"
        class="modal-wrap"
        @click.self="detourModalOpen = false"
      >
        <div class="modal auth-modal-box" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h3 class="modal-title">{{ t('driversPage.modal.title') }}</h3>
            <button
              type="button"
              class="icon-close-btn"
              :aria-label="t('common.close')"
              @click="detourModalOpen = false"
            >
              <X :size="18" />
            </button>
          </div>
          <div class="modal-body">
            <template v-if="availableDetourBins.length > 0">
              <div
                v-for="bin in availableDetourBins"
                :key="bin.id"
                class="detour-pick"
              >
                <div class="detour-info">
                  <div class="detour-addr">{{ bin.address }}</div>
                  <div class="detour-sub">
                    <template v-if="isMockMode">
                      {{ detourBinMeta(bin) }}
                    </template>
                    <template v-else>
                      {{ bin.district }} · {{ t('driversPage.modal.fillLevel', { pct: Math.round(bin.fillLevelPct) }) }}
                    </template>
                  </div>
                </div>
                <button
                  type="button"
                  class="btn btn-primary btn-xs"
                  :disabled="isMutating"
                  @click="handleAddDetour(bin)"
                >
                  {{ t('driversPage.modal.add') }}
                </button>
              </div>
            </template>
            <div v-else class="modal-empty">
              {{ t('driversPage.modal.allIncluded') }}
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { ArrowRight, Check, Navigation, Phone, Plus, X } from 'lucide-vue-next'
import type {
  BinDto,
  DriverCrewDto,
  DriverCrewStatus,
  DriverRouteStopDto
} from '~/api/types'
import { useApi } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'
import { isMilduraMockMode, useMilduraData } from '~/composables/useMilduraData'
import { useTheme } from '~/composables/useTheme'
import { useToast } from '~/composables/useToast'
import { getAvatarTone, getUserInitials } from '~/utils/access'

definePageMeta({
  breadcrumbKeys: ['nav.sections.operations', 'nav.items.drivers']
})

const { t } = useI18n()
const api = useApi()
const { hasAccess } = useAuth()
const { isDark } = useTheme()
const toast = useToast()
const isMockMode = isMilduraMockMode()
const mildura = useMilduraData()

const hasLoaded = ref(false)
const isMutating = ref(false)
const crews = ref<DriverCrewDto[]>([])
const allBins = ref<BinDto[]>([])
const selectedCrewId = ref<string | null>(null)
const detourModalOpen = ref(false)

const canEditRoutes = computed(() => hasAccess('routes', 'edit'))

const selectedCrew = computed(() => {
  if (crews.value.length === 0) return null
  return crews.value.find(c => c.id === selectedCrewId.value) ?? crews.value[0]!
})

const activeCrewsCount = computed(
  () => crews.value.filter(c => c.status === 'OnRoute' || c.status === 'Cleaning').length
)

const availableDetourBins = computed(() => {
  if (!selectedCrew.value) return []
  if (isMockMode) {
    const existingIds = new Set(selectedCrew.value.stops.map(s => s.binId))
    return allBins.value
      .filter(b => !existingIds.has(b.id))
      .sort((a, b) => (mildura.forecastByBinId.value[b.id] ?? -1) - (mildura.forecastByBinId.value[a.id] ?? -1))
  }
  const existingAddresses = new Set(selectedCrew.value.stops.map(s => s.address))
  // Pick the fullest bin per site address not yet on the crew's route
  const byAddr = new Map<string, BinDto>()
  for (const b of allBins.value) {
    if (existingAddresses.has(b.address) || b.status === 'Inactive') continue
    const cur = byAddr.get(b.address)
    if (!cur || b.fillLevelPct > cur.fillLevelPct) {
      byAddr.set(b.address, b)
    }
  }
  return Array.from(byAddr.values())
    .sort((a, b) => b.fillLevelPct - a.fillLevelPct)
    .slice(0, 6)
})

const detourBinMeta = (bin: BinDto) => {
  const state = mildura.bins.value.find(b => b.binId === bin.id)
  if (!state || !state.hasReading) {
    return t('forecastUi.drivers.detourNoReading', { site: bin.address })
  }
  return t('forecastUi.drivers.detourMeta', {
    site: bin.address,
    fill: state.currentFillPct,
    fc: state.forecast24hPct
  })
}

const avatarStyle = (name: string) => {
  const tone = getAvatarTone(name, isDark.value)
  return { background: tone.bg, color: tone.ink }
}

const completedCount = (crew: DriverCrewDto) =>
  crew.stops.filter(s => s.status === 'Completed').length

const progressPct = (crew: DriverCrewDto) =>
  crew.stops.length > 0 ? Math.round((completedCount(crew) / crew.stops.length) * 100) : 0

const crewStatusClass = (status: DriverCrewStatus) => {
  if (status === 'Cleaning') return 'blue'
  if (status === 'OnRoute') return 'green'
  if (status === 'Maintenance') return 'amber'
  return 'muted'
}

const stopNumClass = (stop: DriverRouteStopDto) => {
  if (stop.status === 'Completed') return 'done'
  if (stop.status === 'Cleaning') return 'active'
  if (stop.status === 'Issue' || stop.isManualDetour) return 'detour'
  return ''
}

const stopBadge = (stop: DriverRouteStopDto) => {
  if (stop.status === 'Completed') {
    return { label: t('driversPage.stopStatus.Completed'), cls: 'green' }
  }
  if (stop.status === 'Cleaning') {
    return { label: t('driversPage.stopStatus.Cleaning'), cls: 'blue' }
  }
  if (stop.status === 'Issue') {
    return { label: t('driversPage.stopStatus.Issue'), cls: 'amber' }
  }
  if (stop.isManualDetour) {
    return { label: t('driversPage.stopStatus.Detour'), cls: 'amber' }
  }
  if (isMockMode) {
    return { label: t('forecastUi.status.collect'), cls: 'amber' }
  }
  return { label: `${Math.round(stop.fillLevelPct)}%`, cls: 'danger' }
}

const formatEta = (minutes: number | null) => {
  if (minutes === null || minutes <= 0) return t('driversPage.metrics.waiting')
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h > 0) return t('driversPage.metrics.etaHoursMin', { h, m })
  return t('driversPage.metrics.etaMin', { m })
}

const syncMilduraDrivers = () => {
  crews.value = mildura.milduraCrews.value
  allBins.value = mildura.mapContainers.value.map(c => ({
    ...c,
    address: `${c.id} · ${c.address}`
  }))
  if (!selectedCrewId.value && crews.value.length > 0) {
    selectedCrewId.value = crews.value[0]!.id
  }
  hasLoaded.value = mildura.hasLoaded.value
}

const loadData = async () => {
  if (isMockMode) {
    await mildura.loadMilduraData()
    syncMilduraDrivers()
    return
  }
  const [crewsRes, binsRes] = await Promise.all([
    api.drivers.getCrews(),
    api.bins.getAll()
  ])
  crews.value = crewsRes
  allBins.value = binsRes
  if (!selectedCrewId.value && crewsRes.length > 0) {
    selectedCrewId.value = crewsRes[0]!.id
  }
  hasLoaded.value = true
}

const handleContact = (crew: DriverCrewDto) => {
  toast.push({
    tone: 'green',
    title: t('driversPage.contactToast', { phone: crew.phoneNumber || '—' }),
    autoHideMs: 3200
  })
}

const openDetourModal = () => {
  detourModalOpen.value = true
}

const handleAddDetour = async (bin: BinDto) => {
  if (!selectedCrew.value) return
  isMutating.value = true
  try {
    if (isMockMode) {
      mildura.addMilduraDetour(selectedCrew.value.id, bin.id)
      syncMilduraDrivers()
      detourModalOpen.value = false
      toast.push({
        tone: 'green',
        title: t('driversPage.detourAdded', { address: bin.address }),
        autoHideMs: 3200
      })
      return
    }
    const updated = await api.drivers.addCrewDetour(selectedCrew.value.id, bin.id)
    crews.value = crews.value.map(c => (c.id === updated.id ? updated : c))
    detourModalOpen.value = false
    toast.push({
      tone: 'green',
      title: t('driversPage.detourAdded', { address: bin.address }),
      autoHideMs: 3200
    })
  } finally {
    isMutating.value = false
  }
}

const handleRemoveDetour = async (crewId: string, binId: string) => {
  isMutating.value = true
  try {
    if (isMockMode) {
      mildura.removeMilduraDetour(crewId, binId)
      syncMilduraDrivers()
      toast.push({
        tone: 'green',
        title: t('driversPage.detourRemoved'),
        autoHideMs: 3000
      })
      return
    }
    const updated = await api.drivers.removeCrewDetour(crewId, binId)
    crews.value = crews.value.map(c => (c.id === updated.id ? updated : c))
    toast.push({
      tone: 'green',
      title: t('driversPage.detourRemoved'),
      autoHideMs: 3000
    })
  } finally {
    isMutating.value = false
  }
}

if (isMockMode) {
  watch(
    () => mildura.milduraCrews.value,
    () => {
      if (mildura.hasLoaded.value) {
        syncMilduraDrivers()
      }
    }
  )
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && detourModalOpen.value) {
    detourModalOpen.value = false
  }
}

onMounted(() => {
  if (import.meta.client) {
    document.addEventListener('keydown', handleKeydown)
  }
  void loadData()
})

onUnmounted(() => {
  if (import.meta.client) {
    document.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<style scoped>
.drivers-page-root {
  width: 100%;
}

.page-loader {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 140px);
}

.drivers-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.page-header {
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

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 36px;
  padding: 0 14px;
  border-radius: 9px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  white-space: nowrap;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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

.btn-primary {
  background: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
}

.btn-primary:hover:not(:disabled) {
  background: var(--btn-primary-hover);
}

.btn-xs {
  height: 30px;
  padding: 0 10px;
  font-size: 12px;
}

/* Split Layout */
.split {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.panel {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.panel-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.panel-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-1);
}

/* Driver Cards */
.driver-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.driver-card {
  width: 100%;
  text-align: left;
  font-family: inherit;
  padding: 13px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 9px;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.driver-card:hover {
  border-color: var(--border-strong);
}

.driver-card.active {
  border-color: var(--green);
  background: var(--badge-green-bg);
}

.drv-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.drv-id {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.drv-av {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.drv-names {
  min-width: 0;
}

.drv-name {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text-1);
}

.drv-truck {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 1px;
}

.drv-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--text-3);
}

.bar-track {
  height: 6px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--green);
  transition: width 0.25s ease;
}

.pill {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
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

/* Right Crew Details */
.crew-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.crew-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--text-1);
}

.crew-sub {
  font-size: 12.5px;
  color: var(--text-3);
  margin-top: 3px;
}

.crew-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.route-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.rm-box {
  padding: 11px 13px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.rm-lbl {
  font-size: 11.5px;
  color: var(--text-3);
}

.rm-val {
  font-size: 17px;
  font-weight: 700;
  color: var(--text-1);
  margin-top: 2px;
}

.route-map-box {
  height: 230px;
  width: 100%;
}

.sec-lbl {
  font-size: 11.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-3);
  margin-bottom: 8px;
}

.stop-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stop-row {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.stop-num {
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

.stop-num.done {
  background: var(--green);
  border-color: var(--green);
  color: #092106;
}

.stop-num.active {
  background: var(--blue);
  border-color: var(--blue);
  color: #ffffff;
}

.stop-num.detour {
  background: var(--amber);
  border-color: var(--amber);
  color: #2d1800;
}

.stop-info {
  min-width: 0;
}

.stop-addr {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text-1);
}

.stop-addr.is-done {
  text-decoration: line-through;
  color: var(--text-3);
}

.stop-sub {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

.stops-empty {
  padding: 24px;
  text-align: center;
  border: 1px dashed var(--border-strong);
  border-radius: 10px;
  color: var(--text-3);
  font-size: 13px;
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
  max-width: 460px;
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
  gap: 10px;
  max-height: 70vh;
  overflow-y: auto;
}

.detour-pick {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.detour-info {
  min-width: 0;
}

.detour-addr {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text-1);
}

.detour-sub {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

.modal-empty {
  text-align: center;
  padding: 18px;
  color: var(--text-3);
  font-size: 13px;
}

@media (max-width: 1050px) {
  .split {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .route-metrics {
    grid-template-columns: 1fr;
  }
}
</style>
