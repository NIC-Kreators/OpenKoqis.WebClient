<template>
  <div class="login-page" :class="[isDark ? 'theme-dark' : 'theme-light']">
    <TruckBackdrop v-if="isDark" mode="front" :dim="0.48" />

    <!-- Top bar: subtle theme toggle -->
    <div class="top-bar">
      <div class="theme-switcher">
        <button
          type="button"
          class="theme-btn"
          :class="{ 'is-active': isDark }"
          @click="setTheme(true)"
        >
          Тёмная
        </button>
        <button
          type="button"
          class="theme-btn"
          :class="{ 'is-active': !isDark }"
          @click="setTheme(false)"
        >
          Светлая
        </button>
      </div>
    </div>

    <main class="login-main">
      <!-- EMAIL CODE STEP 1: ENTER EMAIL/LOGIN -->
      <form
        v-if="emailStep === 'request'"
        class="login-card"
        @submit.prevent="handleStartEmailCode"
      >
        <button type="button" class="back-link" @click="resetEmailFlow">
          <ArrowLeft :size="16" />
          <span>Назад</span>
        </button>

        <div class="otp-header">
          <h1 class="login-title text-left">Вход по коду из Email</h1>
          <p class="login-sub text-left">Отправим одноразовый 6-значный код на вашу почту.</p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>

        <AppInput
          v-model="emailLogin"
          type="text"
          label="Email или логин"
          autocomplete="email"
          :dark="isDark"
          required
        />

        <button type="submit" class="btn-primary full" :disabled="isLoading || !emailLogin.trim()">
          <Loader2 v-if="isLoading" class="btn-spinner" :size="17" />
          <span>{{ isLoading ? 'Отправляем…' : 'Получить код на почту' }}</span>
        </button>
      </form>

      <!-- EMAIL CODE STEP 2: ENTER 6-DIGIT OTP -->
      <form
        v-else-if="emailStep === 'verify'"
        class="login-card"
        @submit.prevent="handleFinishEmailCode"
      >
        <button type="button" class="back-link" @click="emailStep = isEmailCodeOnly ? 'idle' : 'request'; errorMessage = null">
          <ArrowLeft :size="16" />
          <span>Назад</span>
        </button>

        <div class="otp-header">
          <h1 class="login-title text-left">Проверьте почту</h1>
          <p class="login-sub text-left">
            Отправили 6-значный код для <strong>{{ maskedEmailLogin }}</strong>
          </p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>

        <div class="otp-wrap">
          <OtpInput v-model="emailCode" :dark="isDark" />
          <div class="resend-row">
            <span v-if="resendSeconds > 0" class="resend-hint">
              Отправить повторно через {{ formattedResendTime }}
            </span>
            <button
              v-else
              type="button"
              class="resend-btn"
              :disabled="isLoading"
              @click="handleResendEmailCode"
            >
              Отправить код повторно
            </button>
          </div>
        </div>

        <button type="submit" class="btn-primary full" :disabled="isLoading || emailCode.length < 6">
          <Loader2 v-if="isLoading" class="btn-spinner" :size="17" />
          <span>{{ isLoading ? 'Проверяем…' : 'Подтвердить и войти' }}</span>
        </button>
      </form>

      <!-- MAIN FLEXIBLE SIGN-IN CARD -->
      <div v-else class="login-card">
        <div class="login-header">
          <OpenKoqisLogo :dark="isDark" :size="24" />
          <h1 class="login-title">Вход</h1>
          <p v-if="subtitle" class="login-sub">{{ subtitle }}</p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>

        <template v-if="hasAnyMethod">
          <!-- 1. Passkey-first CTA -->
          <div v-if="methods.passkey" class="auth-group">
            <button
              type="button"
              class="btn-primary full"
              :disabled="isLoading"
              @click="handlePasskeyLogin"
            >
              <KeyRound :size="18" />
              <span>Войти с помощью Passkey</span>
              <span v-if="showRecommendedPasskey" class="rec-pill">Рекомендуется</span>
            </button>
          </div>

          <!-- 2. OIDC / SSO Providers -->
          <template v-if="methods.oidcProviders.length > 0">
            <div v-if="methods.passkey" class="divider">или</div>
            <div class="auth-group">
              <button
                v-for="provider in methods.oidcProviders"
                :key="provider.id"
                type="button"
                :class="isSingleOidcOnly ? 'btn-primary full' : 'btn-oauth'"
                :disabled="isLoading"
                @click="handleOidcLogin(provider.id)"
              >
                <OidcProviderIcon
                  :provider-id="provider.id"
                  :dark="isDark"
                  :on-primary="isSingleOidcOnly"
                />
                <span>Войти через {{ provider.label }}</span>
              </button>
            </div>
          </template>

          <!-- 3. Email Code (2-step) -->
          <template v-if="methods.emailCode">
            <div v-if="methods.passkey || methods.oidcProviders.length > 0" class="divider">или</div>
            <form v-if="isEmailCodeOnly" class="form-stack" @submit.prevent="handleStartEmailCode">
              <AppInput
                v-model="emailLogin"
                type="text"
                label="Email или логин"
                autocomplete="email"
                :dark="isDark"
                required
              />
              <button type="submit" class="btn-primary full" :disabled="isLoading || !emailLogin.trim()">
                <span>{{ isLoading ? 'Отправляем…' : 'Получить код на почту' }}</span>
              </button>
            </form>
            <div v-else class="auth-group">
              <button
                type="button"
                class="btn-secondary full"
                :disabled="isLoading"
                @click="emailStep = 'request'; errorMessage = null"
              >
                Войти по коду из Email
              </button>
            </div>
          </template>

          <!-- 4. Password (normal ONLY when sole method; otherwise behind warning modal) -->
          <template v-if="methods.password">
            <form v-if="isPasswordOnly" class="form-stack" @submit.prevent="handlePasswordLogin">
              <AppInput
                v-model="loginId"
                label="Логин или Email"
                autocomplete="username"
                :dark="isDark"
                required
              />
              <AppInput
                v-model="password"
                type="password"
                label="Пароль"
                autocomplete="current-password"
                :dark="isDark"
                required
              />
              <button type="submit" class="btn-primary full" :disabled="isLoading">
                <Loader2 v-if="isLoading" class="btn-spinner" :size="17" />
                <span>{{ isLoading ? 'Входим…' : 'Войти' }}</span>
              </button>
            </form>

            <template v-else-if="passwordUnlocked">
              <div class="divider">вход по паролю</div>
              <div class="shame-alert">
                ⚠️ Пароль — наименее защищённый способ входа. После входа рекомендуем удалить его в разделе «Вход и безопасность».
              </div>
              <form class="form-stack" @submit.prevent="handlePasswordLogin">
                <AppInput
                  v-model="loginId"
                  label="Логин или Email"
                  autocomplete="username"
                  :dark="isDark"
                  required
                />
                <AppInput
                  v-model="password"
                  type="password"
                  label="Пароль"
                  autocomplete="current-password"
                  :dark="isDark"
                  required
                />
                <button type="submit" class="btn-secondary full" :disabled="isLoading">
                  <Loader2 v-if="isLoading" class="btn-spinner" :size="17" />
                  <span>{{ isLoading ? 'Входим…' : 'Войти по паролю' }}</span>
                </button>
              </form>
            </template>

            <button
              v-else
              type="button"
              class="shame-link"
              :disabled="isLoading"
              @click="showPasswordModal = true"
            >
              Войти по паролю (не рекомендуется)
            </button>
          </template>
        </template>

        <div v-else class="empty-notice">
          На сервере не включён ни один способ входа. Обратитесь к администратору.
        </div>
      </div>
    </main>

    <!-- Anti-password warning modal -->
    <PasswordWarningModal
      :open="showPasswordModal"
      title="⚠️ Вы правда хотите входить по паролю?"
      :bullets="[
        'Пароли легко украсть через фишинг и утечки.',
        'Passkey (Touch ID / Face ID) работает за 1 секунду и никогда не утекает.',
        'Вы можете удалить пароль в разделе «Вход и безопасность» сразу после входа.'
      ]"
      checkbox-label="Я понимаю риски и всё равно хочу ввести пароль"
      primary-label="Войти через Passkey (Рекомендуется)"
      proceed-label="Всё равно войти по паролю"
      :dark="isDark"
      @close="showPasswordModal = false"
      @use-passkey="onModalUsePasskey"
      @proceed="onModalProceedPassword"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ArrowLeft, KeyRound, Loader2 } from 'lucide-vue-next'
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: false })

