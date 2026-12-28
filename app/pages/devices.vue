<template>
  <div class="devices-page-root">
    <Transition name="ok-fade" mode="out-in">
      <div v-if="!hasLoaded" key="devices-loading" class="page-loader">
        <AppLoader size="md" />
      </div>

      <div v-else key="devices-ready" class="devices-page">
        <!-- Page Header -->
        <div class="page-header">
          <div>
            <h1 class="page-title">{{ t('devicesPage.title') }}</h1>
            <p class="page-subtitle">
              {{ t('devicesPage.subtitle', { count: totalFleetCount }) }}
            </p>
          </div>

          <div class="header-actions">
            <button
              type="button"
              class="btn btn-secondary"
              @click="handlePrintLabels"
            >
              <Printer :size="15" />
              <span>{{ t('devicesPage.printLabels') }}</span>
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="isCheckingAll"
              @click="handleCheckAll"
            >
              <Radio :size="15" :class="{ 'is-spinning': isCheckingAll }" />
              <span>{{ t('devicesPage.checkAll') }}</span>
            </button>
          </div>
        </div>

        <!-- Toolbar -->
        <div class="toolbar">
          <div class="search-box">
            <Search :size="15" class="search-ico" />
            <input
              v-model="searchQuery"
              type="text"
              class="search-input"
              :placeholder="t('devicesPage.searchPlaceholder')"
              @input="onFilterChange"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="search-clear"
              :aria-label="t('common.close')"
              @click="searchQuery = ''; onFilterChange()"
            >
              <X :size="14" />
            </button>
          </div>

          <div class="quick-pills">
            <button
              type="button"
              class="q-pill"
              :class="{ active: filterMode === 'all' }"
              @click="setFilter('all')"
            >
              {{ t('devicesPage.filters.all', { count: totalFleetCount }) }}
            </button>
            <button
              type="button"
              class="q-pill"
              :class="{ active: filterMode === 'offline' }"
              @click="setFilter('offline')"
            >
              <span class="q-dot is-danger" />
              <span>{{ t('devicesPage.filters.offline', { count: counts.offline }) }}</span>
            </button>
            <button
              type="button"
              class="q-pill"
              :class="{ active: filterMode === 'low' }"
              @click="setFilter('low')"
            >
              <span class="q-dot is-amber" />
              <span>{{ t('devicesPage.filters.low', { count: counts.low }) }}</span>
            </button>
            <button
              type="button"
              class="q-pill"
              :class="{ active: filterMode === 'free' }"
              @click="setFilter('free')"
            >
              <span class="q-dot is-blue" />
              <span>{{ t('devicesPage.filters.free', { count: counts.free }) }}</span>
            </button>
          </div>
        </div>

        <!-- Hardware Passport Cards Grid -->
        <div v-if="devices.length > 0" class="cards-grid">
          <div
            v-for="dev in devices"
            :key="dev.id"
            class="dev-card"
            :class="[cardStateClass(dev), { selected: selectedDevice?.id === dev.id }]"
            role="button"
            tabindex="0"
            @click="openDrawer(dev)"
            @keydown.enter.prevent="openDrawer(dev)"
          >
            <div class="dc-top">
              <div class="dc-id">
                <span class="status-dot" :class="dev.isOnline ? 'online' : 'offline'" />
                <span class="barcode-title">{{ dev.barcode }}</span>
              </div>

              <div class="dc-vitals">
                <span class="batt-wrap tabular-nums">
                  <span class="batt-shell">
                    <span
                      class="batt-fill"
                      :style="{ width: `${dev.batteryPct}%`, background: battColor(dev.batteryPct) }"
                    />
                  </span>
                  <strong :style="{ color: dev.batteryPct <= 25 ? 'var(--danger)' : 'var(--text-1)' }">
                    {{ dev.batteryPct }}%
                  </strong>
                </span>

                <span
                  v-if="dev.isOnline"
                  class="sig-bars"
                  :title="t('devicesPage.signalTooltip', { lvl: dev.signalBars })"
                >
                  <span
                    v-for="(px, idx) in SIGNAL_HEIGHTS"
                    :key="idx"
                    class="sig-bar"
                    :class="idx < dev.signalBars ? (dev.signalBars <= 2 ? 'warn' : 'on') : ''"
                    :style="{ height: `${px}px` }"
                  />
                </span>
                <span v-else class="pill danger">{{ t('devicesPage.offline') }}</span>
              </div>
            </div>

            <!-- 1:1 Paired Bin Inset -->
            <div v-if="dev.binAddress" class="dc-bin">
              <div class="dc-bin-text">
                <div class="dc-bin-addr">{{ dev.binAddress }}</div>
                <div class="dc-bin-sub">{{ dev.binPositionLabel }}</div>
              </div>
              <span
                v-if="dev.binFillLevelPct !== null"
                class="fill-dot"
                :style="{ background: fillDotColor(dev.binFillLevelPct) }"
                :title="t('devicesPage.fillTooltip', { pct: Math.round(dev.binFillLevelPct) })"
              />
            </div>

            <div v-else class="dc-bin free">
              <div class="dc-bin-text">
                <div class="dc-bin-addr">{{ t('devicesPage.freeTitle') }}</div>
                <div class="dc-bin-sub">{{ t('devicesPage.freeSub') }}</div>
              </div>
            </div>

            <!-- Hardware Capabilities Footer -->
            <div class="dc-foot">
              <div class="cap-pills">
                <span class="cap-chip chip-cpu">{{ dev.controller }}</span>
                <span v-for="tag in dev.tags" :key="tag" class="cap-chip">{{ tag }}</span>
              </div>
              <span class="dc-seen">{{ formatLastSeen(dev.lastSeenAt) }}</span>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="empty-card">
          <Cpu :size="26" class="empty-ico" />
          <div class="empty-title">{{ t('devicesPage.emptyTitle') }}</div>
          <p class="empty-desc">{{ t('devicesPage.emptyDesc') }}</p>
        </div>

        <!-- Pagination -->
        <div v-if="filteredTotal > 0" class="pagination-bar">
          <div class="tabular-nums">
            {{ t('devicesPage.pagination.shown', { from: shownFrom, to: shownTo, total: filteredTotal }) }}
          </div>
          <div class="pg-controls">
            <select
              v-model.number="pageSize"
              class="select-ctrl select-sm"
              @change="onFilterChange"
            >
              <option :value="6">{{ t('devicesPage.pagination.perPage', { count: 6 }) }}</option>
              <option :value="9">{{ t('devicesPage.pagination.perPage', { count: 9 }) }}</option>
              <option :value="12">{{ t('devicesPage.pagination.perPage', { count: 12 }) }}</option>
            </select>
            <button
              type="button"
              class="pg-btn"
              :disabled="page <= 1"
              @click="goToPage(page - 1)"
            >
              <ChevronLeft :size="15" />
            </button>
            <button
              v-for="p in pagesAvailable"
              :key="p"
              type="button"
              class="pg-btn tabular-nums"
              :class="{ active: p === page }"
              @click="goToPage(p)"
            >
              {{ p }}
            </button>
            <button
              type="button"
              class="pg-btn"
              :disabled="page >= pagesAvailable"
              @click="goToPage(page + 1)"
            >
              <ChevronRight :size="15" />
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Slide-over Device Inspector Drawer -->
    <Transition name="ok-fade">
      <div v-if="selectedDevice" class="drawer-backdrop" @click="closeDrawer" />
    </Transition>

    <Transition name="drawer-slide">
      <aside v-if="selectedDevice" class="drawer" role="dialog" aria-modal="true">
        <div class="drawer-head">
          <div>
            <h3 class="drawer-barcode">{{ selectedDevice.barcode }}</h3>
            <p class="drawer-sub">
              {{
                selectedDevice.isOnline
                  ? t('devicesPage.drawer.onlineStatus', { ago: formatLastSeen(selectedDevice.lastSeenAt) })
                  : t('devicesPage.drawer.offlineStatus', { ago: formatLastSeen(selectedDevice.lastSeenAt) })
              }}
            </p>
          </div>
          <button
            type="button"
            class="icon-close-btn"
            :aria-label="t('common.close')"
            @click="closeDrawer"
          >
            <X :size="18" />
          </button>
        </div>

        <div class="drawer-body">
          <!-- Barcode Sticker -->
          <div class="barcode-sticker">
            <svg
              :viewBox="`0 0 ${barcodeBars.width} 44`"
              width="210"
              height="44"
              aria-hidden="true"
            >
              <rect
                v-for="(bar, idx) in barcodeBars.rects"
                :key="idx"
                :x="bar.x"
                y="0"
                :width="bar.w"
                height="44"
                fill="#111827"
              />
            </svg>
            <div class="barcode-digits">{{ selectedDevice.barcode }}</div>
            <button
              type="button"
              class="sticker-print-btn"
              @click="handlePrintSingleBarcode(selectedDevice.barcode)"
            >
              <Printer :size="13" />
              <span>{{ t('devicesPage.drawer.printBarcode') }}</span>
            </button>
          </div>

          <!-- Battery & Signal -->
          <div class="health-hero">
            <div class="health-box">
              <span class="health-lbl">{{ t('devicesPage.drawer.battery') }}</span>
              <div class="batt-wrap tabular-nums">
                <span class="batt-shell">
                  <span
                    class="batt-fill"
                    :style="{
                      width: `${selectedDevice.batteryPct}%`,
                      background: battColor(selectedDevice.batteryPct)
                    }"
                  />
                </span>
                <strong
                  class="health-val"
                  :style="{ color: battColor(selectedDevice.batteryPct) }"
                >
                  {{ selectedDevice.batteryPct }}%
                </strong>
              </div>
            </div>

            <div class="health-box">
              <span class="health-lbl">{{ t('devicesPage.drawer.signal') }}</span>
              <div class="sig-detail">
                <template v-if="selectedDevice.isOnline">
                  <span class="sig-bars">
                    <span
                      v-for="(px, idx) in SIGNAL_HEIGHTS"
                      :key="idx"
                      class="sig-bar"
                      :class="idx < selectedDevice.signalBars ? (selectedDevice.signalBars <= 2 ? 'warn' : 'on') : ''"
                      :style="{ height: `${px}px` }"
                    />
                  </span>
                  <strong>
                    {{
                      selectedDevice.signalBars >= 3
                        ? t('devicesPage.drawer.signalGood')
                        : t('devicesPage.drawer.signalWeak')
                    }}
                  </strong>
                </template>
                <span v-else class="pill danger">{{ t('devicesPage.drawer.noSignal') }}</span>
              </div>
            </div>
          </div>

          <!-- 1:1 Linked Container -->
          <div>
            <div class="sec-lbl">{{ t('devicesPage.drawer.linkedSection') }}</div>
            <div class="link-card">
              <template v-if="selectedDevice.binAddress">
                <div class="link-top">
                  <div class="link-text">
                    <div class="link-addr">
                      {{ selectedDevice.binAddress }} · {{ selectedDevice.binPositionLabel }}
                    </div>
                    <div v-if="selectedDevice.binFillLevelPct !== null" class="link-sub">
                      {{ t('devicesPage.drawer.binFill', { pct: Math.round(selectedDevice.binFillLevelPct) }) }}
                    </div>
                  </div>
                  <NuxtLink
                    :to="{ path: '/bins', query: selectedDevice.binId ? { binId: selectedDevice.binId } : undefined }"
                    class="btn btn-secondary btn-xs"
                  >
                    <span>{{ t('devicesPage.drawer.openBin') }}</span>
                    <ArrowRight :size="13" />
                  </NuxtLink>
                </div>
                <button
                  v-if="canEditDevices"
                  type="button"
                  class="btn btn-secondary btn-sm-full"
                  :disabled="isMutating"
                  @click="handleUnbind(selectedDevice)"
                >
                  {{ t('devicesPage.drawer.unbind') }}
                </button>
              </template>

              <template v-else>
                <div class="link-sub">{{ t('devicesPage.drawer.freePrompt') }}</div>
                <select
                  v-model="bindTargetBinId"
                  class="select-ctrl select-full"
                  :disabled="!canEditDevices || isMutating"
                  @change="handleBind(selectedDevice)"
                >
                  <option value="">{{ t('devicesPage.drawer.selectFreeBin') }}</option>
                  <option
                    v-for="opt in unboundBins"
                    :key="opt.binId"
                    :value="opt.binId"
                  >
                    {{ opt.address }} · {{ opt.positionLabel }}
                  </option>
                </select>
              </template>
            </div>
          </div>

          <!-- Hardware Capabilities -->
          <div>
            <div class="sec-lbl">{{ t('devicesPage.drawer.capabilitiesSection') }}</div>
            <div class="cap-list">
              <div
                v-for="cap in selectedDevice.capabilities"
                :key="`${cap.category}-${cap.value}`"
                class="cap-item"
              >
                <span class="cap-cat">{{ cap.category }}</span>
                <span class="cap-val">{{ cap.value }}</span>
              </div>
            </div>
          </div>

          <!-- Maintenance Actions -->
          <div>
            <div class="sec-lbl">{{ t('devicesPage.drawer.maintenanceSection') }}</div>
            <div class="maint-actions">
              <button
                type="button"
                class="btn btn-secondary btn-sm-full"
                :disabled="isMutating"
                @click="handlePing(selectedDevice)"
              >
                <Radio :size="14" />
                <span>{{ t('devicesPage.drawer.requestReading') }}</span>
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm-full"
                :disabled="isMutating"
                @click="handleMaintenanceTicket(selectedDevice)"
              >
                <Wrench :size="14" />
                <span>{{ t('devicesPage.drawer.reportTech') }}</span>
              </button>
            </div>
          </div>
        </div>
      </aside>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Printer,
  Radio,
  Search,
  Wrench,
  X
} from 'lucide-vue-next'
import type { DeviceDto, DeviceFilterMode, UnboundBinOptionDto } from '~/api/types'
import { useApi } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'
import { isMilduraMockMode, useMilduraData } from '~/composables/useMilduraData'
import { useToast } from '~/composables/useToast'

