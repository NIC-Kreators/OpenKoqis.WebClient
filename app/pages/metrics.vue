<template>
  <div class="metrics-page-root">
    <Transition name="ok-fade" mode="out-in">
      <!-- MILDURA DASHBOARD OVERVIEW (Mock Mode) -->
      <div v-if="isMockMode && !mildura.hasLoaded.value" key="m-metrics-loading" class="page-loader">
        <AppLoader size="md" />
      </div>

      <div v-else-if="isMockMode" key="m-metrics-ready" class="metrics-page">
        <div class="page-header">
          <div>
            <h1 class="page-title">{{ t('metricsPage.title') }}</h1>
            <p class="page-subtitle">
              {{ t('forecastUi.metrics.subtitle', { sites: 5, bins: mildura.summary.value.totalBins }) }}
            </p>
          </div>
        </div>

        <!-- 4 Operator KPI Cards -->
        <section class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-head">
              <span class="kpi-label">{{ t('forecastUi.kpi.totalBins') }}</span>
            </div>
            <div class="kpi-val tabular-nums">{{ mildura.summary.value.totalBins }}</div>
            <div class="kpi-sub">{{ t('forecastUi.metrics.acrossSites', { sites: 5 }) }}</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-head">
              <span class="kpi-label">{{ t('forecastUi.kpi.collectToday') }}</span>
              <span class="trend" :class="mildura.summary.value.collectTodayCount > 0 ? 'warn' : 'good'">
                {{ mildura.hygieneRuleEnabled.value ? t('forecastUi.metrics.trendForecastHygiene') : t('forecastUi.metrics.trendNext24h') }}
              </span>
            </div>
            <div class="kpi-val tabular-nums">{{ mildura.summary.value.collectTodayCount }}</div>
            <div class="kpi-sub">{{ t('forecastUi.metrics.flaggedForPickup') }}</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-head">
              <span class="kpi-label">{{ t('forecastUi.kpi.averageFill') }}</span>
            </div>
            <div class="kpi-val tabular-nums">
              {{ mildura.summary.value.averageFillPct !== null ? `${mildura.summary.value.averageFillPct}%` : '—' }}
            </div>
            <div class="kpi-sub">{{ t('forecastUi.metrics.reportingCount', { count: mildura.summary.value.reportingCount }) }}</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-head">
              <span class="kpi-label">{{ t('forecastUi.kpi.highestForecast') }}</span>
              <span class="trend" :class="(mildura.summary.value.highestForecast24hPct ?? 0) >= 60 ? 'warn' : 'good'">
                {{ t('forecastUi.metrics.trendNext24h') }}
              </span>
            </div>
            <div class="kpi-val tabular-nums">
              {{ mildura.summary.value.highestForecast24hPct !== null ? `${mildura.summary.value.highestForecast24hPct}%` : '—' }}
            </div>
            <div class="kpi-sub">{{ t('forecastUi.metrics.peakExpected') }}</div>
          </div>
        </section>

        <!-- Fleet 7-day trend + Site breakdown -->
        <section class="grid-2-wide">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">{{ t('forecastUi.metrics.fleetChartTitle') }}</h2>
                <p class="panel-sub">{{ t('forecastUi.metrics.fleetChartSub') }}</p>
              </div>
              <div class="legend">
                <span class="legend-item">
                  <span class="legend-dot is-blue" />
                  <span>{{ t('forecastUi.metrics.fleetAvgLegend') }}</span>
                </span>
              </div>
            </div>

            <div class="chart-wrap">
              <svg
                v-if="milduraFleetChartPoints.length > 0"
                class="chart-svg"
                :viewBox="`0 0 ${SVG_W} ${SVG_H}`"
              >
                <g v-for="tick in [0, 25, 50, 75, 100]" :key="`mt-${tick}`">
                  <line
                    :x1="PAD_L"
                    :y1="yForFill(tick)"
                    :x2="SVG_W - PAD_R"
                    :y2="yForFill(tick)"
                    stroke="var(--border)"
                    stroke-width="1"
                    opacity="0.7"
                  />
                  <text
                    :x="PAD_L - 8"
                    :y="yForFill(tick) + 4"
                    text-anchor="end"
                    font-size="10.5"
                    fill="var(--text-4)"
                  >
                    {{ tick }}%
                  </text>
                </g>

                <line
                  :x1="PAD_L"
                  :y1="yForFill(60)"
                  :x2="SVG_W - PAD_R"
                  :y2="yForFill(60)"
                  stroke="var(--text-3)"
                  stroke-width="1.2"
                  stroke-dasharray="4 4"
                  opacity="0.65"
                />

                <polyline
                  fill="none"
                  stroke="var(--blue)"
                  stroke-width="2.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  :points="milduraFleetPolyline"
                />

                <circle
                  v-if="milduraFleetLastPoint"
                  :cx="milduraFleetLastPoint.x"
                  :cy="milduraFleetLastPoint.y"
                  r="4.5"
                  fill="var(--blue)"
                  stroke="var(--bg-surface)"
                  stroke-width="2"
                />

                <text
                  :x="PAD_L"
                  :y="SVG_H - 8"
                  text-anchor="start"
                  font-size="10.5"
                  fill="var(--text-4)"
                >
                  {{ milduraFleetChartPoints[0]?.label }}
                </text>
                <text
                  :x="SVG_W - PAD_R"
                  :y="SVG_H - 8"
                  text-anchor="end"
                  font-size="10.5"
                  font-weight="600"
                  fill="var(--text-3)"
                >
                  {{ t('forecastUi.chart.now') }}
                </text>
              </svg>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">{{ t('forecastUi.metrics.sitesTitle') }}</h2>
                <p class="panel-sub">{{ t('forecastUi.metrics.sitesSub') }}</p>
              </div>
            </div>

            <div class="dist-list">
              <div
                v-for="site in mildura.siteGroups.value"
                :key="site.siteId"
                class="dist-row"
              >
                <div class="dist-top">
                  <span class="dist-name">{{ site.siteLabel }}</span>
                  <span class="dist-meta tabular-nums">
                    <strong>{{ site.avgFillPct !== null ? `${site.avgFillPct}%` : '—' }}</strong>
                    <span> · {{ site.bins.length === 1 ? t('forecastUi.bins.singleBin') : t('forecastUi.bins.multiBins', { count: site.bins.length }) }}</span>
                    <template v-if="site.maxForecast24hPct !== null">
                      <span> · {{ t('forecastUi.bins.peak24h', { pct: site.maxForecast24hPct }) }}</span>
                    </template>
                  </span>
                </div>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{
                      width: `${site.avgFillPct ?? 0}%`,
                      background: site.collectToday ? 'var(--amber)' : 'var(--green)'
                    }"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 24h Collection Forecast -->
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">{{ t('forecastUi.metrics.forecastTitle') }}</h2>
              <p class="panel-sub">{{ t('forecastUi.metrics.forecastSub') }}</p>
            </div>
            <span class="pill muted">{{ t('forecastUi.metrics.targetPill', { pct: 60 }) }}</span>
          </div>

          <div class="forecast-list">
            <NuxtLink
              v-for="bin in milduraSortedBins"
              :key="bin.binId"
              :to="{ path: '/bins', query: { binId: bin.binId } }"
              class="fc-row m-fc-link"
            >
              <div class="fc-main">
                <div class="fc-addr">{{ bin.binId }}</div>
                <div class="fc-dist">{{ bin.siteLabel }} · {{ t('forecastUi.metrics.lastEmptiedMeta', { ago: bin.lastEmptiedLabel }) }}</div>
              </div>
              <div class="fc-nums tabular-nums">
                <template v-if="bin.hasReading">
                  <div class="fc-arrow">
                    <span>{{ bin.currentFillPct }}% → </span>
                    <strong :style="{ color: bin.collectToday ? 'var(--amber)' : 'var(--green)' }">
                      {{ bin.forecast24hPct }}%
                    </strong>
                  </div>
                  <div class="fc-range">{{ t('forecastUi.metrics.currentToForecast') }}</div>
                </template>
                <div v-else class="fc-range">{{ t('forecastUi.status.noReading') }}</div>
              </div>
              <div>
                <span class="pill" :class="bin.statusKey === 'collect' ? 'amber' : bin.statusKey === 'ok' ? 'green' : 'muted'">
                  {{ bin.statusLabel }}
                </span>
              </div>
            </NuxtLink>
          </div>
        </section>
      </div>

      <!-- LIVE API METRICS (Non-Mock Mode) -->
      <div v-else-if="!hasLoaded" key="metrics-loading" class="page-loader">
        <AppLoader size="md" />
      </div>

      <div v-else key="metrics-ready" class="metrics-page">
        <!-- Page Header -->
        <div class="page-header">
          <div>
            <h1 class="page-title">{{ t('metricsPage.title') }}</h1>
            <p class="page-subtitle">{{ t('metricsPage.subtitle') }}</p>
          </div>

          <div class="header-actions">
            <div class="seg-control" role="tablist">
              <button
                v-for="p in periods"
                :key="p.id"
                type="button"
                role="tab"
                class="seg-btn"
                :class="{ active: selectedPeriod === p.id }"
                :aria-selected="selectedPeriod === p.id"
                @click="selectPeriod(p.id)"
              >
                {{ p.label }}
              </button>
            </div>

            <select
              v-model="selectedDistrict"
              class="select-ctrl"
              :aria-label="t('metricsPage.allDistricts')"
              @change="loadMetrics"
            >
              <option value="all">{{ t('metricsPage.allDistricts') }}</option>
              <option
                v-for="d in districtOptions"
                :key="d"
                :value="d"
              >
                {{ d }}
              </option>
            </select>

            <button
              type="button"
              class="btn btn-secondary"
              @click="exportCsv"
            >
              <Download :size="15" />
              <span>{{ t('metricsPage.export') }}</span>
            </button>
          </div>
        </div>

        <!-- KPI Grid -->
        <section v-if="metrics" class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-head">
              <span class="kpi-label">{{ t('metricsPage.kpi.avgFill') }}</span>
              <span class="trend" :class="metrics.avgFillDeltaPct <= 0 ? 'good' : 'warn'">
                {{ formatDeltaLabel(metrics.avgFillDeltaPct) }}
              </span>
            </div>
            <div class="kpi-val tabular-nums">{{ metrics.avgFillPct }}%</div>
            <div class="kpi-sub">
              {{ selectedDistrict === 'all' ? t('metricsPage.kpi.avgFillAll') : selectedDistrict }}
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-head">
              <span class="kpi-label">{{ t('metricsPage.kpi.pickups') }}</span>
              <span class="trend good">
                {{ t('metricsPage.kpi.onTime', { pct: metrics.onTimePct }) }}
              </span>
            </div>
            <div class="kpi-val tabular-nums">{{ metrics.pickupsCount }}</div>
            <div class="kpi-sub">
              {{ t('metricsPage.kpi.forPeriod', { period: currentPeriodLabel.toLowerCase() }) }}
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-head">
              <span class="kpi-label">{{ t('metricsPage.kpi.reaction') }}</span>
              <span class="trend" :class="metrics.reactionDeltaMinutes <= 0 ? 'good' : 'warn'">
                {{ formatSigned(metrics.reactionDeltaMinutes) }} {{ reactionUnitShort }}
              </span>
            </div>
            <div class="kpi-val tabular-nums">
              {{ t('metricsPage.kpi.reactionUnit', { min: metrics.avgReactionMinutes }) }}
            </div>
            <div class="kpi-sub">{{ t('metricsPage.kpi.reactionSub') }}</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-head">
              <span class="kpi-label">{{ t('metricsPage.kpi.forecastRisk') }}</span>
              <span class="trend" :class="metrics.forecastRiskCount > 0 ? 'warn' : 'good'">
                {{ t('metricsPage.kpi.forTomorrow') }}
              </span>
            </div>
            <div class="kpi-val tabular-nums">{{ metrics.forecastRiskCount }}</div>
            <div class="kpi-sub">{{ t('metricsPage.kpi.riskSub') }}</div>
          </div>
        </section>

        <!-- Chart + District Breakdown -->
        <section v-if="metrics" class="grid-2-wide">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">{{ t('metricsPage.chart.title') }}</h2>
                <p class="panel-sub">
                  {{ t('metricsPage.chart.subtitle', { period: currentPeriodLabel }) }}
                </p>
              </div>
              <div class="legend">
                <span class="legend-item">
                  <span class="legend-dot is-green" />
                  <span>{{ t('metricsPage.chart.fillLegend') }}</span>
                </span>
                <span class="legend-item">
                  <span class="legend-dot is-blue" />
                  <span>{{ t('metricsPage.chart.pickupsLegend') }}</span>
                </span>
              </div>
            </div>

            <div
              ref="chartWrapRef"
              class="chart-wrap"
              @mouseleave="hoveredPoint = null"
            >
              <svg
                class="chart-svg"
                :viewBox="`0 0 ${SVG_W} ${SVG_H}`"
                preserveAspectRatio="none"
              >
                <!-- Horizontal Grid -->
                <g v-for="tick in [0, 25, 50, 75, 100]" :key="tick">
                  <line
                    :x1="PAD_L"
                    :y1="yForFill(tick)"
                    :x2="SVG_W - PAD_R"
                    :y2="yForFill(tick)"
                    stroke="var(--border)"
                    stroke-width="1"
                    opacity="0.7"
                  />
                  <text
                    :x="PAD_L - 8"
                    :y="yForFill(tick) + 4"
                    text-anchor="end"
                    font-size="10.5"
                    fill="var(--text-4)"
                  >
                    {{ tick }}%
                  </text>
                </g>

                <!-- Bars -->
                <g
                  v-for="(bar, idx) in chartBars"
                  :key="`${selectedPeriod}-${idx}`"
                  class="chart-bar"
                  @mouseenter="onBarHover($event, bar)"
                  @mousemove="onBarMove($event)"
                >
                  <rect
                    :x="bar.cx - bar.barW / 2"
                    :y="bar.barY"
                    :width="bar.barW"
                    :height="bar.barH"
                    rx="6"
                    fill="var(--green)"
                    :opacity="hoveredPoint?.label === bar.label ? 1 : 0.84"
                  />
                  <text
                    :x="bar.cx"
                    :y="SVG_H - 8"
                    text-anchor="middle"
                    font-size="11.5"
                    fill="var(--text-3)"
                  >
                    {{ bar.label }}
                  </text>
                </g>

                <!-- Pickups Line -->
                <polyline
                  v-if="chartPolyline"
                  fill="none"
                  stroke="var(--blue)"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  :points="chartPolyline"
                />
                <circle
                  v-for="(bar, idx) in chartBars"
                  :key="`pt-${idx}`"
                  :cx="bar.cx"
                  :cy="bar.lineY"
                  r="4"
                  fill="var(--bg-surface)"
                  stroke="var(--blue)"
                  stroke-width="2.2"
                />
              </svg>

              <div
                v-if="hoveredPoint"
                class="chart-tooltip"
                :style="{ left: `${tooltipPos.x}px`, top: `${tooltipPos.y}px` }"
              >
                <strong>{{ hoveredPoint.label }}</strong>
                <span> · {{ t('metricsPage.chart.tooltip', { fill: hoveredPoint.avgFillPct, pickups: hoveredPoint.pickupsCount }) }}</span>
              </div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">{{ t('metricsPage.districts.title') }}</h2>
                <p class="panel-sub">{{ t('metricsPage.districts.subtitle') }}</p>
              </div>
              <button
                v-if="selectedDistrict !== 'all'"
                type="button"
                class="btn btn-secondary btn-xs"
                @click="toggleDistrict('all')"
              >
                {{ t('metricsPage.districts.reset') }}
              </button>
            </div>

            <div class="dist-list">
              <button
                v-for="dist in metrics.districts"
                :key="dist.district"
                type="button"
                class="dist-row"
                :class="{ active: selectedDistrict === dist.district }"
                @click="toggleDistrict(dist.district)"
              >
                <div class="dist-top">
                  <span class="dist-name">{{ dist.district }}</span>
                  <span class="dist-meta tabular-nums">
                    <strong>{{ dist.avgFillPct }}%</strong>
                    <span> · {{ t('metricsPage.districts.pickupsCount', { count: dist.pickupsCount }) }}</span>
                    <template v-if="dist.overdueCount > 0">
                      <span> · </span>
                      <span class="is-danger-text">
                        {{ t('metricsPage.districts.overdueCount', { count: dist.overdueCount }) }}
                      </span>
                    </template>
                  </span>
                </div>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{
                      width: `${dist.avgFillPct}%`,
                      background: fillColor(dist.avgFillPct)
                    }"
                  />
                </div>
              </button>
            </div>
          </div>
        </section>

        <!-- Forecast + SanPiN Compliance -->
        <section v-if="metrics" class="grid-2-eq">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">{{ t('metricsPage.forecast.title') }}</h2>
                <p class="panel-sub">{{ t('metricsPage.forecast.subtitle') }}</p>
              </div>
              <span class="pill muted">
                {{ t('metricsPage.forecast.threshold', { pct: forecastThreshold }) }}
              </span>
            </div>

            <div v-if="filteredForecasts.length > 0" class="forecast-list">
              <div
                v-for="item in filteredForecasts"
                :key="item.binId"
                class="fc-row"
              >
                <div class="fc-main">
                  <div class="fc-addr">{{ item.address }}</div>
                  <div class="fc-dist">{{ item.district }}</div>
                </div>
                <div class="fc-nums tabular-nums">
                  <div class="fc-arrow">
                    <span>{{ Math.round(item.currentFillPct) }}% → </span>
                    <span :style="{ color: fillColor(item.predictedFillTomorrowPct) }">
                      {{ Math.round(item.predictedFillTomorrowPct) }}%
                    </span>
                  </div>
                  <div class="fc-range">
                    {{ t('metricsPage.forecast.upperBound', { pct: Math.min(100, Math.round(item.upperBound90Pct)) }) }}
                  </div>
                </div>
                <div>
                  <button
                    v-if="item.recommendedForTomorrowRoute"
                    type="button"
                    class="btn btn-xs"
                    :class="plannedBinIds.has(item.binId) ? 'btn-planned' : 'btn-secondary'"
                    :disabled="busyForecastId === item.binId"
                    @click="togglePlanBin(item)"
                  >
                    <Check v-if="plannedBinIds.has(item.binId)" :size="13" />
                    <Plus v-else :size="13" />
                    <span>
                      {{
                        plannedBinIds.has(item.binId)
                          ? t('metricsPage.forecast.inPlan')
                          : t('metricsPage.forecast.addToPlan')
                      }}
                    </span>
                  </button>
                  <span v-else class="pill green">{{ t('metricsPage.forecast.normal') }}</span>
                </div>
              </div>
            </div>

            <div v-else class="empty-block">
              <p class="empty-text">{{ t('metricsPage.forecast.empty') }}</p>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">{{ t('metricsPage.sanpin.title') }}</h2>
                <p class="panel-sub">{{ t('metricsPage.sanpin.subtitle') }}</p>
              </div>
              <span class="pill" :class="isWarmWeather ? 'amber' : 'muted'">
                {{ t('metricsPage.sanpin.outsideTemp', { temp: formatTemp(metrics.ambientTempC) }) }}
              </span>
            </div>

            <div class="sanpin-box">
              <div class="ring-wrap">
                <svg viewBox="0 0 88 88" width="88" height="88">
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="none"
                    stroke="var(--border)"
                    stroke-width="8"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="none"
                    stroke="var(--green)"
                    stroke-width="8"
                    stroke-linecap="round"
                    :stroke-dasharray="RING_CIRC"
                    :stroke-dashoffset="complianceDashOffset"
                    transform="rotate(-90 44 44)"
                  />
                </svg>
                <div class="ring-label tabular-nums">
                  <span class="ring-pct">{{ metrics.compliancePct }}%</span>
                  <span class="ring-sub">{{ t('metricsPage.sanpin.inNorm') }}</span>
                </div>
              </div>

              <div class="sanpin-info">
                <div class="sanpin-rule">
                  {{ isWarmWeather ? t('metricsPage.sanpin.ruleWarm') : t('metricsPage.sanpin.ruleCool') }}
                </div>
                <div class="sanpin-desc">
                  {{ isWarmWeather ? t('metricsPage.sanpin.descWarm') : t('metricsPage.sanpin.descCool') }}
                </div>
              </div>
            </div>

            <div class="stat-mini-grid">
              <div class="stat-mini">
                <div class="stat-mini-val tabular-nums is-green-text">{{ onTimePickupsCount }}</div>
                <div class="stat-mini-lbl">{{ t('metricsPage.sanpin.onTimeCount') }}</div>
              </div>
              <div class="stat-mini">
                <div class="stat-mini-val tabular-nums is-amber-text">{{ metrics.delayedPickupsCount }}</div>
                <div class="stat-mini-lbl">{{ t('metricsPage.sanpin.delayedCount') }}</div>
              </div>
              <div class="stat-mini">
                <div class="stat-mini-val tabular-nums">
                  {{ t('metricsPage.sanpin.hoursShort', { val: metrics.avgOverflowHours }) }}
                </div>
                <div class="stat-mini-lbl">{{ t('metricsPage.sanpin.avgOverflow') }}</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Check, Download, Plus } from 'lucide-vue-next'
