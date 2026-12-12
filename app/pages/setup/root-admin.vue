<template>
  <div class="root-admin-page">
    <TruckBackdrop mode="wizard" :dim="0.96" />

    <main class="wizard-container">
      <header class="wizard-header">
        <OpenKoqisLogo :dark="true" :size="24" />
        <span class="first-launch-tag">Первый запуск</span>
      </header>

      <div class="step-indicator">
        <span class="step-label">Шаг {{ currentStep }} из 4</span>
        <div class="step-bars" aria-hidden="true">
          <span class="step-bar" :class="{ 'is-active': currentStep >= 1 }" />
          <span class="step-bar" :class="{ 'is-active': currentStep >= 2 }" />
          <span class="step-bar" :class="{ 'is-active': currentStep >= 3 }" />
          <span class="step-bar" :class="{ 'is-active': currentStep >= 4 }" />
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
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4CD137" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="7.5" cy="15.5" r="4.5" />
                <path d="M10.7 12.3 20 3M17 6l3 3M14.5 8.5l2.5 2.5" />
              </svg>
            </span>
            <div class="feature-texts">
              <strong class="feature-name">Полный доступ</strong>
              <span class="feature-desc">Видит и меняет любые данные, роли и настройки системы.</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-green">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4CD137" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
                <circle cx="17" cy="9" r="2.5" />
                <path d="M16.5 14.2c2.8.2 5 2.2 5 5.3" />
              </svg>
            </span>
            <div class="feature-texts">
              <strong class="feature-name">Управляет администраторами</strong>
              <span class="feature-desc">Создаёт других пользователей, роли и распределяет права доступа.</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-amber">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F2A93B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </span>
            <div class="feature-texts">
              <strong class="feature-name">Его важно защитить</strong>
              <span class="feature-desc">Надёжно защитите вход и никому не передавайте доступ.</span>
            </div>
          </li>

          <li class="feature-item">
            <span class="feature-icon-box is-green">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4CD137" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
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
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </footer>
      </section>

      <!-- STEP 3A: CREATE LOCAL ROOT ADMIN -->
      <section v-else-if="currentStep === 3 && rootMode === 'CreateLocal'" class="step-content anim-fade">
        <div class="title-group">
          <h1 class="step-title">Создайте Root Admin</h1>
          <p class="step-paragraph">
            Введите токен инициализации сервера и данные нового аккаунта.
          </p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">
          {{ errorMessage }}
        </div>

        <form class="step-form" @submit.prevent="submitLocalRootAdmin">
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

          <div class="password-block">
            <AppInput
              v-model="form.password"
              type="password"
              label="Пароль"
              autocomplete="new-password"
              required
            />
            <div class="strength-meter-row">
              <div class="strength-bars">
                <span class="bar" :class="{ 'is-ok': passwordStrength >= 1 }" />
                <span class="bar" :class="{ 'is-ok': passwordStrength >= 2 }" />
                <span class="bar" :class="{ 'is-ok': passwordStrength >= 3 }" />
                <span class="bar" :class="{ 'is-ok': passwordStrength >= 4 }" />
              </div>
              <span class="strength-label">Надёжность: {{ strengthText }}</span>
            </div>
          </div>

          <div class="password-block">
            <AppInput
              v-model="form.confirmPass"
              type="password"
              label="Повторите пароль"
              autocomplete="new-password"
              required
            />
            <span v-if="form.password && form.password === form.confirmPass" class="match-badge">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
                <path d="M5 12l5 5 9-10" />
              </svg>
              Пароли совпадают
            </span>
          </div>

          <footer class="wizard-footer">
            <button type="button" class="action-btn-secondary" @click="currentStep = 2">
              Назад
            </button>
            <button
              type="submit"
              class="action-btn-primary"
              :disabled="isSubmitting || !canSubmitLocal"
            >
              <span>{{ isSubmitting ? 'Создание…' : 'Создать Root Admin' }}</span>
            </button>
          </footer>
        </form>
      </section>

      <!-- STEP 3B: LINK EXISTING ACCOUNT (NO IdP DETAILS, NO REPEAT PASSWORD) -->
      <section v-else-if="currentStep === 3 && rootMode === 'LinkExternal'" class="step-content anim-fade">
        <div class="title-group">
          <h1 class="step-title">Назначьте Root Admin</h1>
          <p class="step-paragraph">
            Введите токен инициализации и войдите в аккаунт, чтобы подтвердить его и назначить Root Admin.
          </p>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">
          {{ errorMessage }}
        </div>

        <form class="step-form" @submit.prevent="submitLinkPassword">
          <AppInput
            v-model="form.setupToken"
            label="Токен инициализации"
            autocomplete="off"
            required
          />

          <!-- Password verification (Login + single Password, no confirmation field) -->
          <template v-if="methods.password">
            <AppInput
              v-model="form.login"
              label="Логин"
              autocomplete="username"
              required
            />
            <AppInput
              v-model="form.password"
              type="password"
              label="Пароль"
              autocomplete="current-password"
              required
            />
            <button
              type="submit"
              class="action-btn-primary full"
              :disabled="isSubmitting || !form.setupToken.trim() || !form.login.trim() || !form.password"
            >
              <span>{{ isSubmitting ? 'Проверка…' : 'Подтвердить и назначить' }}</span>
            </button>
          </template>

          <!-- Passkey verification -->
          <template v-if="methods.passkeys">
            <div v-if="methods.password" class="divider">или подтвердите через</div>
            <button
              type="button"
              :class="methods.password ? 'btn-oauth' : 'action-btn-primary full'"
              :disabled="isSubmitting || !form.setupToken.trim()"
              @click="submitLinkPasskey"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="8" cy="15" r="4" />
                <path d="M10.85 12.15 19 4" />
                <path d="M18 5l2 2" />
                <path d="M15 8l2 2" />
              </svg>
              <span>Подтвердить через Passkey</span>
            </button>
          </template>

          <!-- OAuth verification (Google, Apple, etc.) -->
          <template v-if="methods.oauthProviders.length > 0">
            <div v-if="methods.password || methods.passkeys" class="divider">или</div>
            <div class="auth-group">
              <button
                v-for="provider in methods.oauthProviders"
                :key="provider.id"
                type="button"
                class="btn-oauth"
                :disabled="isSubmitting || !form.setupToken.trim()"
                @click="submitLinkOAuth(provider.id)"
              >
                <span>Войти через {{ provider.displayName }}</span>
              </button>
            </div>
          </template>

          <footer class="wizard-footer">
            <button type="button" class="action-btn-secondary" @click="currentStep = 2">
              Назад
            </button>
          </footer>
        </form>
      </section>

      <!-- STEP 4: DONE -->
      <section v-else-if="currentStep === 4" class="step-content anim-fade">
        <div class="success-icon-badge" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#071209" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
        </div>

        <h1 class="step-title">Root Admin готов</h1>
        <p class="step-paragraph">
          Установка готова к работе. Вы автоматически вошли в систему.
        </p>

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
          <NuxtLink to="/dashboard" class="action-btn-primary">
            <span>Перейти в панель управления</span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </NuxtLink>
        </footer>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: false })

