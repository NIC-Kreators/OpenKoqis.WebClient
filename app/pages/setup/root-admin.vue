<template>
  <div class="root-admin-page">
    <TruckBackdrop mode="wizard" :dim="0.96" />

    <main class="wizard-container">
      <header class="wizard-header">
        <OpenKoqisLogo :dark="true" :size="24" />
        <div class="wizard-header-right">
          <span class="first-launch-tag">{{ t('setup.firstLaunch') }}</span>
          <LanguageSwitcher variant="floating" />
        </div>
      </header>

      <Transition name="ok-fade">
        <div v-if="!isResolvingState" class="step-indicator">
          <span class="step-label">{{ t('setup.stepOf', { current: currentStep, total: 5 }) }}</span>
          <div class="step-bars" aria-hidden="true">
            <span class="step-bar" :class="{ 'is-active': currentStep >= 1 }" />
            <span class="step-bar" :class="{ 'is-active': currentStep >= 2 }" />
            <span class="step-bar" :class="{ 'is-active': currentStep >= 3 }" />
            <span class="step-bar" :class="{ 'is-active': currentStep >= 4 }" />
            <span class="step-bar" :class="{ 'is-active': currentStep >= 5 }" />
          </div>
        </div>
      </Transition>

      <Transition name="ok-slide-up" mode="out-in">
      <!-- INITIAL SESSION / STATUS RESOLUTION -->
      <div v-if="isResolvingState" key="resolving" class="wizard-loader">
        <AppLoader size="md" />
      </div>

      <!-- STEP 1: WELCOME -->
      <section v-else-if="currentStep === 1" key="step-1" class="step-content">
        <h1 class="step-title">{{ t('setup.step1Title') }}</h1>
        <p class="step-paragraph">
          {{ t('setup.step1Desc1') }}
        </p>
        <p class="step-paragraph">
          {{ t('setup.step1Desc2') }}
        </p>

        <footer class="wizard-footer">
          <button type="button" class="action-btn-primary" @click="currentStep = 2">
            <span>{{ t('setup.start') }}</span>
            <ArrowRight :size="17" />
          </button>
        </footer>
      </section>

      <!-- STEP 2: WHO IS ROOT -->
      <section v-else-if="currentStep === 2" key="step-2" class="step-content">
        <div class="title-group">
          <h1 class="step-title">{{ t('setup.step2Title') }}</h1>
          <p class="step-paragraph">
            {{ t('setup.step2Desc') }}
          </p>
        </div>

        <ul class="root-features-list">
          <li class="feature-item">
            <span class="feature-icon-box is-green">
              <KeyRound :size="20" color="#4CD137" />
            </span>
            <div class="feature-texts">
              <strong class="feature-name">{{ t('setup.features.fullAccessTitle') }}</strong>
              <span class="feature-desc">{{ t('setup.features.fullAccessDesc') }}</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-green">
              <Users :size="20" color="#4CD137" />
            </span>
            <div class="feature-texts">
              <strong class="feature-name">{{ t('setup.features.manageAdminsTitle') }}</strong>
              <span class="feature-desc">{{ t('setup.features.manageAdminsDesc') }}</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-amber">
              <ShieldCheck :size="20" color="#F2A93B" />
            </span>
            <div class="feature-texts">
              <strong class="feature-name">{{ t('setup.features.protectTitle') }}</strong>
              <span class="feature-desc">{{ t('setup.features.protectDesc') }}</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-green">
              <Clock :size="20" color="#4CD137" />
            </span>
            <div class="feature-texts">
              <strong class="feature-name">{{ t('setup.features.notDailyTitle') }}</strong>
              <span class="feature-desc">{{ t('setup.features.notDailyDesc') }}</span>
            </div>
          </li>
        </ul>

        <footer class="wizard-footer">
          <button type="button" class="action-btn-secondary" @click="currentStep = 1">
            {{ t('common.back') }}
          </button>
          <button type="button" class="action-btn-primary" @click="currentStep = 3">
            <span>{{ t('common.next') }}</span>
            <ArrowRight :size="17" />
          </button>
        </footer>
      </section>

      <!-- STEP 3: ACCOUNT DATA (NO PASSWORD) -->
      <section v-else-if="currentStep === 3" key="step-3" class="step-content">
        <div class="title-group">
          <h1 class="step-title">{{ t('setup.step3Title') }}</h1>
          <p class="step-paragraph">
            {{ t('setup.step3Desc') }}
          </p>
        </div>

        <Transition name="ok-slide-down">
          <div v-if="errorMessage" class="error-banner" role="alert">
            {{ errorMessage }}
          </div>
        </Transition>

        <form class="step-form" @submit.prevent="submitRootAccount">
          <AppInput
            v-model="form.setupToken"
            :label="t('setup.setupToken')"
            autocomplete="off"
            required
          />

          <div class="fields-row">
            <AppInput
              v-model="form.login"
              :label="t('setup.login')"
              autocomplete="username"
              required
            />
            <AppInput
              v-model="form.fullName"
              :label="t('setup.fullName')"
              autocomplete="name"
              required
            />
          </div>

          <AppInput
            v-model="form.email"
            type="email"
            :label="t('setup.emailOptional')"
            autocomplete="email"
          />

          <footer class="wizard-footer">
            <button type="button" class="action-btn-secondary" :disabled="isSubmitting" @click="currentStep = 2">
              {{ t('common.back') }}
            </button>
            <button
              type="submit"
              class="action-btn-primary"
              :disabled="isSubmitting || !canSubmitAccount"
            >
              <span>{{ isSubmitting ? t('setup.creating') : t('common.next') }}</span>
              <ArrowRight v-if="!isSubmitting" :size="17" />
            </button>
          </footer>
        </form>
      </section>

      <!-- STEP 4: CONFIGURE SIGN-IN (PASSKEY-FIRST / OIDC / PASSWORD) -->
      <section v-else-if="currentStep === 4" key="step-4" class="step-content">
        <div class="title-group">
          <h1 class="step-title">{{ t('setup.step4Title') }}</h1>
          <p class="step-paragraph">
            {{ step4Subtitle }}
          </p>
        </div>

        <Transition name="ok-slide-down">
          <div v-if="errorMessage" class="error-banner" role="alert">
            {{ errorMessage }}
          </div>
        </Transition>

        <div class="step-form">
          <div v-if="authMethods.passkey" class="passkey-cta-group">
            <button
              type="button"
              class="action-btn-primary full"
              :disabled="isSubmitting"
              @click="handleRegisterPasskey"
            >
              <KeyRound :size="18" />
              <span>{{ isSubmitting ? t('setup.registeringPasskey') : t('setup.setupPasskey') }}</span>
            </button>
            <p class="rec-caption">{{ t('login.passkeyRecommended') }}</p>
          </div>

          <template v-if="authMethods.oidcProviders.length > 0">
            <div v-if="authMethods.passkey" class="divider">{{ t('setup.orLinkExternal') }}</div>
            <div class="oidc-group">
              <button
                v-for="provider in authMethods.oidcProviders"
                :key="provider.id"
                type="button"
                :class="isSingleOidcOnly ? 'action-btn-primary full' : 'btn-oauth'"
                :disabled="isSubmitting"
                @click="handleLinkOidc(provider.id)"
              >
                <OidcProviderIcon
                  :provider-id="provider.id"
                  :dark="true"
                  :on-primary="isSingleOidcOnly"
                />
                <span>{{ t('setup.linkProvider', { provider: provider.label }) }}</span>
              </button>
            </div>
          </template>

          <template v-if="authMethods.password">
            <Transition name="ok-slide-up" mode="out-in">
              <div
                v-if="passwordUnlocked || (!authMethods.passkey && authMethods.oidcProviders.length === 0)"
                key="pw-form"
                class="pw-unlock-block"
              >
                <div v-if="authMethods.passkey || authMethods.oidcProviders.length > 0" class="divider">{{ t('setup.orPassword') }}</div>
                <PasswordSetupForm
                  :warning-text="authMethods.passkey ? t('setup.passwordWarning') : ''"
                  :submit-label="t('setup.saveAndFinish')"
                  :loading-label="t('setup.saving')"
                  :submit-variant="authMethods.passkey || authMethods.oidcProviders.length > 0 ? 'secondary' : 'primary'"
                  :loading="isSubmitting"
                  :dark="true"
                  @submit="handleSetPassword"
                />
              </div>

              <div v-else key="pw-link" class="alt-method-row">
                <button
                  type="button"
                  class="shame-link"
                  :disabled="isSubmitting"
                  @click="showPasswordModal = true"
                >
                  {{ t('setup.setPasswordNotRecommended') }}
                </button>
              </div>
            </Transition>
          </template>
        </div>
      </section>

      <!-- STEP 5: DONE -->
      <section v-else-if="currentStep === 5" key="step-5" class="step-content">
        <div class="success-icon-badge" aria-hidden="true">
          <Check :size="30" color="#071209" :stroke-width="2.6" />
        </div>

        <div class="title-group">
          <h1 class="step-title">{{ t('setup.step5Title') }}</h1>
          <p class="step-paragraph">
            {{ t('setup.step5Desc') }}
          </p>
        </div>

        <ol class="next-steps-list">
          <li class="next-step-item">
            <span class="step-num">1</span>
            <span>{{ t('setup.nextStep1') }}</span>
          </li>
          <li class="next-step-item">
            <span class="step-num">2</span>
            <span>{{ t('setup.nextStep2') }}</span>
          </li>
          <li class="next-step-item">
            <span class="step-num">3</span>
            <span>{{ t('setup.nextStep3') }}</span>
          </li>
        </ol>

        <footer class="wizard-footer">
          <NuxtLink :to="isAuthenticated ? '/dashboard' : '/login'" class="action-btn-primary">
            <span>{{ isAuthenticated ? t('setup.openDashboard') : t('setup.goToLogin') }}</span>
            <ArrowRight :size="17" />
          </NuxtLink>
        </footer>
      </section>
      </Transition>
    </main>

    <!-- Anti-password warning modal for Step 4 -->
    <PasswordWarningModal
      :open="showPasswordModal"
      :title="t('setup.passwordModal.title')"
      :bullets="[
        t('setup.passwordModal.bullet1'),
        t('setup.passwordModal.bullet2')
      ]"
      :checkbox-label="t('setup.passwordModal.checkbox')"
      :primary-label="t('setup.passwordModal.primary')"
      :proceed-label="t('setup.passwordModal.proceed')"
      :dark="true"
      @close="showPasswordModal = false"
      @use-passkey="onModalUsePasskey"
      @proceed="onModalProceedPassword"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { ArrowRight, Check, Clock, KeyRound, ShieldCheck, Users } from 'lucide-vue-next'
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: false })