import type {
  BinForecastDto,
  ForecastOverviewDto,
  MetricsOverviewDto,
  MetricsPeriod,
  MetricsSeriesPointDto
} from '~/types/waste'
import { useApi } from '~/composables/useApi'
import { isMilduraMockMode, useMilduraData } from '~/composables/useMilduraData'
import { useToast } from '~/composables/useToast'

definePageMeta({
  breadcrumbKeys: ['nav.items.metrics']
})

const SVG_W = 620
const SVG_H = 200
const PAD_L = 36
const PAD_R = 16
const PAD_T = 14
const PAD_B = 28
const PLOT_W = SVG_W - PAD_L - PAD_R
const PLOT_H = SVG_H - PAD_T - PAD_B
const RING_CIRC = 2 * Math.PI * 36

const { t } = useI18n()
const api = useApi()
const toast = useToast()
const isMockMode = isMilduraMockMode()
const mildura = useMilduraData()

const milduraSortedBins = computed(() =>
  [...mildura.bins.value].sort((a, b) => {
    if (a.collectToday !== b.collectToday) return a.collectToday ? -1 : 1
    return (b.forecast24hPct ?? -1) - (a.forecast24hPct ?? -1)
  })
)

const milduraFleetChartPoints = computed(() => {
  const pts = mildura.fleetHistory.value
  if (pts.length === 0) return []
  return pts.map((pt, i) => ({
    ...pt,
    x: pts.length <= 1 ? PAD_L + PLOT_W / 2 : PAD_L + (i / (pts.length - 1)) * PLOT_W,
    y: yForFill(pt.avgFillPct)
  }))
})

