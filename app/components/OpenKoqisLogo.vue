<template>
  <div
    role="img"
    aria-label="OpenKoqis"
    class="ok-logo-root"
    :class="{ 'is-loading': loading }"
    :style="containerStyle"
  >
    <svg
      viewBox="0 0 64 38"
      :width="iconWidth"
      :height="size"
      aria-hidden="true"
      class="ok-logo-svg"
    >
      <defs>
        <mask :id="wheelMaskId">
          <rect x="0" y="0" width="64" height="38" fill="white" />
          <circle cx="16.5" cy="29" r="6.8" fill="black" />
          <circle cx="48.5" cy="29" r="6.8" fill="black" />
        </mask>
      </defs>

      <!-- Speed streaks (loader / in-motion mode) -->
      <g v-if="loading" class="ok-speed-lines" :stroke="truckColor" stroke-linecap="round">
        <line class="ok-streak ok-streak-1" x1="0" y1="8.5" x2="7.5" y2="8.5" stroke-width="2" />
        <line class="ok-streak ok-streak-2" x1="-1" y1="15" x2="5.5" y2="15" stroke-width="1.8" />
        <line class="ok-streak ok-streak-3" x1="1" y1="21.5" x2="6.5" y2="21.5" stroke-width="1.6" />
      </g>

      <!-- Whole truck rig (tilts & bounces as a unit in cartoon motion) -->
      <g class="ok-truck-rig">
        <!-- Forward-leaning truck body with clean wheel-well cutouts -->
        <g class="ok-truck-body" :mask="`url(#${wheelMaskId})`">
          <!-- Cargo box (~14° forward slant, dominant proportion) -->
          <path
            d="M 14.2 4.5 H 41.8 Q 44.5 4.5 43.9 7.2 L 39.8 24.4 Q 39.3 26.5 37.1 26.5 H 8.8 Q 6.1 26.5 6.7 23.8 L 10.6 7.2 Q 11.2 4.5 14.2 4.5 Z"
            :fill="truckColor"
          />
          <!-- Compact cab (shorter & narrower, angled windshield) -->
          <path
            d="M 45.2 12 H 50.6 Q 52.4 12 53.6 13.5 L 57.5 19.2 Q 58.4 20.5 58 22.1 L 57.4 24.7 Q 57 26.5 55.1 26.5 H 41.4 L 44.3 13.6 Q 44.6 12 45.2 12 Z"
            :fill="truckColor"
          />
        </g>

        <!-- Hollow wheels -->
        <g class="ok-wheel ok-wheel-rear">
          <circle cx="16.5" cy="29" r="4.4" fill="none" :stroke="truckColor" stroke-width="2.5" />
          <circle
            v-if="loading"
            class="ok-wheel-rim"
            cx="16.5"
            cy="29"
            r="2"
            fill="none"
            :stroke="truckColor"
            stroke-width="1.2"
            stroke-dasharray="3 3.3"
            stroke-linecap="round"
          />
        </g>

        <g class="ok-wheel ok-wheel-front">
          <circle cx="48.5" cy="29" r="4.4" fill="none" :stroke="truckColor" stroke-width="2.5" />
          <circle
            v-if="loading"
            class="ok-wheel-rim"
            cx="48.5"
            cy="29"
            r="2"
            fill="none"
            :stroke="truckColor"
            stroke-width="1.2"
            stroke-dasharray="3 3.3"
            stroke-linecap="round"
          />
        </g>
      </g>

      <!-- Scrolling road dash (loader / in-motion mode) -->
      <line
        v-if="loading"
        class="ok-road-line"
        x1="3"
        y1="36.2"
        x2="60"
        y2="36.2"
        :stroke="truckColor"
        stroke-opacity="0.35"
        stroke-width="1.4"
        stroke-linecap="round"
        stroke-dasharray="5 6"
      />
    </svg>

    <span
      aria-hidden="true"
      class="ok-logo-text"
      :class="{ 'is-hidden': iconOnly }"
      :style="textStyle"
    >
      <span :style="{ color: inkColor }">open</span><span style="color: #4CD137">koqis</span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    dark?: boolean
    size?: number
    iconOnly?: boolean
    loading?: boolean
    color?: string
  }>(),
  {
    dark: true,
    size: 28,
    iconOnly: false,
    loading: false,
    color: ''
  }
)

