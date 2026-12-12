<template>
  <InviteSetupView :initial-flow-id="flowId" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

definePageMeta({ layout: false })

const route = useRoute()
const flowId = computed(() => (typeof route.params.flowId === 'string' ? route.params.flowId : ''))
</script>
