import { ref, computed } from 'vue'
import type { CreateRootAdminRequest, TokensResponse, UserResponse } from '~/api/types'
import { useApi } from '~/composables/useApi'

const ACCESS_TOKEN_KEY = 'openkoqis_access_token'
const REFRESH_TOKEN_KEY = 'openkoqis_refresh_token'

const currentUser = ref<UserResponse | null>(null)
const effectiveAccess = ref<string[]>([])
const isRootConfigured = ref<boolean | null>(null)
const sessionRestored = ref(false)

function persistTokens(tokens: TokensResponse | null) {
  if (!import.meta.client) return
  if (tokens) {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }
}

function getStoredTokens(): TokensResponse | null {
  if (!import.meta.client) return null
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
  if (!accessToken || !refreshToken) return null
  return { accessToken, refreshToken }
}

export function useAuth() {
  const api = useApi()

  const isAuthenticated = computed(() => Boolean(currentUser.value))

  const displayRoleName = computed(() => {
    if (!currentUser.value) return ''
    if (currentUser.value.isRoot) return 'Root Admin'
    return currentUser.value.roleName || 'Пользователь'
  })

  const checkRootSetupStatus = async (force = false): Promise<boolean> => {
    if (!force && isRootConfigured.value !== null) {
      return isRootConfigured.value
    }
    const res = await api.auth.getRootSetupStatus()
    isRootConfigured.value = res.isRootConfigured
    return res.isRootConfigured
  }

  const createRootAdmin = async (req: CreateRootAdminRequest): Promise<void> => {
    const res = await api.auth.createRootAdmin(req)
    persistTokens(res.tokens)
    currentUser.value = res.user
    effectiveAccess.value = ['*:*']
    isRootConfigured.value = true
    sessionRestored.value = true
  }

  const signIn = async (login: string, password: string): Promise<void> => {
    const tokens = await api.auth.signIn({ login, password })
    persistTokens(tokens)
    const me = await api.auth.getCurrentUser()
    currentUser.value = me.user
    effectiveAccess.value = me.effectiveAccess
    sessionRestored.value = true
  }

  const restoreSession = async (): Promise<boolean> => {
    if (currentUser.value) {
      sessionRestored.value = true
      return true
    }
    if (sessionRestored.value) {
      return false
    }

    const stored = getStoredTokens()
    if (!stored) {
      sessionRestored.value = true
      return false
    }

    try {
      const me = await api.auth.getCurrentUser()
      currentUser.value = me.user
      effectiveAccess.value = me.effectiveAccess
      sessionRestored.value = true
      return true
    } catch {
      try {
        const refreshed = await api.auth.refresh({ refreshToken: stored.refreshToken })
        persistTokens(refreshed)
        const me = await api.auth.getCurrentUser()
        currentUser.value = me.user
        effectiveAccess.value = me.effectiveAccess
        sessionRestored.value = true
        return true
      } catch {
        persistTokens(null)
        currentUser.value = null
        effectiveAccess.value = []
        sessionRestored.value = true
        return false
      }
    }
  }

  const signOut = async (): Promise<void> => {
    const stored = getStoredTokens()
    if (stored?.refreshToken) {
      try {
        await api.auth.signOut({ refreshToken: stored.refreshToken })
      } catch {
        // Ignore network errors on sign-out and clear local session anyway
      }
    }
    persistTokens(null)
    currentUser.value = null
    effectiveAccess.value = []
  }

  const hasAccess = (resource: string, permission: string): boolean => {
    if (currentUser.value?.isRoot) return true
    return effectiveAccess.value.some(entry => {
      if (entry === '*:*') return true
      const [res, perms] = entry.split(':')
      if (res !== '*' && res !== resource) return false
      if (!perms) return false
      const list = perms.split(',')
      return list.includes('*') || list.includes(permission)
    })
  }

  return {
    currentUser,
    effectiveAccess,
    isAuthenticated,
    isRootConfigured,
    displayRoleName,
    checkRootSetupStatus,
    createRootAdmin,
    signIn,
    restoreSession,
    signOut,
    hasAccess
  }
}
