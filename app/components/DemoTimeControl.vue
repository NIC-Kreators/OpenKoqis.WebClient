<template>
  <div v-if="hasLoaded && currentFrameAt" class="dtc-bar" role="group" :aria-label="t('forecastUi.demoTime.groupAria')">
    <span class="dtc-dev-badge" :title="t('forecastUi.demoTime.badgeTitle')">
      <span class="dtc-dev-dot" />
      <span>{{ t('forecastUi.demoTime.badge') }}</span>
    </span>

    <span class="dtc-sep" aria-hidden="true" />

    <div class="dtc-btns">
      <button
        type="button"
        class="dtc-btn"
        :disabled="frameIndex <= 0"
        :title="t('forecastUi.demoTime.prevTitle')"
        :aria-label="t('forecastUi.demoTime.prevTitle')"
        @click="stepFrame(-1)"
      >
        <ChevronLeft :size="14" />
      </button>

      <button
        type="button"
        class="dtc-btn is-play"
        :class="{ 'is-active': isPlaying }"
        :title="isPlaying ? t('forecastUi.demoTime.pause') : t('forecastUi.demoTime.play')"
        :aria-label="isPlaying ? t('forecastUi.demoTime.pause') : t('forecastUi.demoTime.play')"
        @click="togglePlayback"
      >
        <Pause v-if="isPlaying" :size="13" />
        <Play v-else :size="13" />
      </button>

      <button
        type="button"
        class="dtc-btn"
        :disabled="frameIndex >= frameCount - 1"
        :title="t('forecastUi.demoTime.nextTitle')"
        :aria-label="t('forecastUi.demoTime.nextTitle')"
        @click="stepFrame(1)"
      >
        <ChevronRight :size="14" />
      </button>
    </div>

    <input
      type="range"
      class="dtc-range"
      :min="0"
      :max="Math.max(0, frameCount - 1)"
      :step="1"
      :value="frameIndex"
      :aria-label="t('forecastUi.demoTime.sliderAria')"
      @input="onScrub"
    >

    <span class="dtc-time tabular-nums" :title="t('forecastUi.demoTime.localTimeTitle')">
      {{ formatMilduraDateTime(currentFrameAt, localeProperties.language || 'en-AU') }}
    </span>

    <button
      type="button"
      class="dtc-hygiene"
      :class="{ 'is-on': hygieneRuleEnabled }"
      :aria-pressed="hygieneRuleEnabled"
      :title="t('forecastUi.demoTime.hygieneTitle')"
      @click="hygieneRuleEnabled = !hygieneRuleEnabled"
    >
      {{ t('forecastUi.demoTime.hygiene') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-vue-next'
import {
  formatMilduraDateTime,
  useMilduraData
} from '~/composables/useMilduraData'

const { t, localeProperties } = useI18n()

const {
  hasLoaded,
  frameIndex,
  frameCount,
  currentFrameAt,
  hygieneRuleEnabled,
  isPlaying,
  loadMilduraData,
  setFrameIndex,
  stepFrame,
  stopPlayback,
  togglePlayback
} = useMilduraData()

const onScrub = (e: Event) => {
  stopPlayback()
  setFrameIndex(Number((e.target as HTMLInputElement).value))
}

onMounted(() => {
  void loadMilduraData()
})

onUnmounted(() => {
  stopPlayback()
})
</script>

<style scoped>
.dtc-bar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px 4px 6px;
  border-radius: 10px;
  background: rgba(242, 169, 59, 0.08);
  border: 1px dashed rgba(242, 169, 59, 0.58);
  max-width: 100%;
  flex-shrink: 1;
  min-width: 0;
}

.dtc-dev-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
  border: 1px solid rgba(242, 169, 59, 0.35);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  white-space: nowrap;
  flex: none;
  cursor: help;
}

.dtc-dev-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #F2A93B;
  flex: none;
}

.dtc-sep {
  width: 1px;
  height: 16px;
  background: rgba(242, 169, 59, 0.35);
  flex: none;
}

.dtc-btns {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.dtc-btn {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--text-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.dtc-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-1);
}

.dtc-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.dtc-btn.is-play.is-active {
  background: var(--bg-nav-active);
  color: var(--text-nav-active);
}

.dtc-range {
  width: 96px;
  min-width: 56px;
  accent-color: #4CD137;
  cursor: pointer;
  height: 4px;
}

.dtc-time {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-1);
  white-space: nowrap;
}

.dtc-hygiene {
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-3);
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
}

.dtc-hygiene:hover {
  color: var(--text-1);
  border-color: var(--border-strong);
}

.dtc-hygiene.is-on {
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
  border-color: rgba(242, 169, 59, 0.38);
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1100px) {
  .dtc-range {
    display: none;
  }
}

@media (max-width: 820px) {
  .dtc-hygiene {
    display: none;
  }
}
</style>
