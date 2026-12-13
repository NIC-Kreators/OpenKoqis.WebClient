<template>
  <div class="openkoqis-app">
    <Transition name="ok-fade" mode="out-in">
      <OfflineScreen v-if="bootstrapOffline" key="offline" />
      <NuxtLayout v-else key="app">
        <NuxtPage />
      </NuxtLayout>
    </Transition>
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
