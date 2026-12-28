<template>
  <div class="bfc-card" :class="{ 'is-compact': compact }">
    <div class="bfc-head">
      <div class="bfc-title-row">
        <span class="bfc-title">{{ t('forecastUi.chart.title') }}</span>
        <span class="bfc-sub">{{ t('forecastUi.chart.subtitle', { count: data.history.length }) }}</span>
      </div>

      <div class="bfc-legend">
        <span class="bfc-leg-item">
          <span class="bfc-swatch is-history" />
          <span>{{ t('forecastUi.chart.legendFill') }}</span>
        </span>
        <span class="bfc-leg-item">
          <span class="bfc-swatch is-forecast" />
          <span>{{ t('forecastUi.chart.legendForecast') }}</span>
        </span>
        <span class="bfc-leg-item">
          <span class="bfc-swatch is-target" />
          <span>{{ t('forecastUi.chart.legendTarget', { pct: data.targetPct }) }}</span>
        </span>
      </div>
    </div>

    <div
      ref="wrapRef"
      class="bfc-wrap"
      @mouseleave="hovered = null"
    >
      <svg
        class="bfc-svg"
        :viewBox="`0 0 ${SVG_W} ${SVG_H}`"
        role="img"
        :aria-label="t('forecastUi.chart.ariaLabel', { bin: data.binId })"
      >
        <defs>
          <linearGradient :id="areaGradId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#3B82F6" stop-opacity="0.01" />
          </linearGradient>
        </defs>

        <!-- Forecast zone shading (right ~20% after "Now") -->
        <rect
          :x="NOW_X"
          :y="PAD_T"
          :width="SVG_W - PAD_R - NOW_X"
          :height="PLOT_H"
          :fill="forecastZoneFill"
          rx="4"
        />

        <!-- Horizontal gridlines -->
        <g v-for="tick in [0, 25, 50, 75, 100]" :key="`g-${tick}`">
          <line
            :x1="PAD_L"
            :y1="yFor(tick)"
            :x2="SVG_W - PAD_R"
            :y2="yFor(tick)"
            stroke="var(--border)"
            stroke-width="1"
            opacity="0.7"
          />
          <text
            :x="PAD_L - 7"
            :y="yFor(tick) + 3.5"
            text-anchor="end"
            font-size="10"
            fill="var(--text-4)"
          >
            {{ tick }}%
          </text>
        </g>

        <!-- 60% target line -->
        <line
          :x1="PAD_L"
          :y1="yFor(data.targetPct)"
          :x2="SVG_W - PAD_R"
          :y2="yFor(data.targetPct)"
          stroke="var(--text-3)"
          stroke-width="1.2"
          stroke-dasharray="4 4"
          opacity="0.7"
        />
        <text
          :x="PAD_L + 4"
          :y="yFor(data.targetPct) - 5"
          text-anchor="start"
          font-size="9.5"
          font-weight="600"
          fill="var(--text-3)"
          style="paint-order: stroke; stroke: var(--bg-surface-2); stroke-width: 4px; stroke-linejoin: round;"
        >
          {{ t('forecastUi.chart.legendTarget', { pct: data.targetPct }) }}
        </text>

        <!-- "Now" vertical divider -->
        <line
          :x1="NOW_X"
          :y1="PAD_T"
          :x2="NOW_X"
          :y2="SVG_H - PAD_B"
          stroke="var(--text-3)"
          stroke-width="1.2"
          stroke-dasharray="2 3"
          opacity="0.65"
        />
        <text
          :x="NOW_X"
          :y="SVG_H - 7"
          text-anchor="middle"
          font-size="10"
          font-weight="700"
          fill="var(--text-1)"
        >
          {{ t('forecastUi.chart.now') }}
        </text>
        <text
          :x="FORECAST_X"
          :y="SVG_H - 7"
          text-anchor="middle"
          font-size="10"
          font-weight="600"
          :fill="forecastColor"
        >
          {{ t('forecastUi.chart.plus24h') }}
        </text>

        <!-- Soft area fill under history -->
        <path
          v-if="historyAreaPath"
          :d="historyAreaPath"
          :fill="`url(#${areaGradId})`"
        />

        <!-- Past ~7 days solid Fill level line -->
        <path
          v-if="historyLinePath"
          :d="historyLinePath"
          fill="none"
          stroke="#3B82F6"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- Forecast highlight bar & dashed connector -->
        <template v-if="data.forecast24hPct !== null">
          <rect
            :x="FORECAST_X - 11"
            :y="yFor(data.forecast24hPct)"
            width="22"
            :height="Math.max(2, yFor(0) - yFor(data.forecast24hPct))"
            rx="4"
            :fill="forecastColor"
            opacity="0.18"
          />
          <line
            v-if="lastKnownPoint"
            :x1="lastKnownPoint.x"
            :y1="lastKnownPoint.y"
            :x2="FORECAST_X"
            :y2="yFor(data.forecast24hPct)"
            :stroke="forecastColor"
            stroke-width="2.2"
            stroke-dasharray="5 4"
            stroke-linecap="round"
          />
          <circle
            :cx="FORECAST_X"
            :cy="yFor(data.forecast24hPct)"
            r="5"
            :fill="forecastColor"
            stroke="var(--bg-surface)"
            stroke-width="2"
          />
          <text
            :x="FORECAST_X"
            :y="Math.max(PAD_T + 10, yFor(data.forecast24hPct) - 9)"
            text-anchor="middle"
            font-size="11"
            font-weight="700"
            :fill="forecastColor"
            style="paint-order: stroke; stroke: var(--bg-surface-2); stroke-width: 4px; stroke-linejoin: round;"
          >
            {{ data.forecast24hPct }}%
          </text>
        </template>

        <!-- Current fill dot at Now -->
        <circle
          v-if="data.currentFillPct !== null"
          :cx="NOW_X"
          :cy="yFor(data.currentFillPct)"
          r="4"
          fill="#3B82F6"
          stroke="var(--bg-surface)"
          stroke-width="1.8"
        />

        <!-- Start date label -->
        <text
          :x="PAD_L"
          :y="SVG_H - 7"
          text-anchor="start"
          font-size="9.5"
          fill="var(--text-4)"
        >
          {{ startDateLabel }}
        </text>

        <!-- Hovered guide dot -->
        <circle
          v-if="hovered && hovered.fillPct !== null"
          :cx="hovered.cx"
          :cy="yFor(hovered.fillPct)"
          r="4.2"
          :fill="hovered.isForecast ? forecastColor : '#3B82F6'"
          stroke="var(--bg-surface)"
          stroke-width="1.8"
        />

        <!-- History hover targets -->
        <rect
          v-for="(pt, idx) in data.history"
          :key="`h-${pt.frameIdx}`"
          :x="xForHistory(idx) - histColW / 2"
          :y="PAD_T"
          :width="histColW"
          :height="PLOT_H"
          fill="transparent"
          class="bfc-hit"
          @mouseenter="onHoverHistory($event, idx)"
          @mousemove="onHoverHistory($event, idx)"
        />

        <!-- Forecast zone hover target -->
        <rect
          v-if="data.forecast24hPct !== null"
          :x="NOW_X"
          :y="PAD_T"
          :width="SVG_W - PAD_R - NOW_X"
          :height="PLOT_H"
          fill="transparent"
          class="bfc-hit"
          @mouseenter="onHoverForecast($event)"
          @mousemove="onHoverForecast($event)"
        />
      </svg>

      <div
        v-if="hovered"
        class="bfc-tooltip"
        :style="{ left: `${tooltipPos.x}px`, top: `${tooltipPos.y}px` }"
      >
        <div class="bfc-tt-time">{{ hovered.title }}</div>
        <div v-if="hovered.fillPct !== null" class="bfc-tt-val tabular-nums">
          <span class="bfc-tt-dot" :style="{ background: hovered.isForecast ? forecastColor : '#3B82F6' }" />
          <span>{{ hovered.isForecast ? t('forecastUi.chart.tooltipForecast') : t('forecastUi.chart.tooltipFill') }}</span>
          <strong>{{ hovered.fillPct }}%</strong>
        </div>
        <div v-else class="bfc-tt-empty">{{ t('forecastUi.status.noReading') }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatMilduraShort, type BinHistoryForecast } from '~/composables/useMilduraData'

