<script setup lang="ts">
import { computed, watch } from 'vue'
import { usePicking, select } from '../three/usePicking'
import { useCameraFocus } from '../three/useCameraFocus'
import { useOrganHighlight } from '../three/useOrganHighlight'
import { useCursorFeel } from '../three/useCursorFeel'
import { organById } from '../data/organs'
import { useGameStore } from '../stores/game'
import { useAudio } from '../audio/useAudio'
import OrganCard from '../ui/OrganCard.vue'
import LeaderLine from '../ui/LeaderLine.vue'
import HoverLabel from '../ui/HoverLabel.vue'
import LayerToggles from '../ui/LayerToggles.vue'

const emit = defineEmits<{ opened: [id: string]; play: [id: string] }>()
const game = useGameStore()
const audio = useAudio()
const { hovered, selected } = usePicking()
useCameraFocus(selected)
useOrganHighlight(hovered, selected)
useCursorFeel()

const organ = computed(() => (selected.value ? organById(selected.value) : null))
watch(selected, (id) => {
  if (!id) return audio.stopAll()
  game.discover(id); emit('opened', id)
  audio.playVoice(id) // narration starts with the card
})
const replay = (id: string) => { audio.playVoice(id); emit('play', id) }
</script>

<template>
  <div class="explore">
    <LayerToggles />
    <HoverLabel />
    <OrganCard v-if="organ" :key="organ.id" :organ="organ" @close="select(null)" @play="replay(organ.id)" />
    <LeaderLine />
  </div>
</template>
