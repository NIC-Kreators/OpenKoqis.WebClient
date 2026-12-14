<template>
  <div class="telemetry-card" :class="{ 'is-compact': compact }">
    <!-- Ultrasonic / Fill Sensor Row -->
    <div class="tele-block">
      <div class="tele-head">
        <span class="tele-label">
          <Ruler :size="13" />
          <span>{{ t('sensorTelemetry.fillSection') }}</span>
        </span>
        <span class="pill" :class="fillBadgeClass">
          {{ fillStateText }}
        </span>
      </div>
      <div class="tele-kv">
        <span class="tele-k">{{ t('sensorTelemetry.distance') }}</span>
        <strong class="tele-v tabular-nums">{{ formattedDistance }}</strong>
      </div>
    </div>

    <!-- Smoke & Gas Sensor Block -->
    <div class="tele-block" :class="{ 'is-alarm-box': smokeState === 'alarm' }">
      <div class="tele-head">
        <span class="tele-label">
          <Flame :size="13" />
          <span>{{ t('sensorTelemetry.smokeSection') }}</span>
        </span>
        <span
          class="pill"
          :class="[smokeBadgeClass, { 'is-pulsing': smokeState === 'alarm' }]"
        >
          {{ smokeStateText }}
        </span>
      </div>

      <div class="tele-pair">
        <div class="tele-kv">
          <span class="tele-k">{{ t('sensorTelemetry.smokeValue') }}</span>
          <strong class="tele-v tabular-nums">
            {{ telemetry.smokeLevel != null ? telemetry.smokeLevel : '—' }}
          </strong>
        </div>
        <div class="tele-kv">
          <span class="tele-k">{{ t('sensorTelemetry.smokeBaseline') }}</span>
          <strong class="tele-v tabular-nums">
            {{ telemetry.smokeBaseline != null ? telemetry.smokeBaseline : '—' }}
          </strong>
        </div>
      </div>
    </div>

    <!-- Device Uptime & Clients -->
    <div class="tele-foot">
      <div class="tele-meta-item">
        <Clock :size="13" />
        <span class="tele-k">{{ t('sensorTelemetry.uptime') }}:</span>
        <strong class="tele-v tabular-nums">{{ formattedUptime }}</strong>
      </div>
      <div
        v-if="telemetry.connectedClients != null"
        class="tele-meta-item"
      >
        <Wifi :size="13" />
        <span class="tele-k">{{ t('sensorTelemetry.clients') }}:</span>
        <strong class="tele-v tabular-nums">{{ telemetry.connectedClients }}</strong>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Clock, Flame, Ruler, Wifi } from 'lucide-vue-next'
import type { BinTelemetryDto, FillSensorState, SmokeSensorState } from '~/api/types'

const props = withDefaults(
  defineProps<{
    telemetry: BinTelemetryDto
    compact?: boolean
  }>(),
  {
    compact: false
  }
)

const { t } = useI18n()

const fillState = computed<FillSensorState>(() => {
  if (props.telemetry.fillState) return props.telemetry.fillState
  if (props.telemetry.isFault) return 'error'
  if (props.telemetry.fillLevelPct >= 90) return 'full'
  if (props.telemetry.fillLevelPct >= 70) return 'warn'
  return 'ok'
})

const fillBadgeClass = computed(() => {
  if (fillState.value === 'full') return 'danger'
  if (fillState.value === 'warn') return 'amber'
  if (fillState.value === 'ok') return 'green'
  return 'muted'
})

const fillStateText = computed(() => t(`sensorTelemetry.fillState.${fillState.value}`))

const formattedDistance = computed(() => {
  const d = props.telemetry.distanceCm
  if (d == null || d < 0) return `— ${t('sensorTelemetry.distanceUnit')}`
  return `${d.toFixed(1)} ${t('sensorTelemetry.distanceUnit')}`
})

const smokeState = computed<SmokeSensorState>(() => {
  if (props.telemetry.smokeState) return props.telemetry.smokeState
  return props.telemetry.isSmokeDetected ? 'alarm' : 'ok'
})

const smokeBadgeClass = computed(() => {
  if (smokeState.value === 'alarm') return 'danger'
  if (smokeState.value === 'warn') return 'amber'
  if (smokeState.value === 'ok') return 'green'
  return 'muted'
})

const smokeStateText = computed(() => {
  if (smokeState.value === 'warmup' && (props.telemetry.smokeWarmupLeftSec ?? 0) > 0) {
    return t('sensorTelemetry.warmupLeft', { sec: props.telemetry.smokeWarmupLeftSec })
  }
  return t(`sensorTelemetry.smokeState.${smokeState.value}`)
})

const formattedUptime = computed(() => {
  const sec = props.telemetry.uptimeSec
  if (sec == null || sec < 0) return '—'
  const days = Math.floor(sec / 86400)
  const hours = Math.floor((sec % 86400) / 3600)
  const mins = Math.floor((sec % 3600) / 60)
  if (days > 0) return t('sensorTelemetry.uptimeDays', { d: days, h: hours })
  if (hours > 0) return t('sensorTelemetry.uptimeHours', { h: hours, m: mins })
  if (mins > 0) return t('sensorTelemetry.uptimeMins', { m: mins })
  return t('sensorTelemetry.uptimeSecs', { s: sec })
})
</script>

<style scoped>
.telemetry-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tele-block {
  padding: 11px 13px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tele-block.is-alarm-box {
  border-color: var(--danger);
  background: var(--badge-danger-bg);
}

.tele-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tele-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-2);
}

.tele-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.tele-kv {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
}

.tele-k {
  color: var(--text-3);
}

.tele-v {
  color: var(--text-1);
  font-weight: 600;
}

.tele-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 12px;
  border-radius: 9px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  font-size: 12px;
}

.tele-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-3);
}

.pill {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
  padding: 2.5px 8px;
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

.pill.danger {
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

.pill.muted {
  background: var(--badge-muted-bg);
  color: var(--badge-muted-ink);
}

.pill.is-pulsing {
  animation: okBlink 1.1s ease-in-out infinite;
}

.telemetry-card.is-compact .tele-block {
  padding: 9px 11px;
  gap: 6px;
}

.telemetry-card.is-compact .tele-foot {
  padding: 7px 10px;
}
</style>
