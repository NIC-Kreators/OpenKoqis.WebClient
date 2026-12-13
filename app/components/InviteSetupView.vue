<template>
  <div class="invite-page">
    <TruckBackdrop mode="front" :dim="0.62" />

    <div class="floating-lang">
      <LanguageSwitcher variant="floating" />
    </div>

    <main class="invite-main">
      <Transition name="ok-slide-up" mode="out-in">
      <!-- STAGE 0: RESOLVING SESSION -->
      <div v-if="stage === 'loading'" key="loading" class="invite-resolving">
        <AppLoader size="md" />
      </div>

      <!-- STAGE 1: ACTIVATING / MANUAL CODE ENTRY -->
      <form v-else-if="stage === 'code'" key="code" class="invite-card" @submit.prevent="handleAcceptInvite">
        <div class="invite-header">
          <OpenKoqisLogo :dark="true" :size="24" />
          <h1 class="invite-title">{{ t('invite.title') }}</h1>
          <p class="invite-sub">
            {{ t('invite.subtitle') }}
          </p>
        </div>

        <Transition name="ok-slide-down">
          <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>
        </Transition>

        <div class="form-stack">
          <AppInput
            v-if="!hasUrlFlowId"
            v-model="flowIdInput"
            :label="t('invite.flowIdLabel')"
            autocomplete="off"
            :dark="true"
            required
          />
          <AppInput
            v-model="codeInput"
            :label="t('invite.codeLabel')"
            autocomplete="off"
            inputmode="numeric"
            :dark="true"
            required
          />
          <button
            type="submit"
            class="btn-primary full"
            :disabled="isLoading || !flowIdInput.trim() || !codeInput.trim()"
          >
            <span>{{ isLoading ? t('invite.checking') : t('common.continue') }}</span>
          </button>
        </div>

        <NuxtLink to="/login" class="back-login-link">{{ t('invite.backToLogin') }}</NuxtLink>
      </form>

      <!-- STAGE 2: AUTO-ACTIVATING SPINNER -->
      <div v-else-if="stage === 'activating'" key="activating" class="invite-card">
        <div class="invite-header">
          <OpenKoqisLogo :dark="true" :size="24" />
          <h1 class="invite-title">{{ t('invite.activatingTitle') }}</h1>
          <p class="invite-sub">{{ t('invite.activatingSub') }}</p>
        </div>
        <div class="invite-activating-loader">
          <AppLoader size="sm" />
        </div>
      </div>

      <!-- STAGE 3: CREDENTIAL SETUP (PASSKEY + OIDC + PASSWORD) -->
      <div v-else key="credentials" class="invite-card">
        <div class="invite-header">
          <OpenKoqisLogo :dark="true" :size="24" />
          <h1 class="invite-title">{{ t('invite.welcomeTitle') }}</h1>
          <p class="invite-sub">
            {{ t('invite.welcomeSubPrefix') }}
            <strong>{{ currentUser?.fullName || t('invite.welcomeSubFallbackName') }}</strong>
            <span v-if="currentUser?.login"> (@{{ currentUser.login }})</span>{{ t('invite.welcomeSubSuffix') }}
          </p>
        </div>

        <Transition name="ok-slide-down">
          <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>
        </Transition>

        <!-- 1. Passkey (Primary) -->
        <div v-if="authMethods.passkey" class="auth-group">
          <button
            type="button"
            class="btn-primary full"
            :disabled="isLoading"
            @click="handleRegisterPasskey"
          >
            <KeyRound :size="18" />
            <span>{{ isLoading ? t('invite.configuring') : t('setup.setupPasskey') }}</span>
          </button>
          <p class="rec-caption">{{ t('login.passkeyRecommended') }}</p>
        </div>

        <!-- 2. OIDC Providers -->
        <template v-if="authMethods.oidcProviders.length > 0">
          <div v-if="authMethods.passkey" class="divider">{{ t('setup.orLinkExternal') }}</div>
          <div class="auth-group">
            <button
              v-for="provider in authMethods.oidcProviders"
              :key="provider.id"
              type="button"
              class="btn-oauth"
              :disabled="isLoading"
              @click="handleLinkOidc(provider.id)"
            >
              <OidcProviderIcon :provider-id="provider.id" :dark="true" />
              <span>{{ t('setup.linkProvider', { provider: provider.label }) }}</span>
            </button>
          </div>
        </template>

        <!-- 3. Password (behind anti-password modal unless sole method) -->
        <template v-if="authMethods.password">
          <Transition name="ok-slide-up" mode="out-in">
            <div v-if="passwordUnlocked || !authMethods.passkey" key="pw-form" class="pw-unlock-block">
              <div v-if="authMethods.passkey || authMethods.oidcProviders.length > 0" class="divider">{{ t('setup.orPassword') }}</div>
              <PasswordSetupForm
                :warning-text="authMethods.passkey ? t('invite.passwordWarning') : ''"
                :submit-label="t('invite.savePasswordAndSignIn')"
                :loading-label="t('setup.saving')"
                :submit-variant="authMethods.passkey ? 'secondary' : 'primary'"
                :loading="isLoading"
                :dark="true"
                @submit="handleSetPassword"
              />
            </div>

            <button
              v-else
              key="pw-link"
              type="button"
              class="shame-link"
              :disabled="isLoading"
              @click="showPasswordModal = true"
            >
              {{ t('setup.setPasswordNotRecommended') }}
            </button>
          </Transition>
        </template>
      </div>
      </Transition>
    </main>

    <PasswordWarningModal
      :open="showPasswordModal"
      :title="t('invite.passwordModal.title')"
      :bullets="[
        t('invite.passwordModal.bullet1'),
        t('invite.passwordModal.bullet2')
      ]"
      :checkbox-label="t('invite.passwordModal.checkbox')"
      :primary-label="t('invite.passwordModal.primary')"
      :proceed-label="t('invite.passwordModal.proceed')"
      :dark="true"
      @close="showPasswordModal = false"
      @use-passkey="onModalUsePasskey"
      @proceed="onModalProceedPassword"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { KeyRound } from 'lucide-vue-next'