const { authOptions, createRootAdmin, linkRootAdmin } = useAuth()

const currentStep = ref(1)
const isSubmitting = ref(false)
const errorMessage = ref<string | null>(null)

const rootMode = computed(() => authOptions.value.rootAdmin.mode)
const methods = computed(() => authOptions.value.methods)

const form = ref({
  setupToken: '',
  login: '',
  fullName: '',
  password: '',
  confirmPass: ''
})

const ruleLen = computed(() => form.value.password.length >= 12)
const ruleCase = computed(() => /[a-z]/.test(form.value.password) && /[A-Z]/.test(form.value.password))
const ruleDigit = computed(() => /\d/.test(form.value.password))
const ruleSpecial = computed(() => /[^a-zA-Z0-9]/.test(form.value.password))

const passwordStrength = computed(() => {
  let score = 0
  if (ruleLen.value) score++
  if (ruleCase.value) score++
  if (ruleDigit.value) score++
  if (ruleSpecial.value) score++
  return score
})

const strengthText = computed(() => {
  if (passwordStrength.value >= 4) return 'отличная'
  if (passwordStrength.value >= 3) return 'хорошая'
  if (passwordStrength.value >= 2) return 'средняя'
  return 'слабая'
})

const canSubmitLocal = computed(() => {
  return (
    form.value.setupToken.trim().length > 0 &&
    form.value.login.trim().length > 0 &&
    form.value.fullName.trim().length > 0 &&
    ruleLen.value &&
    form.value.password === form.value.confirmPass
  )
})

const submitLocalRootAdmin = async () => {
  errorMessage.value = null
  if (form.value.password !== form.value.confirmPass) {
    errorMessage.value = 'Пароли не совпадают.'
    return
  }

  isSubmitting.value = true
  try {
    await createRootAdmin({
      setupToken: form.value.setupToken.trim(),
      login: form.value.login.trim(),
      fullName: form.value.fullName.trim(),
      password: form.value.password
    })
    currentStep.value = 4
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось создать Root Admin.'
  } finally {
    isSubmitting.value = false
  }
}

const submitLinkPassword = async () => {
  errorMessage.value = null
  isSubmitting.value = true
  try {
    await linkRootAdmin({
      setupToken: form.value.setupToken.trim(),
      method: 'password',
      login: form.value.login.trim(),
      password: form.value.password
    })
    currentStep.value = 4
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось подтвердить аккаунт.'
  } finally {
    isSubmitting.value = false
  }
}

const submitLinkPasskey = async () => {
  errorMessage.value = null
  isSubmitting.value = true
  try {
    await linkRootAdmin({
      setupToken: form.value.setupToken.trim(),
      method: 'passkey'
    })
    currentStep.value = 4
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось подтвердить аккаунт через Passkey.'
  } finally {
    isSubmitting.value = false
  }
}

const submitLinkOAuth = async (providerId: string) => {
  errorMessage.value = null
  isSubmitting.value = true
  try {
    await linkRootAdmin({
      setupToken: form.value.setupToken.trim(),
      method: 'oauth',
      providerId
    })
    currentStep.value = 4
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Не удалось подтвердить аккаунт.'
  } finally {
    isSubmitting.value = false
  }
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
  grid-template-columns: repeat(4, minmax(0, 1fr));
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

.fields-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.password-block,
.auth-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.strength-meter-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 2px;
}

.strength-bars {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}

.bar {
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.1);
  transition: background-color 0.2s ease;
}
.bar.is-ok {
  background: #4CD137;
}

.strength-label {
  font-size: 12.5px;
  color: #8F9990;
}

.match-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  color: #7FE06C;
  padding-left: 2px;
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
.action-btn-secondary:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.28);
}

.btn-oauth {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 50px;
  padding: 0 18px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.03);
  color: #F2F5F1;
  font: 500 15px var(--font-sans);
  cursor: pointer;
  transition: all 0.15s ease;
}
.btn-oauth:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.07);
  border-color: rgba(255, 255, 255, 0.28);
}
.btn-oauth:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 560px) {
  .fields-row {
    grid-template-columns: 1fr;
  }
}
</style>