const milduraFleetPolyline = computed(() =>
  milduraFleetChartPoints.value.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
)

const milduraFleetLastPoint = computed(
  () => milduraFleetChartPoints.value[milduraFleetChartPoints.value.length - 1] ?? null
)

const hasLoaded = ref(false)
const isLoading = ref(false)
const selectedPeriod = ref<MetricsPeriod>('week')
const selectedDistrict = ref<string>('all')
const metrics = ref<MetricsOverviewDto | null>(null)
const forecastOverview = ref<ForecastOverviewDto | null>(null)
const plannedBinIds = ref<Set<string>>(new Set())
const busyForecastId = ref<string | null>(null)

const chartWrapRef = ref<HTMLElement | null>(null)
const hoveredPoint = ref<MetricsSeriesPointDto | null>(null)
const tooltipPos = ref({ x: 16, y: 16 })

const periods = computed<Array<{ id: MetricsPeriod; label: string }>>(() => [
  { id: 'today', label: t('metricsPage.periods.today') },
  { id: 'week', label: t('metricsPage.periods.week') },
  { id: 'month', label: t('metricsPage.periods.month') }
])

const currentPeriodLabel = computed(
  () => periods.value.find(p => p.id === selectedPeriod.value)?.label ?? ''
)

const districtOptions = computed(() =>
  (metrics.value?.districts ?? []).map(d => d.district)
)

