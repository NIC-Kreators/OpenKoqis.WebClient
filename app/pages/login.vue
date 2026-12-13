<template>
  <div class="login-page theme-dark">
    <TruckBackdrop mode="front" :dim="0.62" />

    <div class="floating-lang">
      <LanguageSwitcher variant="floating" />
    </div>

    <main class="login-main">
      <Transition name="ok-slide-up" mode="out-in">
      <!-- RESOLVING SESSION / OIDC CALLBACK -->
      <div v-if="isResolvingAuth" key="resolving" class="login-resolving">
        <AppLoader size="md" />
      </div>

      <!-- EMAIL CODE STEP 1: ENTER EMAIL/LOGIN -->
      <form
        v-else-if="emailStep === 'request'"
        key="email-request"
        class="login-card"
        @submit.prevent="handleStartEmailCode"
      >
        <button type="button" class="back-link" @click="resetEmailFlow">
          <ArrowLeft :size="16" />
          <span>{{ t('common.back') }}</span>
        </button>

        <div class="otp-header">
          <h1 class="login-title text-left">{{ t('login.emailCodeTitle') }}</h1>
          <p class="login-sub text-left">{{ t('login.emailCodeSub') }}</p>
        </div>

        <Transition name="ok-slide-down">
          <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>
        </Transition>

        <AppInput
          v-model="emailLogin"
          type="text"
          :label="t('login.emailOrLogin')"
          autocomplete="email"
          :dark="true"
          required
        />

        <button type="submit" class="btn-primary full" :disabled="isLoading || !emailLogin.trim()">
          <OpenKoqisLogo v-if="isLoading" :loading="true" :icon-only="true" :size="17" color="currentColor" />
          <span>{{ isLoading ? t('login.sending') : t('login.sendCode') }}</span>
        </button>
      </form>

      <!-- EMAIL CODE STEP 2: ENTER 6-DIGIT OTP -->
      <form
        v-else-if="emailStep === 'verify'"
        key="email-verify"
        class="login-card"
        @submit.prevent="handleFinishEmailCode"
      >
        <button type="button" class="back-link" @click="emailStep = isEmailCodeOnly ? 'idle' : 'request'; errorMessage = null">
          <ArrowLeft :size="16" />
          <span>{{ t('common.back') }}</span>
        </button>

        <div class="otp-header">
          <h1 class="login-title text-left">{{ t('login.checkEmailTitle') }}</h1>
          <p class="login-sub text-left">
            {{ t('login.checkEmailSubPrefix') }}<strong>{{ maskedEmailLogin }}</strong>
          </p>
        </div>

        <Transition name="ok-slide-down">
          <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>
        </Transition>

        <div class="otp-wrap">
          <OtpInput v-model="emailCode" :dark="true" />
          <div class="resend-row">
            <span v-if="resendSeconds > 0" class="resend-hint">
              {{ t('login.resendIn', { time: formattedResendTime }) }}
            </span>
            <button
              v-else
              type="button"
              class="resend-btn"
              :disabled="isLoading"
              @click="handleResendEmailCode"
            >
              {{ t('login.resendCode') }}
            </button>
          </div>
        </div>

        <button type="submit" class="btn-primary full" :disabled="isLoading || emailCode.length < 6">
          <OpenKoqisLogo v-if="isLoading" :loading="true" :icon-only="true" :size="17" color="currentColor" />
          <span>{{ isLoading ? t('login.verifying') : t('login.confirmAndSignIn') }}</span>
        </button>
      </form>

      <!-- MAIN FLEXIBLE SIGN-IN CARD -->
      <div v-else key="main-login" class="login-card">
        <div class="login-header">
          <OpenKoqisLogo :dark="true" :size="24" />
          <h1 class="login-title">{{ t('login.title') }}</h1>
          <p v-if="subtitle" class="login-sub">{{ subtitle }}</p>
        </div>

        <Transition name="ok-slide-down">
          <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>
        </Transition>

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
              <span>{{ t('login.passkeyButton') }}</span>
            </button>
            <p v-if="showRecommendedPasskey" class="rec-caption">
              {{ t('login.passkeyRecommended') }}
            </p>
          </div>

          <!-- 2. OIDC / SSO Providers -->
          <template v-if="methods.oidcProviders.length > 0">
            <div v-if="methods.passkey" class="divider">{{ t('common.or') }}</div>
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
                  :dark="true"
                  :on-primary="isSingleOidcOnly"
                />
                <span>{{ t('login.oidcSignIn', { provider: provider.label }) }}</span>
              </button>
            </div>
          </template>

          <!-- 3. Email Code (2-step) -->
          <template v-if="methods.emailCode">
            <div v-if="methods.passkey || methods.oidcProviders.length > 0" class="divider">{{ t('common.or') }}</div>
            <form v-if="isEmailCodeOnly" class="form-stack" @submit.prevent="handleStartEmailCode">
              <AppInput
                v-model="emailLogin"
                type="text"
                :label="t('login.emailOrLogin')"
                autocomplete="email"
                :dark="true"
                required
              />
              <button type="submit" class="btn-primary full" :disabled="isLoading || !emailLogin.trim()">
                <span>{{ isLoading ? t('login.sending') : t('login.sendCode') }}</span>
              </button>
            </form>
            <div v-else class="auth-group">
              <button
                type="button"
                class="btn-secondary full"
                :disabled="isLoading"
                @click="emailStep = 'request'; errorMessage = null"
              >
                {{ t('login.emailCodeButton') }}
              </button>
            </div>
          </template>

          <!-- 4. Password (normal ONLY when sole method; otherwise behind warning modal) -->
          <template v-if="methods.password">
            <form v-if="isPasswordOnly" class="form-stack" @submit.prevent="handlePasswordLogin">
              <AppInput
                v-model="loginId"
                :label="t('login.loginOrEmail')"
                autocomplete="username"
                :dark="true"
                required
              />
              <AppInput
                v-model="password"
                type="password"
                :label="t('login.password')"
                autocomplete="current-password"
                :dark="true"
                required
              />
              <button type="submit" class="btn-primary full" :disabled="isLoading">
                <OpenKoqisLogo v-if="isLoading" :loading="true" :icon-only="true" :size="17" color="currentColor" />
                <span>{{ isLoading ? t('login.signingIn') : t('login.signIn') }}</span>
              </button>
            </form>

            <Transition v-else name="ok-slide-up" mode="out-in">
              <div v-if="passwordUnlocked" key="pw-unlocked" class="pw-unlock-block">
                <div class="divider">{{ t('login.passwordDivider') }}</div>
                <div class="shame-alert">
                  {{ t('login.passwordShameAlert') }}
                </div>
                <form class="form-stack" @submit.prevent="handlePasswordLogin">
                  <AppInput
                    v-model="loginId"
                    :label="t('login.loginOrEmail')"
                    autocomplete="username"
                    :dark="true"
                    required
                  />
                  <AppInput
                    v-model="password"
                    type="password"
                    :label="t('login.password')"
                    autocomplete="current-password"
                    :dark="true"
                    required
                  />
                  <button type="submit" class="btn-secondary full" :disabled="isLoading">
                    <OpenKoqisLogo v-if="isLoading" :loading="true" :icon-only="true" :size="17" color="#4CD137" />
                    <span>{{ isLoading ? t('login.signingIn') : t('login.signInWithPassword') }}</span>
                  </button>
                </form>
              </div>

              <button
                v-else
                key="pw-link"
                type="button"
                class="shame-link"
                :disabled="isLoading"
                @click="showPasswordModal = true"
              >
                {{ t('login.passwordNotRecommended') }}
              </button>
            </Transition>
          </template>
        </template>

        <div v-else class="empty-notice">
          {{ t('login.noMethodsNotice') }}
        </div>
      </div>
      </Transition>
    </main>

    <!-- Anti-password warning modal -->
    <PasswordWarningModal
      :open="showPasswordModal"
      :title="t('login.passwordModal.title')"
      :bullets="[
        t('login.passwordModal.bullet1'),
        t('login.passwordModal.bullet2'),
        t('login.passwordModal.bullet3')
      ]"
      :checkbox-label="t('login.passwordModal.checkbox')"
      :primary-label="t('login.passwordModal.primary')"
      :proceed-label="t('login.passwordModal.proceed')"
      :dark="true"
      @close="showPasswordModal = false"
      @use-passkey="onModalUsePasskey"
      @proceed="onModalProceedPassword"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ArrowLeft, KeyRound } from 'lucide-vue-next'