const props = withDefaults(
  defineProps<{
    data: BinHistoryForecast
    compact?: boolean
  }>(),
  {
    compact: false
  }
)

const SVG_W = 520
const SVG_H = 190
const PAD_L = 36
const PAD_R = 14
const PAD_T = 18
const PAD_B = 26
const PLOT_W = SVG_W - PAD_L - PAD_R
const PLOT_H = SVG_H - PAD_T - PAD_B
const HISTORY_W = PLOT_W * 0.78
const NOW_X = PAD_L + HISTORY_W
const FORECAST_X = NOW_X + (PLOT_W - HISTORY_W) * 0.56

const areaGradId = computed(() => `bfc-grad-${props.data.binId.replace(/[^a-zA-Z0-9_-]/g, '')}`)

const { t, localeProperties } = useI18n()
const langTag = computed(() => localeProperties.value.language || 'en-AU')

const wrapRef = ref<HTMLElement | null>(null)
const tooltipPos = ref({ x: 8, y: 8 })
const hovered = ref<{
  title: string
  fillPct: number | null
  isForecast: boolean
  cx: number
} | null>(null)

const xForHistory = (idx: number): number => {
  const len = props.data.history.length
  if (len <= 1) return NOW_X
  return PAD_L + (idx / (len - 1)) * HISTORY_W
}

const yFor = (val: number): number => {
  const clamped = Math.max(0, Math.min(100, val))
  return PAD_T + (1 - clamped / 100) * PLOT_H
}

const histColW = computed(() => {
  const len = props.data.history.length
  if (len <= 1) return HISTORY_W
  return Math.max(8, HISTORY_W / (len - 1))
})