const forecastThreshold = computed(() => forecastOverview.value?.routeThresholdPct ?? 85)

const filteredForecasts = computed<BinForecastDto[]>(() => {
  const raw = forecastOverview.value?.bins ?? []
  const scoped =
    selectedDistrict.value === 'all'
      ? raw
      : raw.filter(b => b.district === selectedDistrict.value)

  // Keep highest-predicted bin per site address for a clean, deduplicated forecast list
  const byAddress = new Map<string, BinForecastDto>()
  for (const item of scoped) {
    const existing = byAddress.get(item.address)
    if (!existing || item.predictedFillTomorrowPct > existing.predictedFillTomorrowPct) {
      byAddress.set(item.address, item)
    }
  }
  return Array.from(byAddress.values())
    .sort((a, b) => b.predictedFillTomorrowPct - a.predictedFillTomorrowPct)
    .slice(0, 6)
})

const isWarmWeather = computed(() => (metrics.value?.ambientTempC ?? 0) > 5)

const complianceDashOffset = computed(() => {
  const pct = metrics.value?.compliancePct ?? 0
  return RING_CIRC * (1 - pct / 100)
})

const onTimePickupsCount = computed(() => {
  if (!metrics.value) return 0
  return Math.max(0, metrics.value.pickupsCount - metrics.value.delayedPickupsCount)
})