const router = useRouter()
const route = useRoute()
const {
  authMethods,
  signInWithPassword,
  signInWithPasskey,
  startEmailCodeSignIn,
  finishEmailCodeSignIn,
  startOidcSignIn,
  completeOidcSignIn
} = useAuth()

const isDark = ref(true)
const isLoading = ref(false)
const errorMessage = ref<string | null>(null)

const loginId = ref('')
const password = ref('')
const passwordUnlocked = ref(false)
const showPasswordModal = ref(false)

const emailStep = ref<'idle' | 'request' | 'verify'>('idle')
const emailLogin = ref('')
const emailFlowId = ref('')
const emailCode = ref('')
const resendSeconds = ref(0)
let resendTimer: ReturnType<typeof setInterval> | null = null

const methods = computed(() => authMethods.value)
const hasOidc = computed(() => methods.value.oidcProviders.length > 0)
const hasAnyMethod = computed(
  () => methods.value.password || methods.value.passkey || methods.value.emailCode || hasOidc.value
)

const isPasswordOnly = computed(
  () => methods.value.password && !methods.value.passkey && !methods.value.emailCode && !hasOidc.value
)
const isEmailCodeOnly = computed(
  () => methods.value.emailCode && !methods.value.passkey && !methods.value.password && !hasOidc.value
)
const isSingleOidcOnly = computed(
  () =>
    methods.value.oidcProviders.length === 1 &&
    !methods.value.passkey &&
    !methods.value.password &&
    !methods.value.emailCode
)