definePageMeta({
  breadcrumbKeys: ['nav.sections.operations', 'nav.items.devices']
})

const SIGNAL_HEIGHTS = [4, 7, 10, 13]

const { t } = useI18n()
const route = useRoute()
const api = useApi()
const { hasAccess } = useAuth()
const toast = useToast()
const isMockMode = isMilduraMockMode()
const mildura = useMilduraData()

const hasLoaded = ref(false)
const isCheckingAll = ref(false)
const isMutating = ref(false)

const devices = ref<DeviceDto[]>([])
const allFleetDevices = ref<DeviceDto[]>([])
const unboundBins = ref<UnboundBinOptionDto[]>([])

const searchQuery = ref('')
const filterMode = ref<DeviceFilterMode>('all')
const page = ref(1)
const pageSize = ref(6)
const pagesAvailable = ref(1)

const selectedDevice = ref<DeviceDto | null>(null)
const bindTargetBinId = ref('')

const canEditDevices = computed(() => hasAccess('devices', 'edit'))

const totalFleetCount = computed(() => allFleetDevices.value.length)
const counts = computed(() => ({
  offline: allFleetDevices.value.filter(d => !d.isOnline).length,
  low: allFleetDevices.value.filter(d => d.batteryPct <= 25).length,
  free: allFleetDevices.value.filter(d => d.binId === null).length
}))

