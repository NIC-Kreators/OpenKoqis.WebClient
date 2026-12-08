<template>
  <div class="login-page-container" :class="[isDark ? 'theme-dark' : 'theme-light']">
    <div v-if="isDark" class="truck-backdrop">
      <TruckSilhouette :dim="0.35" placement="center" />
    </div>

    <!-- Top bar with clean Dark/Light theme toggle -->
    <div class="top-nav-bar">
      <div class="theme-switcher">
        <button
          type="button"
          class="theme-btn"
          :class="{ 'is-active': isDark }"
          @click="setTheme(true)"
        >
          <span>Тёмная</span>
        </button>
        <button
          type="button"
          class="theme-btn"
          :class="{ 'is-active': !isDark }"
          @click="setTheme(false)"
        >
          <span>Светлая</span>
        </button>
      </div>
    </div>

    <!-- Main Login Content -->
    <main class="login-main">
      <form class="login-card" @submit.prevent="handleLogin">
        <div class="logo-wrapper">
          <OpenKoqisLogo :dark="isDark" :size="26" />
        </div>

        <h1 class="login-title">Вход</h1>

        <div v-if="errorMessage" class="error-banner" role="alert">
          {{ errorMessage }}
        </div>

        <!-- Login -->
        <div class="form-group">
          <label for="li-id" class="form-label">Логин</label>
          <input
            id="li-id"
            v-model="loginId"
            type="text"
            placeholder="Введите логин"
            autocomplete="username"
            class="form-input"
            required
          />
        </div>

        <!-- Password -->
        <div class="form-group">
          <label for="li-pass" class="form-label">Пароль</label>
          <div class="input-with-button">
            <input
              id="li-pass"
              v-model="password"
              :type="isPasswordShown ? 'text' : 'password'"
              placeholder="Введите пароль"
              autocomplete="current-password"
              class="form-input has-toggle"
              required
            />
            <button
              type="button"
              class="password-toggle-btn"
              :aria-label="isPasswordShown ? 'Скрыть пароль' : 'Показать пароль'"
              @click="isPasswordShown = !isPasswordShown"
            >
              <svg v-if="isPasswordShown" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
              <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Submit Button -->
        <button type="submit" class="submit-btn" :disabled="isLoading">
          <svg v-if="isLoading" class="btn-spinner" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <path d="M12 3a9 9 0 1 1-9 9" />
          </svg>
          <span>{{ isLoading ? 'Входим…' : 'Войти' }}</span>
        </button>
      </form>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '~/composables/useAuth'

const router = useRouter()
const { signIn } = useAuth()

const isDark = ref(true)
const isPasswordShown = ref(false)
const isLoading = ref(false)
const errorMessage = ref<string | null>(null)
const loginId = ref('')
const password = ref('')

onMounted(() => {
  if (import.meta.client) {
    const saved = localStorage.getItem('openkoqis_theme')
    if (saved) {
      isDark.value = saved === 'dark'
    }
  }
})

const setTheme = (dark: boolean) => {
  isDark.value = dark
  if (import.meta.client) {
    localStorage.setItem('openkoqis_theme', dark ? 'dark' : 'light')
  }
}

