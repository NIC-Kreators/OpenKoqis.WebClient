<template>
  <div class="offline-page">
    <TruckBackdrop mode="wizard" :dim="truckDim" />

    <div class="offline-layout">
      <header class="offline-header">
        <OpenKoqisLogo :dark="true" :size="24" />
      </header>

      <main class="offline-main" role="alert" aria-live="polite">
        <div
          class="bsod-face"
          :class="{
            'is-restored': viewState === 'restored',
            'is-checking': viewState === 'checking'
          }"
          aria-hidden="true"
        >
          {{ faceGlyph }}
        </div>

        <h1 class="bsod-title">{{ headingText }}</h1>

        <p class="bsod-lead">{{ descriptionText }}</p>

        <div class="bsod-progress tabular-nums">
          <span>{{ progressText }}</span>
          <template v-if="viewState === 'server-down'">
            <span class="bsod-sep">·</span>
            <button
              type="button"
              class="bsod-link"
              @click="autoPaused = !autoPaused"
            >
              {{ autoPaused ? 'Возобновить' : 'Пауза' }}
            </button>
          </template>
        </div>

        <div class="bsod-actions">
          <button
            v-if="viewState === 'restored'"
            type="button"
            class="btn-retry"
            @click="finishRecovery"
          >
            <span>Открыть систему</span>
          </button>
          <button
            v-else-if="viewState === 'checking'"
            type="button"
            class="btn-retry"
            disabled
          >
            <Loader2 :size="16" class="spin" />
            <span>Проверяем…</span>
          </button>
          <button
            v-else
            type="button"
            class="btn-retry"
            @click="retryNow"
          >
            <RefreshCw :size="16" />
            <span>{{ viewState === 'no-internet' ? 'Проверить снова' : 'Повторить сейчас' }}</span>
          </button>
        </div>

        <div class="bsod-meta">
          <p v-if="lastCheckedAt" class="bsod-meta-line tabular-nums">
            Последняя проверка: {{ lastCheckedAt }}
          </p>
          <p class="bsod-meta-line">
            {{ helperNote }}
          </p>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Loader2, RefreshCw } from 'lucide-vue-next'
import { useAuth } from '~/composables/useAuth'
import { useConnectivity } from '~/composables/useConnectivity'

const RETRY_INTERVALS = [10, 15, 20, 30]

const route = useRoute()
const router = useRouter()
const { loadAuthState, restoreSession, isAuthenticated, currentUser, needsCredentialSetup } = useAuth()
const { status, lastCheckedAt, markChecking, setBootstrapOffline, markOnline } = useConnectivity()

const attemptIndex = ref(0)
const countdown = ref(RETRY_INTERVALS[0] ?? 15)
const autoPaused = ref(false)
const restored = ref(false)
const isChecking = ref(false)
let tickTimer: ReturnType<typeof setInterval> | null = null
let redirectTimer: ReturnType<typeof setTimeout> | null = null

const viewState = computed<'server-down' | 'no-internet' | 'checking' | 'restored'>(() => {
  if (restored.value) return 'restored'
  if (isChecking.value || status.value === 'checking') return 'checking'
  if (status.value === 'no-internet') return 'no-internet'
  return 'server-down'
})

const truckDim = computed(() => {
  if (viewState.value === 'restored') return 0.9
  if (viewState.value === 'checking') return 0.42
  return 0.22
})

const faceGlyph = computed(() => {
  if (viewState.value === 'restored') return ':)'
  return ':('
})

const headingText = computed(() => {
  switch (viewState.value) {
    case 'restored':
      return 'Связь восстановлена.'
    case 'checking':
      return 'Проверяем соединение…'
    case 'no-internet':
      return 'Нет подключения к сети.'
    default:
      return 'Нет связи с сервером.'
  }
})

const descriptionText = computed(() => {
  switch (viewState.value) {
    case 'restored':
      return 'Сервер снова отвечает. Сейчас автоматически откроем систему.'
    case 'checking':
      return 'Пытаемся подключиться к OpenKoqis. Это займёт пару секунд.'
    case 'no-internet':
      return 'Похоже, устройство не подключено к интернету. Как только сеть появится, OpenKoqis подключится сам.'
    default:
      return 'Не удалось подключиться к OpenKoqis. Мы продолжим проверять соединение и откроем систему автоматически, как только сервер ответит.'
  }
})

const progressText = computed(() => {
  switch (viewState.value) {
    case 'restored':
      return 'Подключено · переходим…'
    case 'checking':
      return 'Отправляем запрос…'
    case 'no-internet':
      return 'Ожидаем подключение к сети'
    default:
      return autoPaused.value
        ? 'Автопроверка на паузе'
        : `Повторная проверка через ${countdown.value} с`
  }
})

const helperNote = computed(() => {
  if (viewState.value === 'no-internet') {
    return 'Проверьте Wi-Fi или мобильную сеть на устройстве.'
  }
  return 'Если проблема сохраняется, обратитесь к администратору.'
})

