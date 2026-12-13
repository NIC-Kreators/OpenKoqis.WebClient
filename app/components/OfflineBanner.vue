<template>
  <Transition name="ok-slide-down">
    <div
      v-if="visible"
      class="offline-banner"
      :class="{
        'is-dark': dark,
        'is-amber': status === 'no-internet'
      }"
      role="status"
    >
      <div class="banner-left">
        <WifiOff :size="16" class="banner-icon" />
        <span>
          <strong>{{ bannerTitle }}</strong>
          <span class="banner-sub">{{ bannerSubtitle }}</span>
        </span>
      </div>

      <button
        type="button"
        class="banner-btn"
        :disabled="isRetrying"
        @click="handleRetry"
      >
        <RefreshCw :size="13" :class="{ spin: isRetrying }" />
        <span>{{ isRetrying ? t('offline.bannerChecking') : t('common.retry') }}</span>
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { RefreshCw, WifiOff } from 'lucide-vue-next'
import { useConnectivity } from '~/composables/useConnectivity'

const props = withDefaults(
  defineProps<{
    dark?: boolean
    onRetry?: () => void | Promise<void>
  }>(),
  {
    dark: false,
    onRetry: undefined
  }
)

const { t } = useI18n()
const { status, isOffline, bootstrapOffline, lastSyncedAt } = useConnectivity()
const isRetrying = ref(false)

const visible = computed(() => isOffline.value && !bootstrapOffline.value)

const bannerTitle = computed(() =>
  status.value === 'no-internet' ? t('offline.bannerTitleNoInternet') : t('offline.bannerTitleServerDown')
)

const bannerSubtitle = computed(() => {
  const synced = lastSyncedAt.value
    ? `${t('offline.bannerSyncedAt', { time: lastSyncedAt.value })} `
    : `${t('offline.bannerSyncedFallback')} `
  return status.value === 'no-internet'
    ? `${synced}${t('offline.bannerAutoReconnect')}`
    : `${synced}${t('offline.bannerChangesUnavailable')}`
})

const handleRetry = async () => {
  if (isRetrying.value) return
  isRetrying.value = true
  try {
    if (props.onRetry) {
      await props.onRetry()
    }
  } finally {
    isRetrying.value = false
  }
}
</script>

<style scoped>
.offline-banner {
  padding: 10px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 13px;
  background: #FEF2F2;
  border-bottom: 1px solid #FECACA;
  color: #991B1B;
}

.offline-banner.is-amber {
  background: #FFFBEB;
  border-bottom-color: #FDE68A;
  color: #92400E;
}

.offline-banner.is-dark {
  background: rgba(224, 79, 64, 0.11);
  border-bottom-color: rgba(224, 79, 64, 0.26);
  color: #FFD5D0;
}

.offline-banner.is-dark.is-amber {
  background: rgba(242, 169, 59, 0.11);
  border-bottom-color: rgba(242, 169, 59, 0.28);
  color: #FDE68A;
}

.banner-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.banner-icon {
  flex: none;
}

.banner-sub {
  margin-left: 6px;
  opacity: 0.82;
  font-size: 12.5px;
}

.banner-btn {
  padding: 5px 12px;
  border-radius: 8px;
  border: 1px solid rgba(153, 27, 27, 0.22);
  background: rgba(255, 255, 255, 0.85);
  color: inherit;
  font: 600 12px var(--font-sans);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background-color 0.15s ease;
}

.banner-btn:hover:not(:disabled) {
  background: #FFFFFF;
}

.offline-banner.is-dark .banner-btn {
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.08);
}

.offline-banner.is-dark .banner-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.16);
}

.banner-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.spin {
  animation: okSpin 0.85s linear infinite;
}

@keyframes okSpin {
  to {
    transform: rotate(360deg);
  }
}
</style>