const reactionUnitShort = computed(() => {
  const unit = t('metricsPage.kpi.reactionUnit', { min: '' }).trim()
  return unit || 'мин'
})

const yForFill = (pct: number) => PAD_T + PLOT_H - (pct / 100) * PLOT_H

const chartBars = computed(() => {
  const series = metrics.value?.series ?? []
  if (series.length === 0) return []
  const maxPickups = Math.max(...series.map(s => s.pickupsCount), 1) * 1.15
  const step = PLOT_W / series.length
  const barW = Math.min(38, step * 0.44)

  return series.map((pt, i) => {
    const cx = PAD_L + step * i + step / 2
    const barH = (pt.avgFillPct / 100) * PLOT_H
    const barY = PAD_T + PLOT_H - barH
    const lineY = PAD_T + PLOT_H - (pt.pickupsCount / maxPickups) * PLOT_H
    return {
      ...pt,
      cx,
      barW,
      barH,
      barY,
      lineY
    }
  })
})

const chartPolyline = computed(() =>
  chartBars.value.map(b => `${b.cx},${b.lineY}`).join(' ')
)

const fillColor = (pct: number) => {
  if (pct >= 80) return 'var(--danger)'
  if (pct >= 65) return 'var(--amber)'
  return 'var(--green)'
}

