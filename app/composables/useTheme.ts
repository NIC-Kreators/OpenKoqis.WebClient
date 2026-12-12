import { ref } from 'vue'

const THEME_STORAGE_KEY = 'openkoqis_theme'

const isDark = ref(false)
const initialized = ref(false)

export function useTheme() {
  const initTheme = () => {
    if (!import.meta.client || initialized.value) return
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark') {
      isDark.value = true
    } else if (saved === 'light') {
      isDark.value = false
    }
    initialized.value = true
  }

  const setDark = (dark: boolean) => {
    isDark.value = dark
    initialized.value = true
    if (import.meta.client) {
      localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light')
    }
  }

  const toggleTheme = () => {
    setDark(!isDark.value)
  }

  return {
    isDark,
    initTheme,
    setDark,
    toggleTheme
  }
}
