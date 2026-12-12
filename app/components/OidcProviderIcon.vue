<template>
  <img
    :src="iconSrc"
    alt=""
    aria-hidden="true"
    :width="size"
    :height="size"
    class="oidc-provider-icon"
    :class="{ 'is-inverted': shouldInvert }"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    providerId: string
    dark?: boolean
    /** Set when rendered on a bright primary button (dark ink background) */
    onPrimary?: boolean
    size?: number
  }>(),
  {
    dark: true,
    onPrimary: false,
    size: 18
  }
)

interface ProviderIconMeta {
  file: string
  mono?: boolean
}

const PROVIDER_PATTERNS: Array<{ match: RegExp; meta: ProviderIconMeta }> = [
  { match: /google/i, meta: { file: 'google' } },
  { match: /apple/i, meta: { file: 'apple', mono: true } },
  { match: /github/i, meta: { file: 'github', mono: true } },
  { match: /microsoft|azure|entra|office365|msft/i, meta: { file: 'microsoft' } },
  { match: /gitlab/i, meta: { file: 'gitlab' } },
  { match: /facebook|meta/i, meta: { file: 'facebook' } },
  { match: /discord/i, meta: { file: 'discord' } },
  { match: /slack/i, meta: { file: 'slack' } },
  { match: /yandex/i, meta: { file: 'yandex' } },
  { match: /\bvk\b|vkontakte/i, meta: { file: 'vk' } },
  { match: /linkedin/i, meta: { file: 'linkedin' } },
  { match: /twitter|\bx\b/i, meta: { file: 'x', mono: true } },
  { match: /auth0/i, meta: { file: 'auth0' } },
  { match: /okta/i, meta: { file: 'okta' } },
  { match: /keycloak/i, meta: { file: 'keycloak' } },
  { match: /authentik/i, meta: { file: 'authentik' } },
  { match: /bitbucket/i, meta: { file: 'bitbucket' } },
  { match: /spotify/i, meta: { file: 'spotify' } },
  { match: /twitch/i, meta: { file: 'twitch' } },
  { match: /telegram/i, meta: { file: 'telegram' } }
]

const resolved = computed<ProviderIconMeta>(() => {
  const id = props.providerId || ''
  for (const entry of PROVIDER_PATTERNS) {
    if (entry.match.test(id)) {
      return entry.meta
    }
  }
  return { file: 'generic', mono: true }
})

const iconSrc = computed(() => `/icons/oidc/${resolved.value.file}.svg`)

// Monochrome assets use #111612 ink: invert to light on dark surfaces, keep dark on light/primary buttons.
const shouldInvert = computed(() => Boolean(resolved.value.mono && props.dark && !props.onPrimary))
</script>

<style scoped>
.oidc-provider-icon {
  display: block;
  flex: none;
  object-fit: contain;
}

.oidc-provider-icon.is-inverted {
  filter: invert(1) brightness(0.96);
}
</style>