const truckColor = computed(() => props.color || '#4CD137')

const wheelMaskId = `ok-wheel-mask-${useId()}`

const iconWidth = computed(() => Math.round((props.size * 64) / 38))
const fontSize = computed(() => Math.round(props.size * 0.78))
const gap = computed(() => Math.round(props.size * 0.36))
const inkColor = computed(() => (props.dark ? '#F2F5F1' : '#0E1410'))

const containerStyle = computed(() => ({
  display: 'inline-flex',
  alignItems: 'center',
  userSelect: 'none' as const
}))

const textStyle = computed(() => ({
  fontFamily: "'Days One', system-ui, sans-serif",
  fontWeight: 700,
  fontSize: `${fontSize.value}px`,
  letterSpacing: '0.02em',
  lineHeight: 1,
  marginLeft: props.iconOnly ? '0px' : `${gap.value}px`
}))
</script>

<style scoped>
.ok-logo-svg {
  display: block;
  flex-shrink: 0;
  overflow: visible;
}

.ok-logo-text {
  display: inline-block;
  white-space: nowrap;
  overflow: hidden;
  max-width: 200px;
  opacity: 1;
  transform: translateX(0);
  transition:
    max-width 0.24s cubic-bezier(0.2, 0.8, 0.2, 1),
    margin-left 0.24s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.18s ease,
    transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1);
  will-change: max-width, opacity, transform;
}

.ok-logo-text.is-hidden {
  max-width: 0;
  opacity: 0;
  transform: translateX(-6px);
  pointer-events: none;
}

.ok-logo-root.is-loading .ok-truck-rig {
  transform-box: fill-box;
  transform-origin: 50% 88%;
  animation: okCartoonDrive 0.68s ease-in-out infinite;
}

.ok-logo-root.is-loading .ok-truck-body {
  transform-box: fill-box;
  transform-origin: center bottom;
  animation: okCartoonSquash 0.68s ease-in-out infinite;
}

.ok-logo-root.is-loading .ok-wheel-rim {
  transform-box: fill-box;
  transform-origin: center;
  animation: okWheelSpin 0.42s linear infinite;
}

.ok-logo-root.is-loading .ok-streak {
  animation: okSpeedStreak 0.65s ease-out infinite;
}

.ok-logo-root.is-loading .ok-streak-2 {
  animation-delay: 0.2s;
}

.ok-logo-root.is-loading .ok-streak-3 {
  animation-delay: 0.4s;
}

.ok-logo-root.is-loading .ok-road-line {
  animation: okRoadScroll 0.38s linear infinite;
}

@keyframes okCartoonDrive {
  0%,
  100% {
    transform: translateY(0) rotate(-3.2deg) skewX(-3deg);
  }
  30% {
    transform: translateY(-1.8px) rotate(-5.2deg) skewX(-5deg);
  }
  65% {
    transform: translateY(0.4px) rotate(-1.4deg) skewX(-1.5deg);
  }
}

@keyframes okCartoonSquash {
  0%,
  100% {
    transform: scaleX(1) scaleY(1);
  }
  30% {
    transform: scaleX(1.03) scaleY(0.96);
  }
  65% {
    transform: scaleX(0.98) scaleY(1.02);
  }
}

@keyframes okWheelSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes okSpeedStreak {
  0% {
    transform: translateX(4px);
    opacity: 0;
  }
  25% {
    opacity: 0.9;
  }
  100% {
    transform: translateX(-7px);
    opacity: 0;
  }
}

@keyframes okRoadScroll {
  from {
    stroke-dashoffset: 0;
  }
  to {
    stroke-dashoffset: 11;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ok-logo-text {
    transition: none;
  }

  .ok-logo-root.is-loading .ok-truck-rig,
  .ok-logo-root.is-loading .ok-truck-body,
  .ok-logo-root.is-loading .ok-wheel-rim,
  .ok-logo-root.is-loading .ok-streak,
  .ok-logo-root.is-loading .ok-road-line {
    animation: none;
  }
}
</style>
