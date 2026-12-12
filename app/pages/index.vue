<template>
  <div class="loading-page">
    <TruckBackdrop mode="video" :dim="1" @video-ended="proceed" />

    <div class="loading-brand">
      <OpenKoqisLogo :dark="true" :size="34" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '~/composables/useAuth'
import { useConnectivity } from '~/composables/useConnectivity'

definePageMeta({ layout: false })

const router = useRouter()
const { isRootConfigured, rootStatusKnown, isAuthenticated, currentUser, needsCredentialSetup } = useAuth()
const { bootstrapOffline } = useConnectivity()

let redirected = false
let fallbackTimer: ReturnType<typeof setTimeout> | null = null

const proceed = () => {
  if (redirected || bootstrapOffline.value) return
  redirected = true
  if (fallbackTimer) {
    clearTimeout(fallbackTimer)
    fallbackTimer = null
  }

  if (rootStatusKnown.value && isRootConfigured.value === false) {
    void router.replace('/setup/root-admin')
    return
  }
  if (isAuthenticated.value && needsCredentialSetup.value) {
    void router.replace(currentUser.value?.isRoot ? '/setup/root-admin' : '/invite')
    return
  }
  void router.replace(isAuthenticated.value ? '/dashboard' : '/login')
}

onMounted(() => {
  if (!import.meta.client) return
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  fallbackTimer = setTimeout(proceed, reducedMotion ? 600 : 3600)
})

onUnmounted(() => {
  if (fallbackTimer) clearTimeout(fallbackTimer)
})
</script>

<style scoped>
.loading-page {
  position: relative;
  width: 100%;
  min-height: 100vh;
  background: #050605;
  overflow: hidden;
}

.loading-brand {
  position: absolute;
  top: 14%;
  left: 0;
  right: 0;
  z-index: 2;
  display: flex;
  justify-content: center;
  opacity: 0;
  animation: okFade 0.8s ease-out 0.7s forwards;
}
</style>
