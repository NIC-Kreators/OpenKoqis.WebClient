<template>
  <div class="home-page-root">
    <Transition name="ok-fade" mode="out-in">
      <div v-if="!hasLoaded" key="dashboard-loading" class="home-loader">
        <AppLoader size="md" />
      </div>

      <div v-else key="dashboard-ready" class="home-page">
    <!-- Page Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('dashboard.title') }}</h1>
        <p class="page-subtitle">{{ t('dashboard.subtitle') }}</p>
      </div>

      <button
        type="button"
        class="btn btn-secondary"
        :disabled="isLoading"
        @click="loadDashboardData()"
      >
        <RefreshCw :size="15" :class="{ 'is-spinning': isLoading }" />
        <span>{{ isLoading ? t('dashboard.refreshing') : t('dashboard.refresh') }}</span>
      </button>
    </div>

    <!-- KPI Summary Strip (4 clean cards, no Cleaning card) -->
    <section class="kpi-grid" :aria-label="t('dashboard.kpiAria')">
      <div class="kpi-card">
        <div class="kpi-label">{{ t('dashboard.kpiTotal') }}</div>
        <div class="kpi-value tabular-nums">{{ totalContainers }}</div>
        <div class="kpi-hint">{{ t('dashboard.kpiTotalHint') }}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">
          <span class="dot dot-danger" />
          <span>{{ t('dashboard.kpiCritical') }}</span>
        </div>
        <div class="kpi-value tabular-nums">{{ criticalCount }}</div>
        <div class="kpi-hint">{{ t('dashboard.kpiCriticalHint') }}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">
          <span class="dot dot-amber" />
          <span>{{ t('dashboard.kpiWarning') }}</span>
        </div>
        <div class="kpi-value tabular-nums">{{ warningCount }}</div>
        <div class="kpi-hint">{{ t('dashboard.kpiWarningHint') }}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">
          <span class="dot dot-green" />
          <span>{{ t('dashboard.kpiNormal') }}</span>
        </div>
        <div class="kpi-value tabular-nums">{{ normalCount }}</div>
        <div class="kpi-hint">{{ t('dashboard.kpiNormalHint') }}</div>
      </div>
    </section>

    <!-- Main Overview: Map + Contextual Panel -->
    <section class="overview-split">
      <div class="map-pane">
        <ClientOnly>
          <AlmatyMap
            :containers="containers"
            :selected-bin="selectedBin"
            :dark="isDark"
            @select="selectBin"
          />
          <template #fallback>
            <div class="map-fallback">{{ t('dashboard.mapLoading') }}</div>
          </template>
        </ClientOnly>
      </div>

      <aside class="side-card">
        <Transition name="ok-slide-up" mode="out-in">
          <!-- Selected Container Inspector (no cleaning controls, no tech identifiers) -->
          <div v-if="selectedBin" :key="`bin-${selectedBin.id}`" class="side-card-inner">
            <div class="side-card-head">
              <button
                type="button"
                class="back-btn"
                @click="selectedBinId = null"
              >
                <ArrowLeft :size="15" />
                <span>{{ t('dashboard.backToList') }}</span>
              </button>

              <span class="fill-badge" :class="getFillTone(selectedBin.fillLevelPct)">
                {{ getFillStatusText(selectedBin.fillLevelPct) }}
              </span>
            </div>

            <div class="inspector-body">
              <div>
                <h2 class="inspector-address">{{ selectedBin.address }}</h2>
                <p class="inspector-district">{{ selectedBin.district }}</p>
              </div>

              <div class="fill-meter-box">
                <div class="fill-meter-row">
                  <span class="fill-meter-pct tabular-nums">{{ selectedBin.fillLevelPct }}%</span>
                  <span class="fill-meter-caption">{{ t('dashboard.fillLevel') }}</span>
                </div>
                <div class="fill-track">
                  <div
                    class="fill-bar"
                    :class="getFillTone(selectedBin.fillLevelPct)"
                    :style="{ width: `${selectedBin.fillLevelPct}%` }"
                  />
                </div>
              </div>

              <div class="kv-grid">
                <div class="kv-item">
                  <span class="kv-label">{{ t('dashboard.volume') }}</span>
                  <span class="kv-val">{{ selectedBin.volumeM3 }} {{ t('dashboard.volumeUnit') }}</span>
                </div>
                <div class="kv-item">
                  <span class="kv-label">{{ t('dashboard.temperature') }}</span>
                  <span class="kv-val">{{ formatTemp(selectedBin.tempC) }}</span>
                </div>
                <div class="kv-item">
                  <span class="kv-label">{{ t('dashboard.lastPickup') }}</span>
                  <span class="kv-val">{{ formatDateTime(selectedBin.lastCleanedAt) }}</span>
                </div>
                <div class="kv-item">
                  <span class="kv-label">{{ t('dashboard.siteType') }}</span>
                  <span class="kv-val">{{ formatBinType(selectedBin.type) }}</span>
                </div>
              </div>

              <BinSensorTelemetryCard
                :telemetry="selectedBin.lastTelemetry"
                compact
              />
            </div>
          </div>

          <!-- Default State: Priority Containers List -->
          <div v-else key="attention-list" class="side-card-inner">
            <div class="side-card-head">
              <h2 class="card-title">{{ t('dashboard.attentionTitle') }}</h2>
              <span class="count-pill">{{ attentionBins.length }}</span>
            </div>

            <div v-if="attentionBins.length > 0" class="attention-list">
              <button
                v-for="bin in attentionBins"
                :key="bin.id"
                type="button"
                class="attention-row"
                @click="selectBin(bin)"
              >
                <div class="attention-info">
                  <div class="attention-addr">{{ bin.address }}</div>
                  <div class="attention-sub">{{ bin.district }}</div>
                </div>
                <span class="fill-badge tabular-nums" :class="getFillTone(bin.fillLevelPct)">
                  {{ bin.fillLevelPct }}%
                </span>
              </button>
            </div>

            <div v-else class="empty-block">
              <CheckCircle2 :size="28" class="empty-ok-icon" />
              <p class="empty-text">{{ t('dashboard.allBinsNormal') }}</p>
            </div>
          </div>
        </Transition>
      </aside>
    </section>

    <!-- Bottom Overview Row: Alerts & Current Route -->
    <section class="bottom-grid">
      <!-- Active Alerts -->
      <div class="panel-card">
        <div class="panel-head">
          <div class="panel-head-left">
            <h2 class="card-title">{{ t('dashboard.alertsTitle') }}</h2>
            <span v-if="alerts.length > 0" class="count-pill is-danger">{{ alerts.length }}</span>
          </div>
        </div>

        <TransitionGroup v-if="alerts.length > 0" name="ok-list" tag="div" class="alerts-list">
          <div
            v-for="alert in alerts"
            :key="alert.id"
            class="alert-row"
          >
            <span class="dot" :class="getAlertDotClass(alert.severity)" />
            <div class="alert-main">
              <div class="alert-title">{{ alert.title }}</div>
              <div class="alert-sub">{{ alert.address }} · {{ formatTime(alert.ts) }}</div>
            </div>
            <button
              type="button"
              class="btn-ghost-sm"
              :title="t('dashboard.resolveAlertTitle')"
              @click="resolveAlert(alert.id)"
            >
              <Check :size="14" />
              <span>{{ t('common.close') }}</span>
            </button>
          </div>
        </TransitionGroup>

        <div v-else class="empty-block">
          <CheckCircle2 :size="28" class="empty-ok-icon" />
          <p class="empty-text">{{ t('dashboard.noAlerts') }}</p>
        </div>
      </div>

      <!-- District Summary -->
      <div class="panel-card">
        <div class="panel-head">
          <div class="panel-head-left">
            <h2 class="card-title">{{ t('dashboard.districtSummaryTitle') }}</h2>
          </div>
          <span class="route-driver-tag">{{ t('dashboard.avgFillTag') }}</span>
        </div>

        <div v-if="districtStats.length > 0" class="stops-preview-list">
          <div
            v-for="ds in districtStats"
            :key="ds.name"
            class="district-summary-row"
          >
            <div class="stop-info">
              <div class="stop-addr">{{ ds.name }}</div>
              <div class="stop-sub">
                {{ t('dashboard.districtContainers', { count: ds.total }) }} ·
                {{ ds.criticalCount > 0 ? t('dashboard.districtCritical', { count: ds.criticalCount }) : t('dashboard.districtAllNormal') }}
              </div>
            </div>
            <span class="fill-badge tabular-nums" :class="getFillTone(ds.avgFill)">
              ~{{ ds.avgFill }}%
            </span>
          </div>
        </div>

        <div v-else class="empty-block">
          <p class="empty-text">{{ t('dashboard.noDistrictData') }}</p>
        </div>
      </div>
    </section>
    </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  RefreshCw
} from 'lucide-vue-next'
import type { AlertSeverity, BinType, Container } from '~/types/waste'
import { useTheme } from '~/composables/useTheme'
import { useWasteStore } from '~/composables/useWasteStore'