import { useAuth } from '~/composables/useAuth'

const props = defineProps<{
  initialFlowId?: string
}>()

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const {
  currentUser,
  isAuthenticated,
  sessionRestored,
  needsCredentialSetup,
  authMethods,
  acceptInvite,
  registerPasskey,
  setPassword,
  startOidcSignIn
} = useAuth()

const resolvedUrlFlowId = computed(() => {
  if (props.initialFlowId) return props.initialFlowId
  return typeof route.query.flowId === 'string' ? route.query.flowId : ''
})
const hasUrlFlowId = computed(() => Boolean(resolvedUrlFlowId.value))

const flowIdInput = ref(resolvedUrlFlowId.value)
const codeInput = ref(typeof route.query.code === 'string' ? route.query.code : '')
const hasAutoActivateParams = Boolean(flowIdInput.value.trim() && codeInput.value.trim())

const isClientReady = ref(false)
const stage = ref<'loading' | 'code' | 'activating' | 'credentials'>(
  hasAutoActivateParams ? 'activating' : 'loading'
)
const isLoading = ref(false)
const errorMessage = ref<string | null>(null)
const passwordUnlocked = ref(false)
const showPasswordModal = ref(false)

watch(
  [isClientReady, sessionRestored, isAuthenticated, needsCredentialSetup],
  ([ready, restored, authed, needsSetup]) => {
    if (!ready || !restored) return
    if (authed && needsSetup) {
      stage.value = 'credentials'
    } else if (stage.value === 'loading') {
      stage.value = hasAutoActivateParams ? 'activating' : 'code'
    }
  },
  { immediate: true }
)

const redeemInvite = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await acceptInvite(flowIdInput.value, codeInput.value)
    stage.value = 'credentials'
  } catch (err: unknown) {
    errorMessage.value =
      err instanceof Error ? err.message : t('invite.errors.redeemFailed')
    stage.value = 'code'
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  isClientReady.value = true
  if (isAuthenticated.value && needsCredentialSetup.value) {
    stage.value = 'credentials'
    return
  }
  if (hasAutoActivateParams) {
    stage.value = 'activating'
    await redeemInvite()
  }
})

const handleAcceptInvite = async () => {
  await redeemInvite()
}

const handleRegisterPasskey = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await registerPasskey()
    await router.replace('/dashboard')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : t('setup.errors.passkeyFailed')
  } finally {
    isLoading.value = false
  }
}

const handleSetPassword = async (password: string) => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await setPassword(password)
    await router.replace('/dashboard')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : t('setup.errors.passwordFailed')
  } finally {
    isLoading.value = false
  }
}

const handleLinkOidc = async (providerId: string) => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await startOidcSignIn(providerId)
    if (useRuntimeConfig().public.useMockApi) {
      await router.replace('/dashboard')
    }
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : t('setup.errors.oidcFailed')
    isLoading.value = false
  }
}

const onModalUsePasskey = () => {
  showPasswordModal.value = false
  void handleRegisterPasskey()
}

const onModalProceedPassword = () => {
  showPasswordModal.value = false
  passwordUnlocked.value = true
}
</script>

<style scoped>
.invite-page {
  position: relative;
  width: 100%;
  min-height: 100vh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background: #050605;
  color: #F2F5F1;
  font-family: var(--font-sans);
  overflow: hidden;
}

.floating-lang {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 20;
}

.invite-main {
  position: relative;
  z-index: 5;
  flex: 1;
  padding: 24px 20px 64px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.invite-resolving {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 160px;
}

.invite-activating-loader {
  display: flex;
  justify-content: center;
  padding: 8px 0 4px;
}

.pw-unlock-block {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.invite-card {
  box-sizing: border-box;
  width: 100%;
  max-width: 440px;
  padding: 36px;
  border-radius: 22px;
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
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.invite-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
}

.invite-title {
  margin: 0;
  font-family: var(--font-brand);
  font-weight: 600;
  font-size: 23px;
  letter-spacing: 0.02em;
}

.invite-sub {
  margin: 0;
  font-size: 14px;
  color: #8F9990;
  line-height: 1.5;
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
  transition: background-color 0.15s ease;
}
.btn-primary:hover:not(:disabled) {
  background: #3DB82A;
}
.btn-primary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary.full {
  width: 100%;
}

.rec-caption {
  margin: -4px 0 0;
  text-align: center;
  font-size: 12.5px;
  line-height: 1.4;
  color: rgba(242, 245, 241, 0.55);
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
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.03);
  color: #F2F5F1;
  font: 500 15px var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.btn-oauth:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.07);
  border-color: rgba(255, 255, 255, 0.28);
}
.btn-oauth:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.shame-link {
  align-self: center;
  padding: 6px 8px;
  border: none;
  background: transparent;
  color: #8F9990;
  font: 500 13px var(--font-sans);
  cursor: pointer;
}
.shame-link:hover:not(:disabled) {
  color: #C3CBC4;
  text-decoration: underline;
}

.back-login-link {
  align-self: center;
  font-size: 13px;
  color: #8F9990;
  text-decoration: none;
}
.back-login-link:hover {
  color: #F2F5F1;
  text-decoration: underline;
}
</style>
