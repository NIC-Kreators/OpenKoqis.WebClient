import { useAuth } from '~/composables/useAuth'

export default defineNuxtRouteMiddleware(async to => {
  const { checkRootSetupStatus, restoreSession, isAuthenticated } = useAuth()

  const configured = await checkRootSetupStatus()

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

  if (to.path === '/') {
    return navigateTo(isAuthenticated.value ? '/dashboard' : '/login', { replace: true })
  }

  if (!isAuthenticated.value) {
    return navigateTo('/login', { replace: true })
  }
})