const formatSigned = (val: number) => (val > 0 ? `+${val}` : `${val}`)

const formatDeltaLabel = (delta: number) => {
  const signed = formatSigned(delta)
  if (selectedPeriod.value === 'today') {
    return t('metricsPage.kpi.deltaPrevToday', { delta: signed })
  }
  if (selectedPeriod.value === 'month') {
    return t('metricsPage.kpi.deltaPrevMonth', { delta: signed })
  }
  return t('metricsPage.kpi.deltaPrevWeek', { delta: signed })
}

const formatTemp = (tempC: number) => (tempC > 0 ? `+${tempC}°C` : `${tempC}°C`)

const onBarHover = (event: MouseEvent, bar: MetricsSeriesPointDto) => {
  hoveredPoint.value = bar
  onBarMove(event)
}

const onBarMove = (event: MouseEvent) => {
  const wrap = chartWrapRef.value
  if (!wrap) return
  const rect = wrap.getBoundingClientRect()
  tooltipPos.value = {
    x: Math.min(rect.width - 230, Math.max(8, event.clientX - rect.left + 12)),
    y: Math.max(8, event.clientY - rect.top - 38)
  }
}

const loadMetrics = async () => {
  isLoading.value = true
  try {
    const [overview, forecast, route] = await Promise.all([
      api.metrics.getOverview({
        period: selectedPeriod.value,
        district: selectedDistrict.value === 'all' ? undefined : selectedDistrict.value
      }),
      api.forecasts.getOverview(),
      api.routes.getCurrentRoute()
    ])
    metrics.value = overview
    forecastOverview.value = forecast
    plannedBinIds.value = new Set(route.manualDetourBinIds)
  } finally {
    isLoading.value = false
    hasLoaded.value = true
  }
}

