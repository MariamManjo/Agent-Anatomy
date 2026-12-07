<script setup lang="ts">
import { computed } from 'vue'
import { hovered, selected, pointer } from '../three/usePicking'
import { organById } from '../data/organs'
const title = computed(() => (hovered.value && hovered.value !== selected.value ? organById(hovered.value).title : ''))
</script>

<template>
  <div class="hover display" :style="{ left: pointer.x + 'px', top: pointer.y + 'px', opacity: title ? 1 : 0 }" aria-hidden="true">{{ title }}</div>
</template>

<style scoped>
.hover { position: fixed; pointer-events: none; font-size: var(--fs-20); color: var(--signal); transform: translate(16px, -32px); transition: opacity .15s; z-index: 6; white-space: nowrap; }
</style>
