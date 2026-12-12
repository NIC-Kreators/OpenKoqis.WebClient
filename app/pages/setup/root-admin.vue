<template>
  <div class="root-admin-page">
    <TruckBackdrop mode="wizard" :dim="0.96" />

    <main class="wizard-container">
      <header class="wizard-header">
        <OpenKoqisLogo :dark="true" :size="24" />
        <span class="first-launch-tag">Первый запуск</span>
      </header>

      <div class="step-indicator">
        <span class="step-label">Шаг {{ currentStep }} из 5</span>
        <div class="step-bars" aria-hidden="true">
          <span class="step-bar" :class="{ 'is-active': currentStep >= 1 }" />
          <span class="step-bar" :class="{ 'is-active': currentStep >= 2 }" />
          <span class="step-bar" :class="{ 'is-active': currentStep >= 3 }" />
          <span class="step-bar" :class="{ 'is-active': currentStep >= 4 }" />
          <span class="step-bar" :class="{ 'is-active': currentStep >= 5 }" />
        </div>
      </div>

      <!-- STEP 1: WELCOME -->
      <section v-if="currentStep === 1" class="step-content anim-fade">
        <h1 class="step-title">Добро пожаловать в&nbsp;OpenKoqis</h1>
        <p class="step-paragraph">
          Открытая платформа для умного вывоза мусора. Датчики в контейнерах сообщают об уровне заполнения, а система помогает планировать маршруты.
        </p>
        <p class="step-paragraph">
          Сначала настроим Root Admin — главный аккаунт этой установки.
        </p>

        <footer class="wizard-footer">
          <button type="button" class="action-btn-primary" @click="currentStep = 2">
            <span>Начать</span>
            <ArrowRight :size="17" />
          </button>
        </footer>
      </section>

      <!-- STEP 2: WHO IS ROOT -->
      <section v-else-if="currentStep === 2" class="step-content anim-fade">
        <div class="title-group">
          <h1 class="step-title">Кто такой Root Admin</h1>
          <p class="step-paragraph">
            Главный аккаунт установки. Важно знать, чем он отличается от обычного.
          </p>
        </div>

        <ul class="root-features-list">
          <li class="feature-item">
            <span class="feature-icon-box is-green">
              <KeyRound :size="20" color="#4CD137" />
            </span>
            <div class="feature-texts">
              <strong class="feature-name">Полный доступ</strong>
              <span class="feature-desc">Видит и меняет любые данные, роли и настройки системы.</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-green">
              <Users :size="20" color="#4CD137" />
            </span>
            <div class="feature-texts">
              <strong class="feature-name">Управляет администраторами</strong>
              <span class="feature-desc">Создаёт других администраторов и распределяет права доступа.</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-amber">
              <ShieldCheck :size="20" color="#F2A93B" />
            </span>
            <div class="feature-texts">
              <strong class="feature-name">Его важно защитить</strong>
              <span class="feature-desc">Надёжно защитите вход и никому не передавайте доступ.</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-green">
              <Clock :size="20" color="#4CD137" />
            </span>
            <div class="feature-texts">
              <strong class="feature-name">Не для каждого дня</strong>
              <span class="feature-desc">Для повседневной работы создайте отдельный аккаунт администратора.</span>
            </div>
          </li>
        </ul>

        <footer class="wizard-footer">
          <button type="button" class="action-btn-secondary" @click="currentStep = 1">
            Назад
          </button>
          <button type="button" class="action-btn-primary" @click="currentStep = 3">
            <span>Дальше</span>
            <ArrowRight :size="17" />
          </button>
        </footer>
      </section>

      <!-- STEP 3: ACCOUNT DATA (NO PASSWORD) -->
      <section v-else-if="currentStep === 3" class="step-content anim-fade">
        <div class="title-group">
          <h1 class="step-title">Создайте Root Admin</h1>
          <p class="step-paragraph">
            Введите токен инициализации и данные аккаунта.
          </p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">
          {{ errorMessage }}
        </div>

        <form class="step-form" @submit.prevent="submitRootAccount">
          <AppInput
            v-model="form.setupToken"
            label="Токен инициализации"
            autocomplete="off"
            required
          />

          <div class="fields-row">
            <AppInput
              v-model="form.login"
              label="Логин"
              autocomplete="username"
              required
            />
            <AppInput
              v-model="form.fullName"
              label="Полное имя"
              autocomplete="name"
              required
            />
          </div>

          <AppInput
            v-model="form.email"
            type="email"
            label="Email (необязательно)"
            autocomplete="email"
          />

          <footer class="wizard-footer">
            <button type="button" class="action-btn-secondary" :disabled="isSubmitting" @click="currentStep = 2">
              Назад
            </button>
            <button
              type="submit"
              class="action-btn-primary"
              :disabled="isSubmitting || !canSubmitAccount"
            >
              <span>{{ isSubmitting ? 'Создание…' : 'Дальше' }}</span>
              <ArrowRight v-if="!isSubmitting" :size="17" />
            </button>
          </footer>
        </form>
      </section>

      <!-- STEP 4: CONFIGURE SIGN-IN (PASSKEY-FIRST / OIDC / PASSWORD) -->
      <section v-else-if="currentStep === 4" class="step-content anim-fade">
        <div class="title-group">
          <h1 class="step-title">Настройте вход</h1>
          <p class="step-paragraph">
            {{ step4Subtitle }}
          </p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">
          {{ errorMessage }}
        </div>

        <div class="step-form">
          <div v-if="authMethods.passkey" class="passkey-cta-group">
            <button
              type="button"
              class="action-btn-primary full"
              :disabled="isSubmitting"
              @click="handleRegisterPasskey"
            >
              <KeyRound :size="18" />
              <span>{{ isSubmitting ? 'Регистрация Passkey…' : 'Настроить Passkey' }}</span>
            </button>
            <p class="rec-caption">Рекомендуется · Touch ID, Face ID или ключ</p>
          </div>

          <template v-if="authMethods.oidcProviders.length > 0">
            <div v-if="authMethods.passkey" class="divider">или привязать внешний аккаунт</div>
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
                <span>Привязать {{ provider.label }}</span>
              </button>
            </div>
          </template>

          <template v-if="authMethods.password">
            <template v-if="passwordUnlocked || (!authMethods.passkey && authMethods.oidcProviders.length === 0)">
              <div v-if="authMethods.passkey || authMethods.oidcProviders.length > 0" class="divider">или пароль</div>
              <PasswordSetupForm
                :warning-text="authMethods.passkey ? '⚠️ Вы задаёте пароль для Root Admin. Рекомендуем добавить Passkey и удалить пароль позже.' : ''"
                submit-label="Сохранить и завершить"
                loading-label="Сохраняем…"
                :submit-variant="authMethods.passkey || authMethods.oidcProviders.length > 0 ? 'secondary' : 'primary'"
                :loading="isSubmitting"
                :dark="true"
                @submit="handleSetPassword"
              />
            </template>

            <div v-else class="alt-method-row">
              <button
                type="button"
                class="shame-link"
                :disabled="isSubmitting"
                @click="showPasswordModal = true"
              >
                Задать пароль (не рекомендуется)
              </button>
            </div>
          </template>
        </div>
      </section>

      <!-- STEP 5: DONE -->
      <section v-else-if="currentStep === 5" class="step-content anim-fade">
        <div class="success-icon-badge" aria-hidden="true">
          <Check :size="30" color="#071209" :stroke-width="2.6" />
        </div>

        <div class="title-group">
          <h1 class="step-title">Root Admin готов</h1>
          <p class="step-paragraph">
            Аккаунт и вход настроены. Что сделать дальше:
          </p>
        </div>

        <ol class="next-steps-list">
          <li class="next-step-item">
            <span class="step-num">1</span>
            <span>Создайте администратора для повседневной работы</span>
          </li>
          <li class="next-step-item">
            <span class="step-num">2</span>
            <span>Добавьте первые контейнеры с датчиками</span>
          </li>
          <li class="next-step-item">
            <span class="step-num">3</span>
            <span>Добавьте технику для планирования вывоза</span>
          </li>
        </ol>

        <footer class="wizard-footer">
          <NuxtLink :to="isAuthenticated ? '/dashboard' : '/login'" class="action-btn-primary">
            <span>{{ isAuthenticated ? 'Открыть панель управления' : 'Перейти ко входу' }}</span>
            <ArrowRight :size="17" />
          </NuxtLink>
        </footer>
      </section>
    </main>

    <!-- Anti-password warning modal for Step 4 -->
    <PasswordWarningModal
      :open="showPasswordModal"
      title="⚠️ Для Root Admin пароль особенно опасен"
      :bullets="[
        'Root Admin имеет полный доступ ко всей системе.',
        'Passkey защищён от фишинга и не может утечь в базе паролей.'
      ]"
      checkbox-label="Я осознаю риски и всё равно хочу задать пароль для Root Admin"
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
import { ref, computed, watch, onMounted } from 'vue'
import { ArrowRight, Check, Clock, KeyRound, ShieldCheck, Users } from 'lucide-vue-next'
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: false })

