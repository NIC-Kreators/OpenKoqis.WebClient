<template>
  <div class="offline-page">
    <TruckBackdrop mode="front" :dim="truckDim" />

    <div class="offline-stage">
      <header class="offline-topbar">
        <OpenKoqisLogo :dark="true" :size="24" />
      </header>

      <div class="offline-card" role="alert" aria-live="polite">
        <div class="status-orb" :class="orbTone">
          <Check v-if="viewState === 'restored'" :size="28" />
          <Loader2 v-else-if="viewState === 'checking'" :size="26" class="spin" />
          <WifiOff v-else-if="viewState === 'no-internet'" :size="28" />
          <CloudOff v-else :size="28" />
        </div>

        <h1 class="offline-title">{{ headingText }}</h1>
        <p class="offline-desc">{{ descriptionText }}</p>

        <div class="offline-meta">
          <span class="meta-left">
            <span class="meta-dot" :class="orbTone" />
            <span>{{ metaLeftText }}</span>
          </span>
          <button
            v-if="viewState === 'server-down'"
            type="button"
            class="text-btn"
            @click="autoPaused = !autoPaused"
          >
            {{ autoPaused ? 'Возобновить' : 'Пауза' }}
          </button>
          <span v-else-if="lastCheckedAt">{{ lastCheckedAt }}</span>
        </div>

        <div class="offline-actions">
          <button
            v-if="viewState === 'restored'"
            type="button"
            class="btn-primary full"
            @click="finishRecovery"
          >
            <span>Открыть систему</span>
          </button>
          <button
            v-else-if="viewState === 'checking'"
            type="button"
            class="btn-primary full"
            disabled
          >
            <Loader2 :size="16" class="spin" />
            <span>Проверяем…</span>
          </button>
          <button
            v-else
            type="button"
            class="btn-primary full"
            @click="retryNow"
          >
            <RefreshCw :size="16" />
            <span>{{ viewState === 'no-internet' ? 'Проверить снова' : 'Повторить попытку' }}</span>
          </button>
        </div>
      </div>

      <footer class="offline-footer">{{ footerText }}</footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Check, CloudOff, Loader2, RefreshCw, WifiOff } from 'lucide-vue-next'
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
  if (viewState.value === 'restored') return 0.72
  if (viewState.value === 'checking') return 0.34
  return 0.16
})

const orbTone = computed(() => {
  if (viewState.value === 'restored') return 'green'
  if (viewState.value === 'checking' || viewState.value === 'no-internet') return 'amber'
  return 'danger'
})

const headingText = computed(() => {
  switch (viewState.value) {
    case 'restored':
      return 'Связь восстановлена'
    case 'checking':
      return 'Проверяем связь…'
    case 'no-internet':
      return 'Нет подключения к сети'
    default:
      return 'Нет связи с сервером'
  }
})

const descriptionText = computed(() => {
  switch (viewState.value) {
    case 'restored':
      return 'Сервер снова отвечает. Переходим в систему…'
    case 'checking':
      return 'Пытаемся подключиться к серверу. Это займёт пару секунд.'
    case 'no-internet':
      return 'Похоже, устройство не подключено к интернету. Как только сеть появится, OpenKoqis подключится автоматически.'
    default:
      return 'Сейчас не удаётся подключиться к системе. Проверьте соединение или попробуйте ещё раз через несколько секунд.'
  }
})

const metaLeftText = computed(() => {
  switch (viewState.value) {
    case 'restored':
      return 'Подключено'
    case 'checking':
      return 'Подключение…'
    case 'no-internet':
      return 'Ожидаем подключение к сети'
    default:
      return autoPaused.value ? 'Автопроверка на паузе' : `Повтор через ${countdown.value} с`
  }
})

const footerText = computed(() => {
  switch (viewState.value) {
    case 'restored':
      return 'Переход к входу или рабочей панели произойдёт автоматически'
    case 'checking':
      return 'Подождите, идёт проверка доступности системы'
    case 'no-internet':
      return 'Проверьте Wi-Fi или мобильную сеть на устройстве'
    default:
      return lastCheckedAt.value
        ? `Последняя проверка: ${lastCheckedAt.value} · Система откроется автоматически, как только связь вернётся`
        : 'Автоматическая проверка связи активна — страница обновится сама'
  }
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

.offline-stage {
  position: relative;
  z-index: 2;
  min-height: 100vh;
  padding: 36px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.offline-topbar {
  width: 100%;
  max-width: 1120px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.offline-card {
  width: 100%;
  max-width: 460px;
  padding: 36px;
  border-radius: 22px;
  background: rgba(14, 17, 15, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.56);
  backdrop-filter: blur(16px);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 18px;
}

.status-orb {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s ease;
}

.status-orb.danger {
  background: rgba(224, 79, 64, 0.14);
  border: 1px solid rgba(224, 79, 64, 0.32);
  color: #FF8A7E;
}

.status-orb.amber {
  background: rgba(242, 169, 59, 0.14);
  border: 1px solid rgba(242, 169, 59, 0.34);
  color: #FCD34D;
}

.status-orb.green {
  background: rgba(76, 209, 55, 0.16);
  border: 1px solid rgba(76, 209, 55, 0.38);
  color: #7FE06C;
}

.offline-title {
  margin: 0;
  font-family: var(--font-brand);
  font-weight: 600;
  font-size: 22px;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.offline-desc {
  margin: -4px 0 0;
  font-size: 14.5px;
  line-height: 1.55;
  color: #C3CBC4;
  max-width: 360px;
}

.offline-meta {
  width: 100%;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  color: #8F9990;
}

.meta-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.meta-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}

.meta-dot.danger {
  background: #E04F40;
}

.meta-dot.amber {
  background: #F2A93B;
  animation: okPulse 1.2s ease-in-out infinite;
}

.meta-dot.green {
  background: #4CD137;
}

.text-btn {
  border: none;
  background: transparent;
  color: #8F9990;
  font: 500 12.5px var(--font-sans);
  cursor: pointer;
  padding: 2px 4px;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.text-btn:hover {
  color: #F2F5F1;
}

.offline-actions {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 2px;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 48px;
  padding: 0 20px;
  border-radius: 12px;
  border: none;
  background: #4CD137;
  color: #071209;
  font: 600 15px var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.08s ease;
}

.btn-primary:hover:not(:disabled) {
  background: #3DB82A;
}

.btn-primary:active:not(:disabled) {
  transform: translateY(1px);
}

.btn-primary:disabled {
  opacity: 0.65;
  cursor: wait;
}

.btn-primary.full {
  width: 100%;
}

.offline-footer {
  font-size: 12px;
  color: #667067;
  text-align: center;
}

.spin {
  animation: okSpin 0.85s linear infinite;
}

@keyframes okSpin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes okPulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

@media (max-width: 600px) {
  .offline-card {
    padding: 26px 20px;
  }
}
</style>