const filteredTotal = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return allFleetDevices.value.filter(d => {
    if (q) {
      const hit =
        d.barcode.toLowerCase().includes(q) ||
        d.controller.toLowerCase().includes(q) ||
        (d.binAddress && d.binAddress.toLowerCase().includes(q))
      if (!hit) return false
    }
    if (filterMode.value === 'offline' && d.isOnline) return false
    if (filterMode.value === 'low' && d.batteryPct > 25) return false
    if (filterMode.value === 'free' && d.binId !== null) return false
    return true
  }).length
})

const shownFrom = computed(() =>
  filteredTotal.value === 0 ? 0 : (page.value - 1) * pageSize.value + 1
)
const shownTo = computed(() =>
  Math.min(filteredTotal.value, (page.value - 1) * pageSize.value + devices.value.length)
)

const barcodeBars = computed(() => {
  const code = selectedDevice.value?.barcode ?? ''
  let x = 4
  const rects: Array<{ x: number; w: number }> = []
  for (let i = 0; i < code.length; i++) {
    const digit = code.charCodeAt(i) % 7
    const pattern = [2, 1 + (digit % 3), 1, 2 + (digit % 2), 1]
    pattern.forEach((w, idx) => {
      if (idx % 2 === 0) {
        rects.push({ x, w: w * 1.8 })
      }
      x += w * 1.8 + 1.4
    })
  }
  return { width: Math.ceil(x + 4), rects }
})