const {
  authMethods,
  currentUser,
  isAuthenticated,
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
    return 'Защитите аккаунт Root Admin с помощью Passkey (Touch ID / Face ID / ключ безопасности) или привяжите внешний аккаунт.'
  }
  if (authMethods.value.passkey) {
    return 'Защитите аккаунт Root Admin с помощью Passkey (Touch ID / Face ID / ключ безопасности).'
  }
  if (authMethods.value.oidcProviders.length > 0) {
    return 'Привяжите внешний аккаунт для входа в Root Admin.'
  }
  return 'Задайте пароль для входа в аккаунт Root Admin.'
})

const shouldResumeCredentialStep = computed(
  () => Boolean(isAuthenticated.value && currentUser.value?.isRoot && needsCredentialSetup.value)
)

const currentStep = ref(1)

const syncResumeStep = () => {
  if (shouldResumeCredentialStep.value && currentStep.value < 4) {
    currentStep.value = 4
  }
}

onMounted(syncResumeStep)

watch(shouldResumeCredentialStep, resume => {
  if (resume && currentStep.value < 4) {
    currentStep.value = 4
  }
})
const isSubmitting = ref(false)
const errorMessage = ref<string | null>(null)
const passwordUnlocked = ref(false)
const showPasswordModal = ref(false)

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
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось создать Root Admin.'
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
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось настроить Passkey.'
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
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось сохранить пароль.'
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
      err instanceof Error ? err.message : 'Не удалось привязать внешний аккаунт.'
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
  transition: background-color 0.25s ease;
}
.step-bar.is-active {
  background: #4CD137;
}

.step-content {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 22px;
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
  letter-spacing: -0.025em;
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
  transition: background-color 0.15s ease;
}
.action-btn-primary.full {
  width: 100%;
}
.action-btn-primary:hover:not(:disabled) {
  background: #3DB82A;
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