const showRecommendedPasskey = computed(
  () =>
    methods.value.recommendedMethod === 'passkey' ||
    (methods.value.passkey && (methods.value.password || methods.value.emailCode || hasOidc.value))
)

const subtitle = computed(() => {
  if (!hasAnyMethod.value) return 'Нет активных способов входа'
  if (methods.value.passkey && !methods.value.password && !methods.value.emailCode && !hasOidc.value) {
    return 'Touch ID, Face ID или ключ безопасности'
  }
  if (isSingleOidcOnly.value) {
    return 'Единый вход вашей организации'
  }
  return ''
})

const maskedEmailLogin = computed(() => {
  const val = emailLogin.value.trim()
  const atIdx = val.indexOf('@')
  if (atIdx > 1) {
    return `${val[0]}***${val.slice(atIdx)}`
  }
  return val
})

const formattedResendTime = computed(() => {
  const mins = Math.floor(resendSeconds.value / 60)
  const secs = String(resendSeconds.value % 60).padStart(2, '0')
  return `${mins}:${secs}`
})

const startResendCountdown = (seconds = 60) => {
  if (resendTimer) clearInterval(resendTimer)
  resendSeconds.value = seconds
  resendTimer = setInterval(() => {
    if (resendSeconds.value <= 1) {
      resendSeconds.value = 0
      if (resendTimer) {
        clearInterval(resendTimer)
        resendTimer = null
      }
    } else {
      resendSeconds.value--
    }
  }, 1000)
}

const resetEmailFlow = () => {
  emailStep.value = 'idle'
  emailCode.value = ''
  errorMessage.value = null
}

onMounted(async () => {
  if (import.meta.client) {
    const saved = localStorage.getItem('openkoqis_theme')
    if (saved) isDark.value = saved === 'dark'
  }

  // Handle OIDC callback (?code=...)
  const code = typeof route.query.code === 'string' ? route.query.code : null
  if (code) {
    isLoading.value = true
    errorMessage.value = null
    try {
      await completeOidcSignIn(code)
      await router.replace('/dashboard')
    } catch (err: unknown) {
      errorMessage.value = err instanceof Error ? err.message : 'Не удалось завершить вход.'
    } finally {
      isLoading.value = false
    }
  }
})