import { isNetworkError } from '~/api/http/HttpOpenKoqisApi'
import { useAuth } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'

definePageMeta({ layout: false })

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const toast = useToast()
const {
  authMethods,
  isAuthenticated,
  sessionRestored,
  signInWithPassword,
  signInWithPasskey,
  startEmailCodeSignIn,
  finishEmailCodeSignIn,
  startOidcSignIn,
  completeOidcSignIn
} = useAuth()

const isClientReady = ref(false)
const isOidcCallback = ref(typeof route.query.code === 'string' && route.query.code.length > 0)
const isLoading = ref(false)
const errorMessage = ref<string | null>(null)

const isResolvingAuth = computed(
  () => !isClientReady.value || !sessionRestored.value || isOidcCallback.value || (isAuthenticated.value && !isLoading.value)
)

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
  if (!hasAnyMethod.value) return t('login.subtitleNoMethods')
  if (methods.value.passkey && !methods.value.password && !methods.value.emailCode && !hasOidc.value) {
    return t('login.subtitlePasskeyOnly')
  }
  if (isSingleOidcOnly.value) {
    return t('login.subtitleSingleOidc')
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
  isClientReady.value = true
  // Handle OIDC callback (?code=...)
  const code = typeof route.query.code === 'string' ? route.query.code : null
  if (code) {
    isLoading.value = true
    errorMessage.value = null
    try {
      await completeOidcSignIn(code)
      await router.replace('/dashboard')
    } catch (err: unknown) {
      if (isNetworkError(err)) {
        toast.showNetworkError(err, {
          message: t('login.errors.oidcNetwork')
        })
      } else {
        errorMessage.value = err instanceof Error ? err.message : t('login.errors.oidcFailed')
      }
    } finally {
      isLoading.value = false
      isOidcCallback.value = false
    }
  }
})