const { t } = useI18n()

const {
  authMethods,
  currentUser,
  isAuthenticated,
  isRootConfigured,
  rootStatusKnown,
  sessionRestored,
  needsCredentialSetup,
  createRootAdmin,
  acceptInvite,
  registerPasskey,
  setPassword,
  startOidcSignIn
} = useAuth()

const isSingleOidcOnly = computed(
  () =>
    authMethods.value.oidcProviders.length === 1 &&
    !authMethods.value.passkey &&
    !authMethods.value.password
)

const step4Subtitle = computed(() => {
  if (authMethods.value.passkey && authMethods.value.oidcProviders.length > 0) {
    return t('setup.step4SubPasskeyOidc')
  }
  if (authMethods.value.passkey) {
    return t('setup.step4SubPasskey')
  }
  if (authMethods.value.oidcProviders.length > 0) {
    return t('setup.step4SubOidc')
  }
  return t('setup.step4SubPassword')
})

const shouldResumeCredentialStep = computed(
  () => Boolean(isAuthenticated.value && currentUser.value?.isRoot && needsCredentialSetup.value)
)

const isClientReady = ref(false)
const currentStep = ref(shouldResumeCredentialStep.value ? 4 : 1)
const isSubmitting = ref(false)
const errorMessage = ref<string | null>(null)
const passwordUnlocked = ref(false)
const showPasswordModal = ref(false)