onUnmounted(() => {
  if (resendTimer) clearInterval(resendTimer)
})

const setTheme = (dark: boolean) => {
  isDark.value = dark
  if (import.meta.client) {
    localStorage.setItem('openkoqis_theme', dark ? 'dark' : 'light')
  }
}

const onModalUsePasskey = () => {
  showPasswordModal.value = false
  if (methods.value.passkey) {
    void handlePasskeyLogin()
  }
}

const onModalProceedPassword = () => {
  showPasswordModal.value = false
  passwordUnlocked.value = true
}

const handlePasswordLogin = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await signInWithPassword(loginId.value, password.value)
    await router.replace('/dashboard')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Ошибка входа. Проверьте логин и пароль.'
  } finally {
    isLoading.value = false
  }
}

const handlePasskeyLogin = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await signInWithPasskey()
    await router.replace('/dashboard')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось войти с помощью Passkey.'
  } finally {
    isLoading.value = false
  }
}

const handleOidcLogin = async (providerId: string) => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await startOidcSignIn(providerId)
    // In real HTTP mode browser navigates away; in mock mode navigate to dashboard
    if (useRuntimeConfig().public.useMockApi) {
      await router.replace('/dashboard')
    }
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось выполнить вход.'
    isLoading.value = false
  }
}

const handleStartEmailCode = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    const res = await startEmailCodeSignIn(emailLogin.value)
    emailFlowId.value = res.flowId
    emailCode.value = ''
    emailStep.value = 'verify'
    startResendCountdown(60)
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось отправить код на почту.'
  } finally {
    isLoading.value = false
  }
}

const handleResendEmailCode = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    const res = await startEmailCodeSignIn(emailLogin.value)
    emailFlowId.value = res.flowId
    emailCode.value = ''
    startResendCountdown(60)
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось повторно отправить код.'
  } finally {
    isLoading.value = false
  }
}

const handleFinishEmailCode = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await finishEmailCodeSignIn(emailFlowId.value, emailLogin.value, emailCode.value)
    await router.replace('/dashboard')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Неверный или истёкший код.'
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  width: 100%;
  min-height: 100vh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: var(--font-sans);
  transition: background-color 0.25s ease, color 0.25s ease;
}

.theme-dark {
  background: #050605;
  color: #F2F5F1;
}

.theme-light {
  background: #F5F6F4;
  color: #111612;
}

.top-bar {
  position: relative;
  z-index: 10;
  display: flex;
  justify-content: flex-end;
  padding: 18px 24px;
}