const battColor = (pct: number) =>
  pct <= 25 ? 'var(--danger)' : pct <= 50 ? 'var(--amber)' : 'var(--green)'

const fillDotColor = (pct: number) =>
  pct >= 85 ? 'var(--danger)' : pct >= 65 ? 'var(--amber)' : 'var(--green)'

const cardStateClass = (d: DeviceDto) => {
  if (!d.isOnline) return 'state-offline'
  if (d.batteryPct <= 25) return 'state-warn'
  if (!d.binAddress) return 'state-free'
  return 'state-ok'
}

const formatLastSeen = (iso: string) => {
  const refNow = isMockMode && mildura.currentFrameAt.value
    ? new Date(mildura.currentFrameAt.value).getTime()
    : Date.now()
  const diffMs = Math.max(0, refNow - new Date(iso).getTime())
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return t('devicesPage.timeAgo.justNow')
  if (mins < 60) return t('devicesPage.timeAgo.minutes', { count: mins })
  const hours = Math.floor(mins / 60)
  if (hours < 24) return t('devicesPage.timeAgo.hours', { count: hours })
  const days = Math.floor(hours / 24)
  return t('forecastUi.devices.daysHoursAgo', { d: days, h: hours % 24 })
}

const syncMilduraDevices = () => {
  const list = mildura.milduraDevices.value
  allFleetDevices.value = list
  unboundBins.value = mildura.milduraUnboundBins.value

  const q = searchQuery.value.trim().toLowerCase()
  const filtered = list.filter(d => {
    if (q) {
      const hit =
        d.barcode.toLowerCase().includes(q) ||
        d.controller.toLowerCase().includes(q) ||
        (d.binAddress && d.binAddress.toLowerCase().includes(q))
      if (!hit) return false
    }
    if (filterMode.value === 'offline' && d.isOnline) return false
    if (filterMode.value === 'low' && d.batteryPct > 25) return false
    if (filterMode.value === 'free' && d.binId !== null) return false
    return true
  })

  pagesAvailable.value = Math.max(1, Math.ceil(filtered.length / pageSize.value))
  const safePage = Math.min(page.value, pagesAvailable.value)
  page.value = safePage
  const start = (safePage - 1) * pageSize.value
  devices.value = filtered.slice(start, start + pageSize.value)

  if (selectedDevice.value) {
    selectedDevice.value = list.find(d => d.id === selectedDevice.value?.id) ?? null
  }
  hasLoaded.value = mildura.hasLoaded.value
}

