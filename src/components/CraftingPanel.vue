<script setup lang="ts">
import { computed } from 'vue'
import type { CraftingRecipe } from '@/types/game'

interface CraftingItem {
  recipe: CraftingRecipe
  canCraft: boolean
}

interface Props {
  recipes: CraftingRecipe[]
  wood: number
  stone: number
  disabled: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  craft: [recipeId: string]
}>()

function getCanCraft(recipe: CraftingRecipe): boolean {
  return props.wood >= recipe.woodCost && props.stone >= recipe.stoneCost
}

const craftingItems = computed<CraftingItem[]>(() => {
  return props.recipes.map(recipe => ({
    recipe,
    canCraft: getCanCraft(recipe),
  }))
})

function getEffectText(effects: CraftingRecipe['effects']): string {
  const parts: string[] = []
  if (effects.gatherWoodBonus) parts.push(`木材+${effects.gatherWoodBonus}`)
  if (effects.gatherStoneBonus) parts.push(`石头+${effects.gatherStoneBonus}`)
  if (effects.huntBonus) parts.push(`生命+${effects.huntBonus}`)
  if (effects.drinkBonus) parts.push(`口渴-${effects.drinkBonus}`)
  if (effects.healthCostReduction) parts.push(`体力-${effects.healthCostReduction}`)
  if (effects.hungerCostReduction) parts.push(`饥饿-${effects.hungerCostReduction}`)
  if (effects.thirstCostReduction) parts.push(`口渴-${effects.thirstCostReduction}`)
  if (effects.woodCostReduction) parts.push(`木材-${effects.woodCostReduction}`)
  return parts.join('，')
}
</script>

<template>
  <div class="bg-game-card rounded-2xl p-6 border border-game-border shadow-xl">
    <h2 class="text-xl font-bold text-white mb-5 flex items-center gap-2">
      <span>🛠️</span>
      <span>工具制作</span>
    </h2>
    <div class="space-y-3">
      <div
        v-for="item in craftingItems"
        :key="item.recipe.id"
        :class="[
          'rounded-xl p-4 border transition-all duration-200',
          disabled || !item.canCraft
            ? 'bg-gray-800/30 border-gray-700/50 opacity-60'
            : 'bg-emerald-900/30 border-emerald-700/50 hover:bg-emerald-800/40 cursor-pointer',
        ]"
        @click="!disabled && item.canCraft && emit('craft', item.recipe.id)"
      >
        <div class="flex items-center gap-3 mb-2">
          <span class="text-3xl">{{ item.recipe.icon }}</span>
          <div class="flex-1">
            <div class="flex items-center justify-between">
              <span class="text-white font-semibold">{{ item.recipe.name }}</span>
              <span class="text-xs text-gray-400">耐久 {{ item.recipe.maxDurability }}</span>
            </div>
            <p class="text-gray-400 text-xs mt-0.5">{{ item.recipe.description }}</p>
          </div>
        </div>
        <div class="flex items-center justify-between text-xs">
          <div class="flex items-center gap-3">
            <span :class="item.recipe.woodCost <= wood ? 'text-amber-500' : 'text-red-400'">
              🪵 {{ item.recipe.woodCost }}
            </span>
            <span :class="item.recipe.stoneCost <= stone ? 'text-gray-400' : 'text-red-400'">
              🪨 {{ item.recipe.stoneCost }}
            </span>
          </div>
          <span class="text-emerald-400">{{ getEffectText(item.recipe.effects) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