.theme-switcher {
  display: inline-flex;
  padding: 4px;
  border-radius: 12px;
  gap: 4px;
}
.theme-dark .theme-switcher {
  background: rgba(14, 17, 15, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
}
.theme-light .theme-switcher {
  background: #FFFFFF;
  border: 1px solid #E0E5DE;
}

.theme-btn {
  padding: 7px 13px;
  border-radius: 8px;
  border: none;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  background: transparent;
  transition: all 0.15s ease;
}
.theme-dark .theme-btn {
  color: #8F9990;
}
.theme-dark .theme-btn.is-active {
  background: rgba(76, 209, 55, 0.14);
  color: #7FE06C;
}
.theme-light .theme-btn {
  color: #5C675E;
}
.theme-light .theme-btn.is-active {
  background: #EEF1EC;
  color: #24781A;
  font-weight: 600;
}

.login-main {
  position: relative;
  z-index: 5;
  flex: 1;
  padding: 24px 20px 64px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.login-card {
  box-sizing: border-box;
  width: 100%;
  max-width: 420px;
  padding: 36px;
  border-radius: 22px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  transition: all 0.25s ease;
}

.theme-dark .login-card {
  background: rgba(14, 17, 15, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(16px);
}

.theme-light .login-card {
  background: #FFFFFF;
  border: 1px solid rgba(17, 22, 18, 0.08);
  box-shadow: 0 1px 2px rgba(17, 22, 18, 0.04), 0 16px 36px rgba(17, 22, 18, 0.06);
}

.login-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
}

.otp-header {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.otp-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.resend-row {
  display: flex;
  justify-content: flex-start;
}

.resend-hint {
  font-size: 13px;
  color: #8F9990;
}

.resend-btn {
  padding: 0;
  border: none;
  background: transparent;
  color: #7FE06C;
  font: 500 13px var(--font-sans);
  cursor: pointer;
}

.theme-light .resend-btn {
  color: #24781A;
}

.login-title {
  margin: 0;
  font-family: var(--font-brand);
  font-weight: 600;
  font-size: 24px;
  letter-spacing: -0.025em;
}
.text-left {
  text-align: left;
}

.login-sub {
  margin: 0;
  font-size: 14px;
  color: #8F9990;
  line-height: 1.5;
}
.theme-light .login-sub {
  color: #6E7770;
}

.back-link {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: #A9B2AA;
  font: 500 13.5px var(--font-sans);
  cursor: pointer;
  padding: 0;
}
.theme-light .back-link {
  color: #5C675E;
}

.error-banner {
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(224, 79, 64, 0.14);
  border: 1px solid rgba(224, 79, 64, 0.35);
  color: #FF8A7E;
  font-size: 13px;
  line-height: 1.45;
}
.theme-light .error-banner {
  background: #FDECEA;
  border-color: #F5C2BC;
  color: #B72B1D;
}

.shame-alert {
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(242, 169, 59, 0.1);
  border: 1px solid rgba(242, 169, 59, 0.3);
  color: #F2C97D;
  font-size: 13px;
  line-height: 1.45;
}
.theme-light .shame-alert {
  background: #FFF8EC;
  border-color: #F1D3A0;
  color: #7D5310;
}

.shame-link {
  align-self: center;
  padding: 6px 8px;
  border: none;
  background: transparent;
  color: #8F9990;
  font: 500 13px var(--font-sans);
  cursor: pointer;
  transition: color 0.15s ease;
}
.shame-link:hover:not(:disabled) {
  color: #C3CBC4;
  text-decoration: underline;
}
.theme-light .shame-link:hover:not(:disabled) {
  color: #3E4840;
}

.rec-pill {
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(7, 18, 9, 0.16);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.form-stack,
.auth-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.divider {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #8F9990;
  font-size: 12.5px;
}
.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
}
.theme-light .divider {
  color: #7C857E;
}
.theme-light .divider::before,
.theme-light .divider::after {
  background: #E4E8E5;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 50px;
  padding: 0 20px;
  border: none;
  border-radius: 12px;
  background: #4CD137;
  color: #071209;
  font: 600 15px var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.08s ease;
}
.btn-primary:hover:not(:disabled) {
  background: #3DB82A;
}
.btn-primary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary.full,
.btn-secondary.full {
  width: 100%;
}

.btn-oauth {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 11px;
  width: 100%;
  min-height: 50px;
  padding: 0 18px;
  border-radius: 12px;
  font: 500 15px var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.theme-dark .btn-oauth {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.03);
  color: #F2F5F1;
}
.theme-dark .btn-oauth:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.07);
  border-color: rgba(255, 255, 255, 0.28);
}
.theme-light .btn-oauth {
  border: 1px solid #D2D8D3;
  background: #FFFFFF;
  color: #111612;
}
.theme-light .btn-oauth:hover:not(:disabled) {
  background: #F5F7F5;
  border-color: #9DA69F;
}
.btn-oauth:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 18px;
  border-radius: 12px;
  background: transparent;
  font: 500 14.5px var(--font-sans);
  cursor: pointer;
  transition: all 0.15s ease;
}
.theme-dark .btn-secondary {
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #C3CBC4;
}
.theme-dark .btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.05);
  color: #F2F5F1;
}
.theme-light .btn-secondary {
  border: 1px solid #CFD6D0;
  color: #3E4840;
}
.theme-light .btn-secondary:hover:not(:disabled) {
  background: #F2F4F2;
}
.btn-secondary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.empty-notice {
  padding: 16px;
  border-radius: 12px;
  border: 1px dashed rgba(255, 255, 255, 0.16);
  text-align: center;
  font-size: 13.5px;
  color: #8F9990;
}

.btn-spinner {
  animation: okSpin 0.8s linear infinite;
}
</style>
