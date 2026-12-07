<script setup lang="ts">
import { body } from '../three/bodyContext'
</script>

<template>
  <div class="load-error glass" role="alert">
    <h2 class="display">The body didn’t load</h2>
    <p v-if="body.error.value === 'webgl'">This browser can’t show 3D right now. Try a recent version of Chrome, Safari or Firefox, with hardware acceleration on.</p>
    <p v-else>The 3D body couldn’t load. Check your connection and reload the page.</p>
  </div>
</template>

<style scoped>
.load-error { position: fixed; left: 50%; top: 50%; translate: -50% -50%; width: min(420px, 90vw); padding: 24px 26px; border-radius: var(--radius-card); z-index: 10; }
h2 { font-size: var(--fs-39); line-height: 1.05; margin: 0 0 10px; }
p { margin: 0; color: var(--ink-muted); }
</style>