const isResolvingState = computed(() => {
  if (rootStatusKnown.value && isRootConfigured.value === false) return false
  if (!isClientReady.value) return true
  if (isSubmitting.value) return false
  if (currentStep.value >= 4) return false
  if (!sessionRestored.value) return true
  if (rootStatusKnown.value && isRootConfigured.value && !shouldResumeCredentialStep.value) {
    return true
  }
  return false
})

const syncResumeStep = () => {
  if (shouldResumeCredentialStep.value && currentStep.value < 4) {
    currentStep.value = 4
  }
}

onMounted(() => {
  syncResumeStep()
  isClientReady.value = true
})

watch(shouldResumeCredentialStep, resume => {
  if (resume && currentStep.value < 4) {
    currentStep.value = 4
  }
}, { immediate: true })

const form = ref({
  setupToken: '',
  login: 'root.admin',
  fullName: '',
  email: ''
})

const canSubmitAccount = computed(
  () =>
    form.value.setupToken.trim().length > 0 &&
    form.value.login.trim().length > 0 &&
    form.value.fullName.trim().length > 0
)

const submitRootAccount = async () => {
  errorMessage.value = null
  isSubmitting.value = true
  try {
    const res = await createRootAdmin({
      setupToken: form.value.setupToken.trim(),
      login: form.value.login.trim(),
      fullName: form.value.fullName.trim(),
      email: form.value.email.trim() || null
    })

    if (res.invite) {
      await acceptInvite(res.invite.flowId, res.invite.code)
      currentStep.value = 4
    } else {
      // External identity linked — no credential setup step needed
      currentStep.value = 5
    }
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : t('setup.errors.createFailed')
  } finally {
    isSubmitting.value = false
  }
}

const handleRegisterPasskey = async () => {
  errorMessage.value = null
  isSubmitting.value = true
  try {
    await registerPasskey()
    currentStep.value = 5
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : t('setup.errors.passkeyFailed')
  } finally {
    isSubmitting.value = false
  }
}

const handleSetPassword = async (password: string) => {
  errorMessage.value = null
  isSubmitting.value = true
  try {
    await setPassword(password)
    currentStep.value = 5
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : t('setup.errors.passwordFailed')
  } finally {
    isSubmitting.value = false
  }
}

