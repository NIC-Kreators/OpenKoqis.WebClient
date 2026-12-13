import { computed } from 'vue'

const THEME_STORAGE_KEY = 'openkoqis_theme'

export function useTheme() {
  const themeCookie = useCookie<'dark' | 'light'>(THEME_STORAGE_KEY, {
    default: () => 'light',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/'
  })

  const isDark = computed(() => themeCookie.value === 'dark')

  const initTheme = () => {
    if (!import.meta.client) return
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if ((saved === 'dark' || saved === 'light') && themeCookie.value !== saved) {
      themeCookie.value = saved
    }
  }

  const setDark = (dark: boolean) => {
    const next = dark ? 'dark' : 'light'
    themeCookie.value = next
    if (import.meta.client) {
      localStorage.setItem(THEME_STORAGE_KEY, next)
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
