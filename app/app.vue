<template>
  <div class="openkoqis-app">
    <OfflineScreen v-if="bootstrapOffline" />
    <NuxtLayout v-else>
      <NuxtPage />
    </NuxtLayout>
    <AppToastStack />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useConnectivity } from '~/composables/useConnectivity'

const { bootstrapOffline, initConnectivityListeners } = useConnectivity()

onMounted(() => {
  initConnectivityListeners()
})
</script>

<style>
.openkoqis-app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>