const handleLogin = async () => {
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
</script>

<style scoped>
.login-page-container {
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
  background: #F4F6F2;
  color: #0E1410;
}

.truck-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.top-nav-bar {
  position: relative;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 16px 24px;
}

.theme-switcher {
  display: inline-flex;
  padding: 4px;
  border-radius: 12px;
  gap: 4px;
}
.theme-dark .theme-switcher {
  background: rgba(14, 17, 15, 0.9);
  border: 1px solid #1F2521;
}
.theme-light .theme-switcher {
  background: #FFFFFF;
  border: 1px solid #E0E5DE;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.theme-btn {
  padding: 8px 14px;
  border-radius: 8px;
  border: none;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  background: transparent;
  transition: all 0.15s ease;
}
.theme-dark .theme-btn {
  color: #A9B2AA;
}
.theme-dark .theme-btn.is-active {
  background: #1B2A1C;
  color: #4CD137;
}
.theme-light .theme-btn {
  color: #4E5950;
}
.theme-light .theme-btn.is-active {
  background: #EEF1EC;
  color: #2F7A22;
  font-weight: 600;
}

.login-main {
  position: relative;
  z-index: 5;
  box-sizing: border-box;
  flex: 1;
  padding: 32px 24px 64px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.login-card {
  box-sizing: border-box;
  width: 100%;
  max-width: 440px;
  padding: 40px;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  transition: all 0.25s ease;
}

.theme-dark .login-card {
  background: rgba(14, 17, 15, 0.88);
  border: 1px solid #1F2521;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(12px);
}

.theme-light .login-card {
  background: #FFFFFF;
  border: 1px solid #E0E5DE;
  box-shadow: 0 1px 2px rgba(14, 20, 16, 0.04), 0 12px 32px rgba(14, 20, 16, 0.06);
}

.logo-wrapper {
  display: flex;
  justify-content: center;
}

.login-title {
  margin: 0;
  text-align: center;
  font-family: 'Unbounded', system-ui, sans-serif;
  font-weight: 600;
  font-size: 26px;
  letter-spacing: -0.02em;
}

.error-banner {
  padding: 12px 14px;
  border-radius: 10px;
  background: rgba(201, 58, 43, 0.14);
  border: 1px solid rgba(201, 58, 43, 0.4);
  color: #FF8A7E;
  font-size: 13px;
  line-height: 1.4;
}
.theme-light .error-banner {
  background: #FDECEA;
  border-color: #F5C2BC;
  color: #B72B1D;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-size: 14px;
  font-weight: 500;
}
.theme-dark .form-label {
  color: #C3CBC4;
}
.theme-light .form-label {
  color: #3E4840;
}

.input-with-button {
  position: relative;
  width: 100%;
}

.form-input {
  box-sizing: border-box;
  width: 100%;
  height: 52px;
  padding: 0 16px;
  border-radius: 12px;
  font: 400 16px var(--font-sans);
  outline: none;
  transition: all 0.15s ease;
}
.form-input.has-toggle {
  padding-right: 56px;
}

.theme-dark .form-input {
  background: #0B0D0C;
  border: 1px solid #2F3631;
  color: #F2F5F1;
}
.theme-dark .form-input::placeholder {
  color: #6F7A70;
}
.theme-dark .form-input:hover {
  border-color: #3E4840;
}
.theme-dark .form-input:focus {
  border-color: #4CD137;
  box-shadow: 0 0 0 4px rgba(76, 209, 55, 0.25);
}

.theme-light .form-input {
  background: #FFFFFF;
  border: 1px solid #8A948A;
  color: #0E1410;
}
.theme-light .form-input::placeholder {
  color: #7A857B;
}
.theme-light .form-input:hover {
  border-color: #3E4840;
}
.theme-light .form-input:focus {
  border-color: #2F8F22;
  box-shadow: 0 0 0 4px rgba(76, 209, 55, 0.25);
}

.password-toggle-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 44px;
  height: 44px;
  border: none;
  border-radius: 10px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.15s ease;
}
.theme-dark .password-toggle-btn {
  color: #A9B2AA;
}
.theme-dark .password-toggle-btn:hover {
  color: #F2F5F1;
}
.theme-light .password-toggle-btn {
  color: #4E5950;
}
.theme-light .password-toggle-btn:hover {
  color: #0E1410;
}

.submit-btn {
  min-height: 52px;
  border: none;
  border-radius: 12px;
  background: #4CD137;
  color: #08130A;
  font: 600 16px var(--font-sans);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 4px;
  transition: background-color 0.15s ease;
}
.submit-btn:hover:not(:disabled) {
  background: #3DB82A;
}
.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.btn-spinner {
  animation: okSpin 0.8s linear infinite;
}
</style>