const loadDevices = async () => {
  if (isMockMode) {
    await mildura.loadMilduraData()
    syncMilduraDevices()
    return
  }
  const [pagedRes, fleetRes] = await Promise.all([
    api.devices.getDevices({
      search: searchQuery.value.trim() || undefined,
      filter: filterMode.value,
      page: page.value,
      pageSize: pageSize.value
    }),
    api.devices.getDevices({ page: 1, pageSize: 200 })
  ])
  devices.value = pagedRes.items
  pagesAvailable.value = pagedRes.pagesAvailable
  allFleetDevices.value = fleetRes.items

  if (selectedDevice.value) {
    selectedDevice.value =
      allFleetDevices.value.find(d => d.id === selectedDevice.value?.id) ?? null
  }
  hasLoaded.value = true
}

const onFilterChange = () => {
  page.value = 1
  void loadDevices()
}

const setFilter = (mode: DeviceFilterMode) => {
  filterMode.value = mode
  page.value = 1
  void loadDevices()
}

const goToPage = (nextPage: number) => {
  if (nextPage < 1 || nextPage > pagesAvailable.value) return
  page.value = nextPage
  void loadDevices()
}

const openDrawer = async (dev: DeviceDto) => {
  selectedDevice.value = dev
  bindTargetBinId.value = ''
  if (!dev.binAddress) {
    if (isMockMode) {
      unboundBins.value = mildura.milduraUnboundBins.value
      return
    }
    try {
      unboundBins.value = await api.devices.getUnboundBins()
    } catch {
      unboundBins.value = []
    }
  }
}