const forecastColor = computed(() => {
  if (!props.data.collectToday) return '#3DB82A'
  if ((props.data.forecast24hPct ?? 0) >= 60) return '#E04F40'
  return '#E59423'
})

const forecastZoneFill = computed(() => {
  if (!props.data.collectToday) return 'rgba(76, 209, 55, 0.06)'
  if ((props.data.forecast24hPct ?? 0) >= 60) return 'rgba(224, 79, 64, 0.07)'
  return 'rgba(242, 169, 59, 0.08)'
})

const historyLinePath = computed(() => {
  const parts: string[] = []
  let penDown = false
  props.data.history.forEach((pt, idx) => {
    if (pt.fillLevelPct === null) {
      penDown = false
      return
    }
    const x = xForHistory(idx).toFixed(1)
    const y = yFor(pt.fillLevelPct).toFixed(1)
    parts.push(`${penDown ? 'L' : 'M'}${x},${y}`)
    penDown = true
  })
  return parts.join(' ')
})

const historyAreaPath = computed(() => {
  const pts = props.data.history
    .map((pt, idx) => (pt.fillLevelPct !== null ? { x: xForHistory(idx), y: yFor(pt.fillLevelPct) } : null))
    .filter((v): v is { x: number; y: number } => v !== null)
  if (pts.length < 2) return ''
  const first = pts[0]!
  const last = pts[pts.length - 1]!
  const base = yFor(0).toFixed(1)
  const line = pts.map(p => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  return `M${first.x.toFixed(1)},${base} ${line} L${last.x.toFixed(1)},${base} Z`
})

const lastKnownPoint = computed(() => {
  for (let i = props.data.history.length - 1; i >= 0; i--) {
    const pt = props.data.history[i]
    if (pt && pt.fillLevelPct !== null) {
      return { x: xForHistory(i), y: yFor(pt.fillLevelPct) }
    }
  }
  return null
})

const startDateLabel = computed(() => {
  const first = props.data.history[0]
  return first ? formatMilduraShort(first.frameAt, langTag.value) : ''
})

const positionTooltip = (event: MouseEvent) => {
  const rect = wrapRef.value?.getBoundingClientRect()
  if (!rect) return
  const rawX = event.clientX - rect.left
  const rawY = event.clientY - rect.top
  const ttW = 165
  const x = rawX + ttW + 14 > rect.width ? Math.max(6, rawX - ttW - 10) : rawX + 12
  const y = Math.max(6, Math.min(rect.height - 68, rawY - 22))
  tooltipPos.value = { x, y }
}

const onHoverHistory = (event: MouseEvent, idx: number) => {
  const pt = props.data.history[idx]
  if (!pt) return
  const isNow = idx === props.data.history.length - 1
  hovered.value = {
    title: isNow
      ? `${t('forecastUi.chart.now')} · ${formatMilduraShort(pt.frameAt, langTag.value)}`
      : formatMilduraShort(pt.frameAt, langTag.value),
    fillPct: pt.fillLevelPct,
    isForecast: false,
    cx: xForHistory(idx)
  }
  positionTooltip(event)
}

const onHoverForecast = (event: MouseEvent) => {
  if (props.data.forecast24hPct === null) return
  hovered.value = {
    title: `${t('forecastUi.chart.next24h')} · ${formatMilduraShort(props.data.forecastAt, langTag.value)}`,
    fillPct: props.data.forecast24hPct,
    isForecast: true,
    cx: FORECAST_X
  }
  positionTooltip(event)
}
</script>

<style scoped>
.bfc-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bfc-head {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.bfc-title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.bfc-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-1);
}

.bfc-sub {
  font-size: 11px;
  color: var(--text-4);
}

.bfc-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.bfc-leg-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--text-3);
}

.bfc-swatch {
  width: 12px;
  height: 2.5px;
  border-radius: 2px;
  display: inline-block;
}

.bfc-swatch.is-history {
  background: #3B82F6;
}

.bfc-swatch.is-forecast {
  background: repeating-linear-gradient(
    to right,
    #F2A93B 0,
    #F2A93B 4px,
    transparent 4px,
    transparent 7px
  );
}

.bfc-swatch.is-target {
  background: repeating-linear-gradient(
    to right,
    var(--text-3) 0,
    var(--text-3) 3px,
    transparent 3px,
    transparent 6px
  );
}

.bfc-wrap {
  position: relative;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 6px 4px 2px;
}

.bfc-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.bfc-hit {
  cursor: crosshair;
}

.bfc-tooltip {
  position: absolute;
  pointer-events: none;
  z-index: 30;
  min-width: 148px;
  padding: 7px 9px;
  border-radius: 8px;
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-pop);
  font-size: 11.5px;
  color: var(--text-1);
}

.bfc-tt-time {
  font-weight: 600;
  margin-bottom: 3px;
}

.bfc-tt-val {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-2);
}

.bfc-tt-val strong {
  margin-left: auto;
  color: var(--text-1);
}

.bfc-tt-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}

.bfc-tt-empty {
  color: var(--text-3);
  font-style: italic;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}
</style>