definePageMeta({
  breadcrumbKeys: ['nav.items.main']
})

const { t, localeProperties } = useI18n()
const { isDark } = useTheme()
const {
  containers,
  alerts,
  isLoading,
  hasLoaded,
  totalContainers,
  criticalCount,
  warningCount,
  normalCount,
  loadDashboardData,
  resolveAlert
} = useWasteStore()

const selectedBinId = ref<string | null>(null)

const selectedBin = computed(() => {
  if (!selectedBinId.value) return null
  return containers.value.find(c => c.id === selectedBinId.value) ?? null
})

const attentionBins = computed(() => {
  return [...containers.value]
    .filter(c => c.fillLevelPct >= 60)
    .sort((a, b) => b.fillLevelPct - a.fillLevelPct)
    .slice(0, 7)
})

const districtStats = computed(() => {
  const byDistrict = new Map<string, Container[]>()
  for (const bin of containers.value) {
    const list = byDistrict.get(bin.district) ?? []
    list.push(bin)
    byDistrict.set(bin.district, list)
  }
  return Array.from(byDistrict.entries())
    .map(([name, list]) => ({
      name,
      total: list.length,
      criticalCount: list.filter(b => b.fillLevelPct >= 85).length,
      avgFill: Math.round(list.reduce((sum, b) => sum + b.fillLevelPct, 0) / list.length)
    }))
    .sort((a, b) => b.avgFill - a.avgFill)
})

