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

const { t, localeProperties } = useI18n()
const { bootstrapOffline, initConnectivityListeners } = useConnectivity()

useHead(() => ({
  htmlAttrs: {
    lang: localeProperties.value.language || 'ru-RU'
  },
  meta: [
    { name: 'description', content: t('meta.description') }
  ]
}))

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