const selectPeriod = (period: MetricsPeriod) => {
  if (selectedPeriod.value === period) return
  selectedPeriod.value = period
  void loadMetrics()
}

const toggleDistrict = (district: string) => {
  selectedDistrict.value = selectedDistrict.value === district ? 'all' : district
  void loadMetrics()
}

const togglePlanBin = async (item: BinForecastDto) => {
  busyForecastId.value = item.binId
  try {
    if (plannedBinIds.value.has(item.binId)) {
      const updated = await api.routes.removeDetour(item.binId)
      plannedBinIds.value = new Set(updated.manualDetourBinIds)
      toast.push({
        tone: 'green',
        title: t('metricsPage.forecast.removedToast'),
        autoHideMs: 3000
      })
    } else {
      const updated = await api.routes.addDetour(item.binId)
      plannedBinIds.value = new Set(updated.manualDetourBinIds)
      toast.push({
        tone: 'green',
        title: t('metricsPage.forecast.addedToast'),
        autoHideMs: 3000
      })
    }
  } finally {
    busyForecastId.value = null
  }
}

const exportCsv = () => {
  if (!metrics.value || !import.meta.client) return
  const lines = [
    ['District', 'AvgFillPct', 'PickupsCount', 'OverdueCount', 'TotalBins'].join(','),
    ...metrics.value.districts.map(d =>
      [`"${d.district}"`, d.avgFillPct, d.pickupsCount, d.overdueCount, d.totalBins].join(',')
    )
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `openkoqis-metrics-${selectedPeriod.value}.csv`
  link.click()
  URL.revokeObjectURL(url)
  toast.push({
    tone: 'green',
    title: t('metricsPage.exportSuccess'),
    autoHideMs: 3500
  })
}

onMounted(() => {
  if (isMockMode) {
    void mildura.loadMilduraData()
    return
  }
  void loadMetrics()
})
</script>

<style scoped>
.metrics-page-root {
  width: 100%;
}

.page-loader {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 140px);
}

