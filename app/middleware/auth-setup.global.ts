import { useAuth } from '~/composables/useAuth'

export default defineNuxtRouteMiddleware(async to => {
  const { loadAuthOptions, restoreSession, isAuthenticated } = useAuth()

  const options = await loadAuthOptions()
  const configured = options.rootAdmin.isConfigured

  // Allow / (loading splash) to render its reveal animation briefly before redirecting
  if (to.path === '/') {
    await restoreSession()
    return
  }

  // Show Root Admin creation page ONLY when the backend does not have a Root Admin yet.
  if (!configured) {
    if (to.path !== '/setup/root-admin') {
      return navigateTo('/setup/root-admin', { replace: true })
    }
    return
  }

  // Backend already has a Root Admin: block /setup/root-admin.
  if (to.path === '/setup/root-admin') {
    await restoreSession()
    return navigateTo(isAuthenticated.value ? '/dashboard' : '/login', { replace: true })
  }

  await restoreSession()

  if (to.path === '/login') {
    if (isAuthenticated.value) {
      return navigateTo('/dashboard', { replace: true })
    }
    return
  }

  if (!isAuthenticated.value) {
    return navigateTo('/login', { replace: true })
  }
})