const closeDrawer = () => {
  selectedDevice.value = null
}

const handleUnbind = async (dev: DeviceDto) => {
  isMutating.value = true
  try {
    if (isMockMode) {
      const updated = mildura.unbindMilduraDevice(dev.id)
      selectedDevice.value = updated
      syncMilduraDevices()
      toast.push({
        tone: 'green',
        title: t('devicesPage.drawer.unboundToast', { code: dev.barcode }),
        autoHideMs: 3200
      })
      return
    }
    const updated = await api.devices.unbindFromBin(dev.id)
    selectedDevice.value = updated
    unboundBins.value = await api.devices.getUnboundBins()
    await loadDevices()
    toast.push({
      tone: 'green',
      title: t('devicesPage.drawer.unboundToast', { code: dev.barcode }),
      autoHideMs: 3200
    })
  } finally {
    isMutating.value = false
  }
}

const handleBind = async (dev: DeviceDto) => {
  if (!bindTargetBinId.value) return
  isMutating.value = true
  try {
    if (isMockMode) {
      const updated = mildura.bindMilduraDevice(dev.id, bindTargetBinId.value)
      selectedDevice.value = updated
      bindTargetBinId.value = ''
      syncMilduraDevices()
      toast.push({
        tone: 'green',
        title: t('devicesPage.drawer.boundToast', {
          code: dev.barcode,
          addr: updated?.binAddress ?? ''
        }),
        autoHideMs: 3200
      })
      return
    }
    const updated = await api.devices.bindToBin(dev.id, bindTargetBinId.value)
    selectedDevice.value = updated
    bindTargetBinId.value = ''
    await loadDevices()
    toast.push({
      tone: 'green',
      title: t('devicesPage.drawer.boundToast', {
        code: dev.barcode,
        addr: updated.binAddress ?? ''
      }),
      autoHideMs: 3200
    })
  } finally {
    isMutating.value = false
  }
}

const handlePing = async (dev: DeviceDto) => {
  isMutating.value = true
  try {
    if (isMockMode) {
      const updated = mildura.pingMilduraDevice(dev.id)
      selectedDevice.value = updated
      syncMilduraDevices()
      toast.push({
        tone: 'green',
        title: t('devicesPage.drawer.pingSuccess', { code: dev.barcode }),
        autoHideMs: 3000
      })
      return
    }
    const updated = await api.devices.requestReading(dev.id)
    selectedDevice.value = updated
    await loadDevices()
    toast.push({
      tone: 'green',
      title: t('devicesPage.drawer.pingSuccess', { code: dev.barcode }),
      autoHideMs: 3000
    })
  } finally {
    isMutating.value = false
  }
}

