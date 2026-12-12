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
      <!-- SMS OTP Verification Step -->
      <form v-if="smsStep === 'verify'" class="login-card" @submit.prevent="handleVerifySms">
        <button type="button" class="back-link" @click="smsStep = 'idle'">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          <span>Назад</span>
        </button>

        <div class="otp-header">
          <h1 class="login-title text-left">Введите код</h1>
          <p class="login-sub text-left">Отправили 6-значный код на {{ phoneNumber }}</p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>

        <OtpInput v-model="smsCode" :dark="isDark" />

        <button type="submit" class="btn-primary full" :disabled="isLoading || smsCode.length < 6">
          <svg v-if="isLoading" class="btn-spinner" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <path d="M12 3a9 9 0 1 1-9 9" />
          </svg>
          <span>{{ isLoading ? 'Проверяем…' : 'Подтвердить' }}</span>
        </button>
      </form>

      <!-- Main Flexible Sign-In Card -->
      <div v-else class="login-card">
        <div class="login-header">
          <OpenKoqisLogo :dark="isDark" :size="24" />
          <h1 class="login-title">Вход</h1>
          <p v-if="subtitle" class="login-sub">{{ subtitle }}</p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>

        <!-- 1. Password form (only when enabled on backend) -->
        <form v-if="methods.password" class="form-stack" @submit.prevent="handlePasswordLogin">
          <AppInput
            v-model="loginId"
            label="Email, телефон или логин"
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
            <svg v-if="isLoading" class="btn-spinner" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
              <path d="M12 3a9 9 0 1 1-9 9" />
            </svg>
            <span>{{ isLoading ? 'Входим…' : 'Войти' }}</span>
          </button>
        </form>

        <!-- 2. Passwordless SMS phone input (when SMS is enabled without password) -->
        <form v-else-if="methods.smsOtp" class="form-stack" @submit.prevent="handleRequestSms">
          <AppInput
            v-model="phoneNumber"
            type="tel"
            label="Номер телефона (+7)"
            autocomplete="tel"
            :dark="isDark"
            required
          />
          <button type="submit" class="btn-primary full" :disabled="isLoading">
            <span>{{ isLoading ? 'Отправляем…' : 'Получить код' }}</span>
          </button>
        </form>

        <!-- 3. Passkeys (Primary CTA when no form above, Secondary otherwise) -->
        <template v-if="methods.passkeys">
          <div v-if="hasPrimaryForm" class="divider">или</div>
          <button
            type="button"
            :class="hasPrimaryForm ? 'btn-oauth' : 'btn-primary full'"
            :disabled="isLoading"
            @click="handlePasskeyLogin"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="8" cy="15" r="4" />
              <path d="M10.85 12.15 19 4" />
              <path d="M18 5l2 2" />
              <path d="M15 8l2 2" />
            </svg>
            <span>Войти с помощью Passkey</span>
          </button>
        </template>

        <!-- 4. OAuth Providers (Google, Apple, OIDC, etc.) -->
        <template v-if="methods.oauthProviders.length > 0">
          <div v-if="hasPrimaryForm || methods.passkeys" class="divider">или</div>
          <div class="auth-group">
            <button
              v-for="provider in methods.oauthProviders"
              :key="provider.id"
              type="button"
              class="btn-oauth"
              :disabled="isLoading"
              @click="handleOAuthLogin(provider.id)"
            >
              <!-- Google icon -->
              <svg v-if="provider.type === 'google'" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.1z" />
                <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.1C6.23 6.88 8.88 4.77 12 4.77z" />
              </svg>
              <!-- Apple icon -->
              <svg v-else-if="provider.type === 'apple'" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
              </svg>
              <!-- Generic OIDC/custom shield icon -->
              <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
              </svg>
              <span>Войти через {{ provider.displayName }}</span>
            </button>
          </div>
        </template>

        <!-- 5. Secondary SMS button when BOTH password and smsOtp are enabled -->
        <button
          v-if="methods.password && methods.smsOtp"
          type="button"
          class="btn-secondary full"
          :disabled="isLoading"
          @click="smsStep = 'verify'"
        >
          Войти по коду из SMS
        </button>

        <div v-if="!hasAnyMethod" class="empty-notice">
          На сервере не включён ни один способ входа. Обратитесь к администратору.
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: false })

const router = useRouter()
const route = useRoute()
const {
  authOptions,
  signIn,
  signInWithPasskey,
  signInWithOAuth,
  exchangeOAuthCode,
  requestSmsOtp,
  verifySmsOtp
} = useAuth()

const isDark = ref(true)
const isLoading = ref(false)
const errorMessage = ref<string | null>(null)
const loginId = ref('')
const password = ref('')
const phoneNumber = ref('+7 ')
const smsCode = ref('')
const smsStep = ref<'idle' | 'verify'>('idle')

const methods = computed(() => authOptions.value.methods)
const hasPrimaryForm = computed(() => methods.value.password || methods.value.smsOtp)
const hasAnyMethod = computed(
  () =>
    methods.value.password ||
    methods.value.passkeys ||
    methods.value.smsOtp ||
    methods.value.oauthProviders.length > 0
)

const subtitle = computed(() => {
  if (!hasPrimaryForm.value && methods.value.passkeys && methods.value.oauthProviders.length === 0) {
    return 'Touch ID, Face ID или ключ безопасности'
  }
  return ''
})

onMounted(async () => {
  if (import.meta.client) {
    const saved = localStorage.getItem('openkoqis_theme')
    if (saved) isDark.value = saved === 'dark'
  }

  // Handle OAuth callback (?provider=...&code=...)
  const provider = typeof route.query.provider === 'string' ? route.query.provider : null
  const code = typeof route.query.code === 'string' ? route.query.code : null
  if (provider && code) {
    isLoading.value = true
    try {
      await exchangeOAuthCode(provider, code)
      await router.replace('/dashboard')
    } catch (err: unknown) {
      errorMessage.value = err instanceof Error ? err.message : 'Не удалось завершить вход.'
    } finally {
      isLoading.value = false
    }
  }
})

const setTheme = (dark: boolean) => {
  isDark.value = dark
  if (import.meta.client) {
    localStorage.setItem('openkoqis_theme', dark ? 'dark' : 'light')
  }
}

const handlePasswordLogin = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await signIn(loginId.value, password.value)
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

const handleOAuthLogin = async (providerId: string) => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await signInWithOAuth(providerId)
    await router.replace('/dashboard')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось выполнить вход.'
  } finally {
    isLoading.value = false
  }
}

const handleRequestSms = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await requestSmsOtp(phoneNumber.value)
    smsStep.value = 'verify'
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось отправить код.'
  } finally {
    isLoading.value = false
  }
}

const handleVerifySms = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await verifySmsOtp(phoneNumber.value, smsCode.value)
    await router.replace('/dashboard')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Неверный код.'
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
  padding: 0 22px;
  border: none;
  border-radius: 12px;
  background: #4CD137;
  color: #071209;
  font: 600 15.5px var(--font-sans);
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