.metrics-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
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
  gap: 10px;
  flex-wrap: wrap;
}

.seg-control {
  display: inline-flex;
  padding: 3px;
  border-radius: 9px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  gap: 2px;
}

.seg-btn {
  border: none;
  background: transparent;
  color: var(--text-3);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  padding: 5px 12px;
  border-radius: 7px;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
}

.seg-btn.active {
  background: var(--bg-surface);
  color: var(--text-1);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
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
  font-weight: 500;
  cursor: pointer;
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

.btn-xs {
  height: 30px;
  padding: 0 10px;
  font-size: 12px;
}

.btn-planned {
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
  border-color: var(--green);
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
  gap: 8px;
  transition: transform 0.22s var(--ease-smooth), border-color 0.22s var(--ease-smooth), box-shadow 0.22s var(--ease-smooth);
}

.kpi-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.kpi-label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-3);
}

.kpi-val {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.1;
  color: var(--text-1);
}

.kpi-sub {
  font-size: 12px;
  color: var(--text-3);
}

.trend {
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
}

.trend.good {
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
}

.trend.warn {
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
}

/* Panels */
.grid-2-wide {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  gap: 16px;
}

.grid-2-eq {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 16px;
}

.panel {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.panel-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-1);
}

.panel-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-3);
}

.legend {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 12px;
  color: var(--text-3);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 3px;
}

.legend-dot.is-green {
  background: var(--green);
}

.legend-dot.is-blue {
  background: var(--blue);
}

/* Chart */
.chart-wrap {
  position: relative;
  width: 100%;
  height: 220px;
}

.chart-svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.chart-bar {
  cursor: pointer;
}

.chart-tooltip {
  position: absolute;
  pointer-events: none;
  background: #18181b;
  color: #f4f4f5;
  padding: 7px 11px;
  border-radius: 8px;
  font-size: 12px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28);
  white-space: nowrap;
  z-index: 20;
}

/* District List */
.dist-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dist-row {
  width: 100%;
  text-align: left;
  font-family: inherit;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: var(--bg-surface-2);
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.dist-row:hover {
  border-color: var(--border-strong);
}

.dist-row.active {
  border-color: var(--green);
  background: var(--badge-green-bg);
}

.dist-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  margin-bottom: 6px;
}

.dist-name {
  font-weight: 600;
  color: var(--text-1);
}

.dist-meta {
  font-size: 12px;
  color: var(--text-3);
}

.is-danger-text {
  color: var(--danger);
  font-weight: 600;
}

.is-green-text {
  color: var(--green);
}

.is-amber-text {
  color: var(--amber);
}

.bar-track {
  height: 7px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.25s ease;
}

/* Forecast List */
.forecast-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fc-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.fc-main {
  min-width: 0;
}

.fc-addr {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fc-dist {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

.fc-nums {
  text-align: right;
}

.fc-arrow {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-1);
}

.fc-range {
  font-size: 11.5px;
  color: var(--text-3);
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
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

.pill.amber {
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
}

.pill.muted {
  background: var(--badge-muted-bg);
  color: var(--badge-muted-ink);
}

/* SanPiN Box */
.sanpin-box {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 14px 16px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
}

.ring-wrap {
  position: relative;
  width: 88px;
  height: 88px;
  flex: none;
}

.ring-label {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ring-pct {
  font-size: 19px;
  font-weight: 700;
  color: var(--text-1);
  line-height: 1;
}

.ring-sub {
  font-size: 10.5px;
  color: var(--text-3);
  margin-top: 2px;
}

.sanpin-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.sanpin-rule {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-1);
}

.sanpin-desc {
  font-size: 12.5px;
  color: var(--text-3);
  line-height: 1.45;
}

.stat-mini-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.stat-mini {
  padding: 11px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.stat-mini-val {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-1);
}

.stat-mini-lbl {
  font-size: 11.5px;
  color: var(--text-3);
  margin-top: 2px;
}

.empty-block {
  padding: 28px 16px;
  text-align: center;
}

.empty-text {
  margin: 0;
  font-size: 13px;
  color: var(--text-3);
}

@media (max-width: 1120px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .grid-2-wide,
  .grid-2-eq {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }
  .stat-mini-grid {
    grid-template-columns: 1fr;
  }
}

.m-fc-link {
  text-decoration: none;
  color: inherit;
  border-radius: 9px;
  transition: background 0.12s ease;
}

.m-fc-link:hover {
  background: var(--bg-hover);
}
</style>