const handleMaintenanceTicket = async (dev: DeviceDto) => {
  isMutating.value = true
  try {
    if (!isMockMode) {
      await api.devices.reportMaintenance(dev.id)
    }
    toast.push({
      tone: 'green',
      title: t('devicesPage.drawer.techSuccess', { code: dev.barcode }),
      autoHideMs: 3200
    })
  } finally {
    isMutating.value = false
  }
}

const handlePrintLabels = () => {
  toast.push({
    tone: 'green',
    title: t('devicesPage.printLabelsToast'),
    autoHideMs: 3000
  })
}

const handlePrintSingleBarcode = (code: string) => {
  toast.push({
    tone: 'green',
    title: t('devicesPage.drawer.printBarcodeToast', { code }),
    autoHideMs: 3000
  })
}

const handleCheckAll = async () => {
  isCheckingAll.value = true
  try {
    await loadDevices()
    toast.push({
      tone: 'green',
      title: t('devicesPage.checkAllToast'),
      autoHideMs: 3000
    })
  } finally {
    isCheckingAll.value = false
  }
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && selectedDevice.value) {
    closeDrawer()
  }
}

if (isMockMode) {
  watch(
    () => mildura.milduraDevices.value,
    () => {
      if (mildura.hasLoaded.value) {
        syncMilduraDevices()
      }
    }
  )
}

onMounted(async () => {
  if (import.meta.client) {
    document.addEventListener('keydown', handleKeydown)
  }
  if (typeof route.query.search === 'string' && route.query.search) {
    searchQuery.value = route.query.search
  }
  await loadDevices()
  if (searchQuery.value && devices.value.length === 1) {
    void openDrawer(devices.value[0]!)
  }
})

onUnmounted(() => {
  if (import.meta.client) {
    document.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<style scoped>
.devices-page-root {
  width: 100%;
}

.page-loader {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 140px);
}

.devices-page {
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

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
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
  border-color: transparent;
}

.btn-primary:hover:not(:disabled) {
  background: var(--btn-primary-hover);
}

.btn-xs {
  height: 30px;
  padding: 0 10px;
  font-size: 12px;
}

.btn-sm-full {
  width: 100%;
  height: 34px;
  font-size: 12.5px;
}

.is-spinning {
  animation: okSpin 0.9s linear infinite;
}

/* Toolbar */
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.search-box {
  flex: 1;
  min-width: 240px;
  position: relative;
  display: flex;
  align-items: center;
}

.search-ico {
  position: absolute;
  left: 11px;
  color: var(--text-4);
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 36px;
  padding: 0 32px 0 34px;
  border-radius: 9px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13px;
  outline: none;
}

.search-input:focus {
  border-color: var(--green);
}

.search-clear {
  position: absolute;
  right: 8px;
  border: none;
  background: transparent;
  color: var(--text-3);
  cursor: pointer;
  display: inline-flex;
  padding: 4px;
  border-radius: 6px;
}

.search-clear:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.quick-pills {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.q-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-2);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.q-pill.active {
  border-color: var(--green);
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
}

.q-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
}

.q-dot.is-danger {
  background: var(--danger);
}

.q-dot.is-amber {
  background: var(--amber);
}

.q-dot.is-blue {
  background: var(--blue);
}

/* Cards Grid */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.dev-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 16px 17px 14px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
}

.dev-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3.5px;
}

.dev-card.state-offline::before {
  background: var(--danger);
}

.dev-card.state-warn::before {
  background: var(--amber);
}

.dev-card.state-ok::before {
  background: var(--green);
}

.dev-card.state-free::before {
  background: var(--blue);
}

.dev-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
}

.dev-card.selected {
  border-color: var(--blue);
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.22);
}

.dc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.dc-id {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.status-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex: none;
}

.status-dot.online {
  background: var(--green);
  box-shadow: 0 0 0 3px rgba(76, 209, 55, 0.2);
}

.status-dot.offline {
  background: var(--danger);
  box-shadow: 0 0 0 3px rgba(224, 79, 64, 0.22);
}

.barcode-title {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--text-1);
  white-space: nowrap;
}

.dc-vitals {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex: none;
}