const selectBin = (bin: Container) => {
  selectedBinId.value = bin.id
}

const getFillTone = (pct: number) => {
  if (pct >= 85) return 'is-danger'
  if (pct >= 60) return 'is-amber'
  return 'is-green'
}

const getFillStatusText = (pct: number) => {
  if (pct >= 85) return t('dashboard.fillStatus.critical')
  if (pct >= 60) return t('dashboard.fillStatus.warning')
  return t('dashboard.fillStatus.normal')
}

const getAlertDotClass = (severity: AlertSeverity) => {
  if (severity === 'Critical') return 'dot-danger'
  if (severity === 'Warning') return 'dot-amber'
  return 'dot-blue'
}

const formatTemp = (tempC: number) => {
  return tempC > 0 ? `+${tempC}°C` : `${tempC}°C`
}

const formatBinType = (type: BinType) => {
  const key = `dashboard.siteTypes.${type}`
  const translated = t(key)
  return translated !== key ? translated : type
}

const formatDateTime = (iso: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(localeProperties.value.language || 'ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatTime = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleTimeString(localeProperties.value.language || 'ru-RU', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

let pollTimer: ReturnType<typeof setInterval> | null = null

onMounted(async () => {
  await loadDashboardData()
  if (import.meta.client) {
    pollTimer = setInterval(() => {
      void loadDashboardData({ silent: true, silentErrorToast: true })
    }, 5000)
  }
})

onUnmounted(() => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
})
</script>

<style scoped>
.home-page-root {
  width: 100%;
}

.home-loader {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 140px);
}

.home-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* Page Header */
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

/* Buttons */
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

.btn-full {
  width: 100%;
}

.is-spinning {
  animation: okSpin 0.9s linear infinite;
}

/* KPI Grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.kpi-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: transform 0.25s var(--ease-smooth), border-color 0.25s var(--ease-smooth), box-shadow 0.25s var(--ease-smooth);
}

.kpi-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.kpi-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-3);
}

.kpi-value {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.15;
  color: var(--text-1);
}

.kpi-hint {
  font-size: 12px;
  color: var(--text-4);
}

/* Status Dots */
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
}

