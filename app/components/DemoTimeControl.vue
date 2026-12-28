<template>
  <div v-if="hasLoaded && currentFrameAt" class="dtc-bar" role="group" aria-label="Demo date and time">
    <div class="dtc-btns">
      <button
        type="button"
        class="dtc-btn"
        :disabled="frameIndex <= 0"
        title="Previous reading (-6h)"
        aria-label="Previous time step"
        @click="stepFrame(-1)"
      >
        <ChevronLeft :size="14" />
      </button>

      <button
        type="button"
        class="dtc-btn is-play"
        :class="{ 'is-active': isPlaying }"
        :title="isPlaying ? 'Pause' : 'Play'"
        :aria-label="isPlaying ? 'Pause time replay' : 'Play time replay'"
        @click="togglePlayback"
      >
        <Pause v-if="isPlaying" :size="13" />
        <Play v-else :size="13" />
      </button>

      <button
        type="button"
        class="dtc-btn"
        :disabled="frameIndex >= frameCount - 1"
        title="Next reading (+6h)"
        aria-label="Next time step"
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
      aria-label="Select date and time"
      @input="onScrub"
    >

    <span class="dtc-time tabular-nums" :title="`Mildura local time (Australia/Melbourne)`">
      {{ formatMilduraDateTime(currentFrameAt) }}
    </span>

    <button
      type="button"
      class="dtc-hygiene"
      :class="{ 'is-on': hygieneRuleEnabled }"
      :aria-pressed="hygieneRuleEnabled"
      title="Also flag bins not emptied for 72h+"
      @click="hygieneRuleEnabled = !hygieneRuleEnabled"
    >
      72h hygiene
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
  padding: 4px 8px 4px 5px;
  border-radius: 10px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  max-width: 100%;
  flex-shrink: 1;
  min-width: 0;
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