.batt-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
}

.batt-shell {
  width: 26px;
  height: 13px;
  border: 1.5px solid var(--text-3);
  border-radius: 3px;
  padding: 1.5px;
  position: relative;
  display: inline-flex;
}

.batt-shell::after {
  content: '';
  position: absolute;
  right: -3.5px;
  top: 3px;
  width: 2px;
  height: 4.5px;
  background: var(--text-3);
  border-radius: 0 1px 1px 0;
}

.batt-fill {
  height: 100%;
  border-radius: 1px;
}

.sig-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 13px;
}

.sig-bar {
  width: 3px;
  border-radius: 1px;
  background: var(--border-strong);
}

.sig-bar.on {
  background: var(--green);
}

.sig-bar.warn {
  background: var(--amber);
}

.dc-bin {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.dc-bin.free {
  background: var(--badge-blue-bg);
  border-color: transparent;
}

.dc-bin-text {
  min-width: 0;
}

.dc-bin-addr {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dc-bin-sub {
  font-size: 11.5px;
  color: var(--text-3);
  margin-top: 1px;
}

.dc-bin.free .dc-bin-addr,
.dc-bin.free .dc-bin-sub {
  color: var(--badge-blue-ink);
}

.fill-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex: none;
}

.dc-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 2px;
}

.cap-pills {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.cap-chip {
  font-size: 11px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  color: var(--text-3);
  white-space: nowrap;
}

.cap-chip.chip-cpu {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: var(--text-2);
  font-weight: 600;
}

.dc-seen {
  font-size: 11.5px;
  color: var(--text-4);
  white-space: nowrap;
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

.pill.danger {
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

/* Empty & Pagination */
.empty-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 44px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.empty-ico {
  color: var(--text-4);
}

.empty-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-1);
}

.empty-desc {
  margin: 0;
  font-size: 13px;
  color: var(--text-3);
}

.pagination-bar {
  margin-top: 4px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--text-3);
}

.pg-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.select-ctrl {
  height: 36px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
}

.select-sm {
  height: 32px;
  font-size: 12px;
}

.select-full {
  width: 100%;
}

.pg-btn {
  min-width: 32px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-2);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.pg-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-1);
}

.pg-btn.active {
  background: var(--bg-nav-active);
  color: var(--text-nav-active);
  border-color: transparent;
}

.pg-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Drawer */
.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.34);
  z-index: 80;
}

.drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 410px;
  max-width: 94vw;
  background: var(--bg-surface);
  border-left: 1px solid var(--border);
  box-shadow: var(--shadow-pop);
  z-index: 90;
  display: flex;
  flex-direction: column;
}

.drawer-slide-enter-active,
.drawer-slide-leave-active {
  transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.drawer-slide-enter-from,
.drawer-slide-leave-to {
  transform: translateX(100%);
}

.drawer-head {
  padding: 18px 20px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.drawer-barcode {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--text-1);
}

.drawer-sub {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--text-3);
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

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sec-lbl {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-3);
  margin-bottom: 8px;
}

.barcode-sticker {
  background: #ffffff;
  color: #111827;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  padding: 14px 16px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.barcode-digits {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #111827;
}

.sticker-print-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 29px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #111827;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 2px;
}

.sticker-print-btn:hover {
  background: #e2e8f0;
}

.health-hero {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.health-box {
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.health-lbl {
  font-size: 11.5px;
  color: var(--text-3);
}

.health-val {
  font-size: 16px;
}

.sig-detail {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  color: var(--text-1);
}

.link-card {
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.link-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.link-text {
  min-width: 0;
}

.link-addr {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text-1);
}

.link-sub {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

.cap-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cap-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 11px;
  border-radius: 8px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  font-size: 12.5px;
}

.cap-cat {
  color: var(--text-3);
}

.cap-val {
  font-weight: 600;
  color: var(--text-1);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
}

.maint-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

@media (max-width: 1140px) {
  .cards-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .cards-grid {
    grid-template-columns: 1fr;
  }
}
</style>