onUnmounted(() => {
  if (resendTimer) clearInterval(resendTimer)
})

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
    if (isNetworkError(err)) {
      toast.showNetworkError(err, {
        message: t('login.errors.passwordNetwork'),
        retryLabel: t('login.errors.retrySignIn'),
        onRetry: handlePasswordLogin
      })
    } else {
      errorMessage.value = err instanceof Error ? err.message : t('login.errors.passwordFailed')
    }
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
    if (isNetworkError(err)) {
      toast.showNetworkError(err, {
        message: t('login.errors.passkeyNetwork'),
        retryLabel: t('login.errors.retrySignIn'),
        onRetry: handlePasskeyLogin
      })
    } else {
      errorMessage.value = err instanceof Error ? err.message : t('login.errors.passkeyFailed')
    }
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
    if (isNetworkError(err)) {
      toast.showNetworkError(err, {
        message: t('login.errors.genericNetwork'),
        retryLabel: t('login.errors.retrySignIn'),
        onRetry: () => handleOidcLogin(providerId)
      })
    } else {
      errorMessage.value = err instanceof Error ? err.message : t('login.errors.genericFailed')
    }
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
    if (isNetworkError(err)) {
      toast.showNetworkError(err, {
        message: t('login.errors.emailSendNetwork'),
        retryLabel: t('common.retry'),
        onRetry: handleStartEmailCode
      })
    } else {
      errorMessage.value = err instanceof Error ? err.message : t('login.errors.emailSendFailed')
    }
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
    if (isNetworkError(err)) {
      toast.showNetworkError(err, {
        message: t('login.errors.emailResendNetwork'),
        retryLabel: t('common.retry'),
        onRetry: handleResendEmailCode
      })
    } else {
      errorMessage.value = err instanceof Error ? err.message : t('login.errors.emailResendFailed')
    }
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
    if (isNetworkError(err)) {
      toast.showNetworkError(err, {
        message: t('login.errors.emailVerifyNetwork'),
        retryLabel: t('common.retry'),
        onRetry: handleFinishEmailCode
      })
    } else {
      errorMessage.value = err instanceof Error ? err.message : t('login.errors.emailVerifyFailed')
    }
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

.floating-lang {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 20;
}

.theme-dark {
  background: #050605;
  color: #F2F5F1;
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

.login-resolving {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 160px;
}

.pw-unlock-block {
  display: flex;
  flex-direction: column;
  gap: 14px;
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
  background: linear-gradient(
    180deg,
    rgba(26, 31, 28, 0.54) 0%,
    rgba(12, 15, 13, 0.44) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.16);
  -webkit-backdrop-filter: blur(28px) saturate(160%);
  backdrop-filter: blur(28px) saturate(160%);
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

.login-title {
  margin: 0;
  font-family: var(--font-brand);
  font-weight: 600;
  font-size: 24px;
  letter-spacing: 0.02em;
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

.error-banner {
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(224, 79, 64, 0.14);
  border: 1px solid rgba(224, 79, 64, 0.35);
  color: #FF8A7E;
  font-size: 13px;
  line-height: 1.45;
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

.rec-caption {
  margin: -4px 0 0;
  text-align: center;
  font-size: 12.5px;
  line-height: 1.4;
  color: rgba(242, 245, 241, 0.55);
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
  transition: background-color 0.2s var(--ease-smooth), transform 0.2s var(--ease-smooth), box-shadow 0.2s var(--ease-smooth);
}
.btn-primary:hover:not(:disabled) {
  background: #3DB82A;
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(76, 209, 55, 0.24);
}
.btn-primary:active:not(:disabled) {
  transform: translateY(0);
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
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #F2F5F1;
}
.theme-dark .btn-oauth:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.24);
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
