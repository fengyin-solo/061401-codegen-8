<script setup lang="ts">
import type { Tool } from '@/types/game'

interface Props {
  inventory: Tool[]
  equippedToolId: string | null
  disabled: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  equip: [toolId: string]
  unequip: []
}>()

function getDurabilityColor(current: number, max: number): string {
  const ratio = current / max
  if (ratio <= 0.2) return 'text-red-400'
  if (ratio <= 0.5) return 'text-yellow-400'
  return 'text-green-400'
}

function getDurabilityBarColor(current: number, max: number): string {
  const ratio = current / max
  if (ratio <= 0.2) return 'bg-red-500'
  if (ratio <= 0.5) return 'bg-yellow-500'
  return 'bg-green-500'
}

function getDurabilityPercent(current: number, max: number): string {
  return `${(current / max) * 100}%`
}
</script>

<template>
  <div class="bg-game-card rounded-2xl p-6 border border-game-border shadow-xl">
    <h2 class="text-xl font-bold text-white mb-5 flex items-center gap-2">
      <span>🎒</span>
      <span>背包</span>
    </h2>

    <div v-if="inventory.length === 0" class="text-center py-8">
      <p class="text-gray-500 text-sm">背包空空如也</p>
      <p class="text-gray-600 text-xs mt-1">收集资源制作工具吧</p>
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="tool in inventory"
        :key="tool.id"
        :class="[
          'rounded-xl p-4 border transition-all duration-200',
          tool.id === equippedToolId
            ? 'bg-emerald-900/40 border-emerald-500/60 ring-1 ring-emerald-500/40'
            : 'bg-gray-800/30 border-gray-700/50',
          disabled ? 'opacity-60' : 'cursor-pointer hover:bg-gray-700/40',
        ]"
        @click="!disabled && tool.id !== equippedToolId && emit('equip', tool.id)"
      >
        <div class="flex items-center gap-3 mb-2">
          <span class="text-3xl">{{ tool.icon }}</span>
          <div class="flex-1">
            <div class="flex items-center justify-between">
              <span class="text-white font-semibold">{{ tool.name }}</span>
              <span
                v-if="tool.id === equippedToolId"
                class="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full"
              >
                已装备
              </span>
            </div>
            <p class="text-gray-400 text-xs mt-0.5">{{ tool.description }}</p>
          </div>
        </div>

        <div class="mb-2">
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="text-gray-400">耐久度</span>
            <span :class="getDurabilityColor(tool.currentDurability, tool.maxDurability)">
              {{ tool.currentDurability }} / {{ tool.maxDurability }}
            </span>
          </div>
          <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              :class="[getDurabilityBarColor(tool.currentDurability, tool.maxDurability), 'h-full rounded-full transition-all duration-300']"
              :style="{ width: getDurabilityPercent(tool.currentDurability, tool.maxDurability) }"
            ></div>
          </div>
        </div>

        <div class="flex justify-end">
          <button
            v-if="tool.id === equippedToolId"
            class="text-xs text-gray-400 hover:text-white transition-colors"
            @click.stop="!disabled && emit('unequip')"
          >
            卸下
          </button>
          <span v-else class="text-xs text-gray-500">点击装备</span>
        </div>
      </div>
    </div>
  </div>
</template>
