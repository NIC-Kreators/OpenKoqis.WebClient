<template>
  <div class="invite-page">
    <TruckBackdrop mode="front" :dim="0.62" />

    <main class="invite-main">
      <!-- STAGE 1: ACTIVATING / MANUAL CODE ENTRY -->
      <form v-if="stage === 'code'" class="invite-card" @submit.prevent="handleAcceptInvite">
        <div class="invite-header">
          <OpenKoqisLogo :dark="true" :size="24" />
          <h1 class="invite-title">Активация приглашения</h1>
          <p class="invite-sub">
            Введите 6-значный код, который вам передал администратор.
          </p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>

        <div class="form-stack">
          <AppInput
            v-if="!hasUrlFlowId"
            v-model="flowIdInput"
            label="Идентификатор приглашения"
            autocomplete="off"
            :dark="true"
            required
          />
          <AppInput
            v-model="codeInput"
            label="Код приглашения"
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
            <span>{{ isLoading ? 'Проверяем…' : 'Продолжить' }}</span>
          </button>
        </div>

        <NuxtLink to="/login" class="back-login-link">Вернуться ко входу</NuxtLink>
      </form>

      <!-- STAGE 2: AUTO-ACTIVATING SPINNER -->
      <div v-else-if="stage === 'activating'" class="invite-card">
        <div class="invite-header">
          <OpenKoqisLogo :dark="true" :size="24" />
          <h1 class="invite-title">Проверяем приглашение…</h1>
          <p class="invite-sub">Подождите секунду, активируем ваш аккаунт.</p>
        </div>
      </div>

      <!-- STAGE 3: CREDENTIAL SETUP (PASSKEY + OIDC + PASSWORD) -->
      <div v-else class="invite-card">
        <div class="invite-header">
          <OpenKoqisLogo :dark="true" :size="24" />
          <h1 class="invite-title">Добро пожаловать!</h1>
          <p class="invite-sub">
            Приглашение для
            <strong>{{ currentUser?.fullName || 'сотрудника' }}</strong>
            <span v-if="currentUser?.login"> (@{{ currentUser.login }})</span>
            принято. Выберите способ входа.
          </p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>

        <!-- 1. Passkey (Primary) -->
        <div v-if="authMethods.passkey" class="auth-group">
          <button
            type="button"
            class="btn-primary full"
            :disabled="isLoading"
            @click="handleRegisterPasskey"
          >
            <KeyRound :size="18" />
            <span>{{ isLoading ? 'Настраиваем…' : 'Настроить Passkey' }}</span>
          </button>
          <p class="rec-caption">Рекомендуется · Touch ID, Face ID или ключ</p>
        </div>

        <!-- 2. OIDC Providers -->
        <template v-if="authMethods.oidcProviders.length > 0">
          <div v-if="authMethods.passkey" class="divider">или привязать внешний аккаунт</div>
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
              <span>Привязать {{ provider.label }}</span>
            </button>
          </div>
        </template>

        <!-- 3. Password (behind anti-password modal unless sole method) -->
        <template v-if="authMethods.password">
          <template v-if="passwordUnlocked || !authMethods.passkey">
            <div v-if="authMethods.passkey || authMethods.oidcProviders.length > 0" class="divider">или пароль</div>
            <PasswordSetupForm
              :warning-text="authMethods.passkey ? '⚠️ Вы выбрали пароль. Вы сможете заменить его на Passkey и удалить пароль позже в профиле.' : ''"
              submit-label="Сохранить пароль и войти"
              loading-label="Сохраняем…"
              :submit-variant="authMethods.passkey ? 'secondary' : 'primary'"
              :loading="isLoading"
              :dark="true"
              @submit="handleSetPassword"
            />
          </template>

          <button
            v-else
            type="button"
            class="shame-link"
            :disabled="isLoading"
            @click="showPasswordModal = true"
          >
            Задать пароль (не рекомендуется)
          </button>
        </template>
      </div>
    </main>

    <PasswordWarningModal
      :open="showPasswordModal"
      title="⚠️ Зачем пароль в 2026 году?"
      :bullets="[
        'Passkey настраивается одним касанием Touch ID / Face ID.',
        'Пароль придётся запоминать, а ещё его могут украсть злоумышленники.'
      ]"
      checkbox-label="Я понимаю, что пароль менее безопасен, чем Passkey"
      primary-label="Настроить Passkey (Рекомендуется)"
      proceed-label="Всё равно задать пароль"
      :dark="true"
      @close="showPasswordModal = false"
      @use-passkey="onModalUsePasskey"
      @proceed="onModalProceedPassword"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { KeyRound } from 'lucide-vue-next'
import { useAuth } from '~/composables/useAuth'

const props = defineProps<{
  initialFlowId?: string
}>()

const router = useRouter()
const route = useRoute()
const {
  currentUser,
  isAuthenticated,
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
const stage = ref<'code' | 'activating' | 'credentials'>('code')
const isLoading = ref(false)
const errorMessage = ref<string | null>(null)
const passwordUnlocked = ref(false)
const showPasswordModal = ref(false)

const redeemInvite = async () => {
  errorMessage.value = null
  isLoading.value = true
  try {
    await acceptInvite(flowIdInput.value, codeInput.value)
    stage.value = 'credentials'
  } catch (err: unknown) {
    errorMessage.value =
      err instanceof Error ? err.message : 'Не удалось активировать приглашение. Проверьте код.'
    stage.value = 'code'
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  if (isAuthenticated.value && needsCredentialSetup.value) {
    stage.value = 'credentials'
    return
  }
  if (flowIdInput.value.trim() && codeInput.value.trim()) {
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
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось настроить Passkey.'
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
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось сохранить пароль.'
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
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось привязать внешний аккаунт.'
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

.invite-main {
  position: relative;
  z-index: 5;
  flex: 1;
  padding: 24px 20px 64px;
  display: flex;
  justify-content: center;
  align-items: center;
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
  letter-spacing: -0.025em;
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
