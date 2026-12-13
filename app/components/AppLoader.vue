<template>
  <div class="ok-loader" role="status" :aria-label="label || 'Loading'">
    <OpenKoqisLogo :loading="true" :icon-only="true" :size="logoSize" :dark="dark" />
    <span v-if="label" class="ok-loader-label">{{ label }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg'
    dark?: boolean
    label?: string
  }>(),
  {
    size: 'md',
    dark: true,
    label: ''
  }
)

const logoSize = computed(() => {
  if (props.size === 'sm') return 28
  if (props.size === 'lg') return 48
  return 38
})
</script>

<style scoped>
.ok-loader {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.ok-loader-label {
  font-size: 13px;
  color: #8F9990;
  font-family: var(--font-sans);
}
</style>