.dot-danger {
  background: var(--danger);
}

.dot-amber {
  background: var(--amber);
}

.dot-green {
  background: var(--green);
}

.dot-blue {
  background: var(--blue);
}

/* Main Split: Map + Side Card */
.overview-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 16px;
  align-items: stretch;
}

.map-pane {
  min-height: 480px;
  display: flex;
}

.map-fallback {
  flex: 1;
  min-height: 480px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--text-3);
}

.side-card,
.panel-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.side-card-inner {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.side-card-head,
.panel-head {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.panel-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--text-1);
}

.count-pill {
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--badge-muted-bg);
  color: var(--badge-muted-ink);
}

.count-pill.is-danger {
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

/* Attention List */
.attention-list {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  max-height: 440px;
}

.attention-row {
  width: 100%;
  border: none;
  border-bottom: 1px solid var(--border);
  background: transparent;
  padding: 12px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.12s ease;
}

.attention-row:last-child {
  border-bottom: none;
}

.attention-row:hover {
  background: var(--bg-hover);
}

.attention-info {
  min-width: 0;
  flex: 1;
}

.attention-addr {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.attention-sub {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

/* Fill Badges */
.fill-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  flex: none;
}

.fill-badge.is-danger {
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

.fill-badge.is-amber {
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
}

.fill-badge.is-green {
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
}

/* Selected Container Inspector */
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px 4px 4px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.back-btn:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.inspector-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  flex: 1;
}

.inspector-address {
  margin: 0;
  font-size: 15.5px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--text-1);
}

.inspector-district {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: var(--text-3);
}

.fill-meter-box {
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.fill-meter-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.fill-meter-pct {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-1);
}

.fill-meter-caption {
  font-size: 12px;
  color: var(--text-3);
}

.fill-track {
  height: 8px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}

.fill-bar {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}

.fill-bar.is-danger {
  background: var(--danger);
}

.fill-bar.is-amber {
  background: var(--amber);
}

.fill-bar.is-green {
  background: var(--green);
}

.kv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.kv-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.kv-label {
  font-size: 11.5px;
  color: var(--text-3);
}

.kv-val {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-1);
}

.inspector-route-box {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}

.route-included-note {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 9px;
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
  font-size: 12.5px;
  font-weight: 600;
}

/* Bottom Grid */
.bottom-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

/* Alerts List */
.alerts-list {
  display: flex;
  flex-direction: column;
}

.alert-row {
  padding: 13px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  gap: 12px;
}

.alert-row:last-child {
  border-bottom: none;
}

.alert-main {
  flex: 1;
  min-width: 0;
}

.alert-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-1);
}

.alert-sub {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

.btn-ghost-sm {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-2);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  flex: none;
  transition: background 0.12s ease, color 0.12s ease;
}

.btn-ghost-sm:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

/* Route Summary Card */
.route-driver-tag {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-3);
}

.route-summary-strip {
  display: grid;
  grid-template-columns: 1.5fr repeat(3, 1fr);
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.route-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.route-stat-label {
  font-size: 11px;
  color: var(--text-3);
}

.route-stat-val {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stops-preview-list {
  display: flex;
  flex-direction: column;
}

.district-summary-row {
  padding: 12px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.district-summary-row:last-child {
  border-bottom: none;
}

.stop-preview-row {
  width: 100%;
  border: none;
  border-bottom: 1px solid var(--border);
  background: transparent;
  padding: 11px 18px;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.12s ease;
}

.stop-preview-row:last-child {
  border-bottom: none;
}

.stop-preview-row:hover {
  background: var(--bg-hover);
}

.stop-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  color: var(--text-2);
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.stop-info {
  flex: 1;
  min-width: 0;
}

.stop-addr {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stop-sub {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

/* Empty Block */
.empty-block {
  padding: 36px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  flex: 1;
}

.empty-ok-icon {
  color: var(--green);
}

.empty-text {
  margin: 0;
  font-size: 13px;
  color: var(--text-3);
}

/* Responsive */
@media (max-width: 1180px) {
  .overview-split {
    grid-template-columns: 1fr;
  }
  .bottom-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 820px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .route-summary-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