const resolveNextPath = (isRootConfigured: boolean): string | null => {
  if (!isRootConfigured) {
    return route.path === '/setup/root-admin' ? null : '/setup/root-admin'
  }
  if (isAuthenticated.value && needsCredentialSetup.value) {
    const setupPath = currentUser.value?.isRoot ? '/setup/root-admin' : '/invite'
    return route.path === setupPath ? null : setupPath
  }
  if (route.path === '/invite' || route.path.startsWith('/invite/')) {
    return null
  }
  if (route.path === '/' || route.path === '/setup/root-admin') {
    return isAuthenticated.value ? '/dashboard' : '/login'
  }
  if (route.path === '/login' && isAuthenticated.value) {
    return '/dashboard'
  }
  if (route.path !== '/login' && !isAuthenticated.value) {
    return '/login'
  }
  return null
}

let pendingIsRootConfigured = true

const finishRecovery = async () => {
  if (redirectTimer) {
    clearTimeout(redirectTimer)
    redirectTimer = null
  }
  setBootstrapOffline(false)
  const target = resolveNextPath(pendingIsRootConfigured)
  if (target) {
    await router.replace(target)
  }
}

const retryNow = async () => {
  if (isChecking.value || restored.value) return
  isChecking.value = true
  markChecking()

  const state = await loadAuthState(true)
  isChecking.value = false

  if (state.apiReachable) {
    pendingIsRootConfigured = state.isRootConfigured
    if (state.isRootConfigured) {
      await restoreSession()
    }
    markOnline({ silent: true })
    restored.value = true
    redirectTimer = setTimeout(() => {
      void finishRecovery()
    }, 850)
    return
  }

  attemptIndex.value = Math.min(attemptIndex.value + 1, RETRY_INTERVALS.length - 1)
  countdown.value = RETRY_INTERVALS[attemptIndex.value] ?? 15
}

const onBrowserOnline = () => {
  if (!isChecking.value && !restored.value) {
    void retryNow()
  }
}

onMounted(() => {
  if (!import.meta.client) return
  window.addEventListener('online', onBrowserOnline)
  tickTimer = setInterval(() => {
    if (viewState.value !== 'server-down' || autoPaused.value) return
    countdown.value -= 1
    if (countdown.value <= 0) {
      void retryNow()
    }
  }, 1000)
})

onUnmounted(() => {
  if (import.meta.client) {
    window.removeEventListener('online', onBrowserOnline)
  }
  if (tickTimer) clearInterval(tickTimer)
  if (redirectTimer) clearTimeout(redirectTimer)
})
</script>

<style scoped>
.offline-page {
  position: relative;
  width: 100%;
  min-height: 100vh;
  background: #050605;
  color: #F2F5F1;
  font-family: var(--font-sans);
  overflow: hidden;
}

.offline-layout {
  position: relative;
  z-index: 2;
  min-height: 100vh;
  max-width: 720px;
  padding: 48px clamp(28px, 7vw, 96px) 56px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.offline-header {
  display: flex;
  align-items: center;
}

.offline-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 22px;
}

.bsod-face {
  font-family: var(--font-sans);
  font-size: clamp(84px, 11vw, 124px);
  font-weight: 300;
  line-height: 0.95;
  letter-spacing: -0.04em;
  color: #F2F5F1;
  user-select: none;
  margin-bottom: 6px;
  transition: color 0.3s ease, opacity 0.3s ease;
}

.bsod-face.is-checking {
  opacity: 0.65;
}

.bsod-face.is-restored {
  color: #4CD137;
}

.bsod-title {
  margin: 0;
  font-family: var(--font-brand);
  font-weight: 600;
  font-size: clamp(24px, 3vw, 34px);
  line-height: 1.2;
  letter-spacing: -0.025em;
  color: #F2F5F1;
}

.bsod-lead {
  margin: -4px 0 0;
  font-size: 16.5px;
  line-height: 1.6;
  color: #C3CBC4;
  max-width: 520px;
}

.bsod-progress {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 15px;
  color: #8F9990;
}

.bsod-sep {
  opacity: 0.45;
}

.bsod-link {
  border: none;
  background: transparent;
  padding: 0;
  color: #C3CBC4;
  font: 500 15px var(--font-sans);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 4px;
  transition: color 0.15s ease;
}

.bsod-link:hover {
  color: #F2F5F1;
}

.bsod-actions {
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.btn-retry {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 46px;
  padding: 0 22px;
  border-radius: 10px;
  border: none;
  background: #4CD137;
  color: #071209;
  font: 600 15px var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.08s ease;
}

.btn-retry:hover:not(:disabled) {
  background: #3DB82A;
}

.btn-retry:active:not(:disabled) {
  transform: translateY(1px);
}

.btn-retry:disabled {
  opacity: 0.65;
  cursor: wait;
}

.bsod-meta {
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  width: 100%;
  max-width: 440px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.bsod-meta-line {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: #667067;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

.spin {
  animation: okSpin 0.85s linear infinite;
}

@keyframes okSpin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 600px) {
  .offline-layout {
    padding: 32px 24px 40px;
  }
}
</style>
