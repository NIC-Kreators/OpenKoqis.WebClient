import { ref, computed } from 'vue'
import type {
  AuthOptionsResponse,
  CreateRootAdminRequest,
  LinkRootAdminRequest,
  TokensResponse,
  UserResponse
} from '~/api/types'
import { useApi } from '~/composables/useApi'

const ACCESS_TOKEN_KEY = 'openkoqis_access_token'
const REFRESH_TOKEN_KEY = 'openkoqis_refresh_token'

const DEFAULT_AUTH_OPTIONS: AuthOptionsResponse = {
  rootAdmin: {
    isConfigured: true,
    mode: 'CreateLocal'
  },
  methods: {
    password: false,
    passkeys: true,
    smsOtp: false,
    oauthProviders: [
      { id: 'google', type: 'google', displayName: 'Google' },
      { id: 'apple', type: 'apple', displayName: 'Apple' }
    ]
  }
}

const currentUser = ref<UserResponse | null>(null)
const effectiveAccess = ref<string[]>([])
const isRootConfigured = ref<boolean | null>(null)
const authOptions = ref<AuthOptionsResponse>(DEFAULT_AUTH_OPTIONS)
const authOptionsLoaded = ref(false)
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

  const completeSignIn = async (tokens: TokensResponse): Promise<void> => {
    persistTokens(tokens)
    const me = await api.auth.getCurrentUser()
    currentUser.value = me.user
    effectiveAccess.value = me.effectiveAccess
    sessionRestored.value = true
  }

  const loadAuthOptions = async (force = false): Promise<AuthOptionsResponse> => {
    if (!force && authOptionsLoaded.value) {
      return authOptions.value
    }
    try {
      const options = await api.auth.getAuthOptions()
      authOptions.value = options
      isRootConfigured.value = options.rootAdmin.isConfigured
      authOptionsLoaded.value = true
      return options
    } catch {
      // Fallback for backends that only expose /api/v1/auth/root/status
      const status = await api.auth.getRootSetupStatus()
      isRootConfigured.value = status.isRootConfigured
      authOptions.value = {
        ...DEFAULT_AUTH_OPTIONS,
        rootAdmin: {
          ...DEFAULT_AUTH_OPTIONS.rootAdmin,
          isConfigured: status.isRootConfigured
        }
      }
      authOptionsLoaded.value = true
      return authOptions.value
    }
  }

  const checkRootSetupStatus = async (force = false): Promise<boolean> => {
    if (!force && isRootConfigured.value !== null) {
      return isRootConfigured.value
    }
    const options = await loadAuthOptions(force)
    return options.rootAdmin.isConfigured
  }

  const createRootAdmin = async (req: CreateRootAdminRequest): Promise<void> => {
    const res = await api.auth.createRootAdmin(req)
    persistTokens(res.tokens)
    currentUser.value = res.user
    effectiveAccess.value = ['*:*']
    isRootConfigured.value = true
    authOptions.value = {
      ...authOptions.value,
      rootAdmin: { ...authOptions.value.rootAdmin, isConfigured: true }
    }
    sessionRestored.value = true
  }

  const linkRootAdmin = async (req: LinkRootAdminRequest): Promise<void> => {
    const res = await api.auth.linkRootAdmin(req)
    persistTokens(res.tokens)
    currentUser.value = res.user
    effectiveAccess.value = ['*:*']
    isRootConfigured.value = true
    authOptions.value = {
      ...authOptions.value,
      rootAdmin: { ...authOptions.value.rootAdmin, isConfigured: true }
    }
    sessionRestored.value = true
  }

  const signIn = async (login: string, password: string): Promise<void> => {
    const tokens = await api.auth.signIn({ login, password })
    await completeSignIn(tokens)
  }

  const signInWithPasskey = async (): Promise<void> => {
    const { challengeId, publicKey } = await api.auth.beginPasskeySignIn()
    let credential: unknown = { id: 'mock-passkey-credential' }
    if (import.meta.client && window.PublicKeyCredential && navigator.credentials?.get) {
      try {
        const res = await navigator.credentials.get({
          publicKey: publicKey as unknown as PublicKeyCredentialRequestOptions
        })
        if (res) credential = res
      } catch {
        // In mock mode or unsupported local dev origins, allow mock verification to continue
      }
    }
    const tokens = await api.auth.verifyPasskeySignIn({ challengeId, credential })
    await completeSignIn(tokens)
  }

  const signInWithOAuth = async (providerId: string): Promise<void> => {
    const config = useRuntimeConfig()
    if (config.public.useMockApi) {
      const tokens = await api.auth.exchangeOAuthCode(providerId, { code: 'mock-oauth-code' })
      await completeSignIn(tokens)
      return
    }
    if (import.meta.client) {
      const redirectUri = `${window.location.origin}/login?provider=${encodeURIComponent(providerId)}`
      window.location.href = api.auth.getOAuthAuthorizeUrl(providerId, redirectUri)
    }
  }

  const exchangeOAuthCode = async (providerId: string, code: string): Promise<void> => {
    const tokens = await api.auth.exchangeOAuthCode(providerId, { code })
    await completeSignIn(tokens)
  }

  const requestSmsOtp = async (phoneNumber: string): Promise<void> => {
    await api.auth.requestSmsOtp({ phoneNumber })
  }

  const verifySmsOtp = async (phoneNumber: string, code: string): Promise<void> => {
    const tokens = await api.auth.verifySmsOtp({ phoneNumber, code })
    await completeSignIn(tokens)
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
    authOptions,
    displayRoleName,
    loadAuthOptions,
    checkRootSetupStatus,
    createRootAdmin,
    linkRootAdmin,
    signIn,
    signInWithPasskey,
    signInWithOAuth,
    exchangeOAuthCode,
    requestSmsOtp,
    verifySmsOtp,
    restoreSession,
    signOut,
    hasAccess
  }
}
