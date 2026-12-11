<template>
  <div class="truck-backdrop-root" :class="[`mode-${mode}`]" :style="{ opacity: dim }" aria-hidden="true">
    <!-- Loading Hero Video (with static poster & reduced-motion fallback) -->
    <video
      v-if="mode === 'video'"
      ref="videoRef"
      class="truck-media truck-video"
      src="/media/truck-loading.mp4"
      autoplay
      muted
      playsinline
      preload="auto"
      @ended="$emit('video-ended')"
    />

    <!-- Full-face Front Static Backdrop (Login) -->
    <img
      v-else-if="mode === 'front'"
      class="truck-media truck-front-img"
      src="/media/truck-front.jpg"
      alt=""
    />

    <!-- Right-weighted 3/4 Backdrop (Root Admin Wizard), color-matched to front shot -->
    <img
      v-else
      class="truck-media truck-wizard-img"
      src="/media/truck-wizard.jpg"
      alt=""
    />

    <!-- Soft edge vignette so image edges melt seamlessly into #050605 on any aspect ratio -->
    <div class="edge-vignette" />
    <div v-if="mode === 'wizard'" class="wizard-scrim" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

withDefaults(
  defineProps<{
    mode?: 'video' | 'front' | 'wizard'
    dim?: number
  }>(),
  {
    mode: 'front',
    dim: 1
  }
)

defineEmits<{
  (e: 'video-ended'): void
}>()

const videoRef = ref<HTMLVideoElement | null>(null)

const replay = () => {
  if (!videoRef.value) return
  videoRef.value.currentTime = 0
  void videoRef.value.play()
}

defineExpose({ replay })
</script>

<style scoped>
.truck-backdrop-root {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #050605;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
}

.truck-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
  display: block;
}

.truck-front-img {
  object-position: center center;
}

/* Color-match the cooler 3/4 shot to the front shot's neutral white tone */
.truck-wizard-img {
  object-position: 72% 58%;
  filter: brightness(1.14) contrast(1.05) saturate(0.94);
}

.edge-vignette {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, #050605 0%, rgba(5, 6, 5, 0) 22%, rgba(5, 6, 5, 0) 84%, #050605 100%),
    radial-gradient(ellipse 85% 85% at 50% 55%, rgba(5, 6, 5, 0) 58%, rgba(5, 6, 5, 0.78) 100%);
}

.wizard-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    #050605 0%,
    rgba(5, 6, 5, 0.95) 36%,
    rgba(5, 6, 5, 0.52) 56%,
    rgba(5, 6, 5, 0) 76%
  );
}

@media (prefers-reduced-motion: reduce) {
  .truck-video {
    display: none;
  }
  .mode-video {
    background: #050605 url('/media/truck-front.jpg') center center / cover no-repeat;
  }
}
</style>
