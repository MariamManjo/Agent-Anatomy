<script setup lang="ts">
import { TresCanvas } from '@tresjs/core'
import { OrbitControls } from '@tresjs/cientos'
import { EffectComposer, UnrealBloom, Output } from '@tresjs/post-processing'
import { ACESFilmicToneMapping } from 'three'
import BodyModel from './BodyModel.vue'
import LoadError from '../ui/LoadError.vue'
import { body } from './bodyContext'
import { ref, watch } from 'vue'

const controlsRef = ref<{ instance: any } | null>(null)
watch(() => controlsRef.value?.instance, (c) => { if (c) body.controls.value = c }, { immediate: true })

defineEmits<{ ready: [] }>()

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}
const webgl = hasWebGL()
if (!webgl) body.error.value = 'webgl'
</script>

<template>
  <LoadError v-if="body.error.value" />
  <TresCanvas v-if="webgl" class="scene" alpha :clear-alpha="0" antialias :dpr="[1, 2]"
    :tone-mapping="ACESFilmicToneMapping" :tone-mapping-exposure="1" window-size>
    <TresPerspectiveCamera :fov="30" :near="0.01" :far="50" :position="[0, 1.25, 2.6]" />
    <OrbitControls ref="controlsRef" make-default enable-damping :target="[0, 1.2, 0]" :min-distance="0.35" :max-distance="4.5" :enable-pan="false" />
    <TresDirectionalLight color="#fff1e6" :intensity="2.2" :position="[1.5, 2.5, 2.5]" />
    <TresDirectionalLight color="#ffffff" :intensity="1.6" :position="[-2, 1, -2.5]" />
    <TresDirectionalLight color="#ff8a7a" :intensity="0.5" :position="[-2, 0.5, 2]" />
    <Suspense>
      <BodyModel @ready="$emit('ready')" />
    </Suspense>
    <EffectComposer>
      <UnrealBloom :strength="0.08" :radius="0.35" :threshold="0.97" />
      <Output />
    </EffectComposer>
  </TresCanvas>
</template>