const handleLinkOidc = async (providerId: string) => {
  errorMessage.value = null
  isSubmitting.value = true
  try {
    await startOidcSignIn(providerId)
    if (useRuntimeConfig().public.useMockApi) {
      currentStep.value = 5
    }
  } catch (err: unknown) {
    errorMessage.value =
      err instanceof Error ? err.message : t('setup.errors.oidcFailed')
    isSubmitting.value = false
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
.root-admin-page {
  position: relative;
  width: 100%;
  min-height: 100vh;
  background: #050605;
  color: #F2F5F1;
  font-family: var(--font-sans);
  overflow-x: hidden;
}

.wizard-container {
  position: relative;
  box-sizing: border-box;
  max-width: 620px;
  min-height: 100vh;
  padding: 44px clamp(24px, 5vw, 80px);
  display: flex;
  flex-direction: column;
  gap: 32px;
  z-index: 5;
}

.wizard-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.wizard-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.first-launch-tag,
.step-label {
  font-size: 12.5px;
  color: #8F9990;
}

.step-indicator {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.step-bars {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.step-bar {
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.1);
  transition: background-color 0.35s var(--ease-smooth), box-shadow 0.35s var(--ease-smooth);
}
.step-bar.is-active {
  background: #4CD137;
  box-shadow: 0 0 8px rgba(76, 209, 55, 0.35);
}

.step-content {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 22px;
}

.wizard-loader {
  flex-grow: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pw-unlock-block {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.title-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.anim-fade {
  animation: okFade 0.5s ease-out both;
}

.step-title {
  margin: 0;
  font-family: var(--font-brand);
  font-weight: 600;
  font-size: clamp(26px, 2.8vw, 38px);
  line-height: 1.18;
  letter-spacing: 0.02em;
}

.step-paragraph {
  margin: 0;
  font-size: 16px;
  line-height: 1.6;
  color: #C3CBC4;
  max-width: 460px;
}

.error-banner {
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(224, 79, 64, 0.14);
  border: 1px solid rgba(224, 79, 64, 0.35);
  color: #FF8A7E;
  font-size: 13.5px;
  max-width: 460px;
}

.root-features-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.feature-item {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.feature-icon-box {
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.feature-icon-box.is-green {
  background: rgba(76, 209, 55, 0.1);
}
.feature-icon-box.is-amber {
  background: rgba(242, 169, 59, 0.12);
}

.feature-texts {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.feature-name {
  font-size: 15px;
  font-weight: 600;
  color: #F2F5F1;
}

.feature-desc {
  font-size: 14px;
  line-height: 1.48;
  color: #8F9990;
}

.step-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 460px;
}

.oidc-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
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

.fields-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.alt-method-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  margin-top: 4px;
}

.shame-link {
  padding: 6px 0;
  border: none;
  background: transparent;
  color: #8F9990;
  font: 500 13.5px var(--font-sans);
  cursor: pointer;
  transition: color 0.15s ease;
}
.shame-link:hover:not(:disabled) {
  color: #C3CBC4;
  text-decoration: underline;
}

.passkey-cta-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rec-caption {
  margin: 0;
  text-align: center;
  font-size: 12.5px;
  line-height: 1.4;
  color: rgba(242, 245, 241, 0.55);
}

.divider {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #8F9990;
  font-size: 12.5px;
  margin: 4px 0;
}
.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
}

.success-icon-badge {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #4CD137;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 0 10px rgba(76, 209, 55, 0.1), 0 0 40px rgba(76, 209, 55, 0.3);
  animation: okPop 0.6s ease-out both;
}

.next-steps-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.next-step-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 13px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 14.5px;
}

.step-num {
  flex: none;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: rgba(76, 209, 55, 0.12);
  color: #7FE06C;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 12.5px;
}

.wizard-footer {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.action-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 50px;
  padding: 0 24px;
  border-radius: 12px;
  background: #4CD137;
  color: #071209;
  font: 600 15.5px var(--font-sans);
  text-decoration: none;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s var(--ease-smooth), transform 0.2s var(--ease-smooth), box-shadow 0.2s var(--ease-smooth);
}
.action-btn-primary.full {
  width: 100%;
}
.action-btn-primary:hover:not(:disabled) {
  background: #3DB82A;
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(76, 209, 55, 0.24);
}
.action-btn-primary:active:not(:disabled) {
  transform: translateY(0);
}
.action-btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 50px;
  padding: 0 20px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: #F2F5F1;
  font: 500 15px var(--font-sans);
  cursor: pointer;
  transition: all 0.15s ease;
}
.action-btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.28);
}

@media (max-width: 540px) {
  .fields-row {
    grid-template-columns: 1fr;
  }
}
</style>
