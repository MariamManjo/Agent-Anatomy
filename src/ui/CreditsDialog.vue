<script setup lang="ts">
import { ref } from 'vue'
const dlg = ref<HTMLDialogElement | null>(null)
</script>

<template>
  <button class="pill credits-btn" @click="dlg?.showModal()">Credits</button>
  <dialog ref="dlg" class="credits glass" @click.self="dlg?.close()">
    <h2 class="display">Credits</h2>
    <p>Anatomy models: BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International.</p>
    <p>Narration and sound effects generated with ElevenLabs.</p>
    <button class="pill pill--primary" @click="dlg?.close()">Close</button>
  </dialog>
</template>

<style scoped>
.credits-btn { position: fixed; left: 28px; bottom: 24px; z-index: 5; }
@media (max-width: 720px) { .credits-btn { left: 12px; } }
.credits { border-radius: var(--radius-card); padding: 22px 24px; max-width: 440px; color: var(--ink); }
.credits::backdrop { background: rgba(17, 19, 26, .25); }
h2 { font-size: var(--fs-39); margin: 0 0 10px; line-height: 1; }
p { margin: 0 0 12px; }
</style>
