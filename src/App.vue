<script setup lang="ts">
import { computed } from 'vue'
import StatusPanel from '@/components/StatusPanel.vue'
import ActionButtons from '@/components/ActionButtons.vue'
import EventLog from '@/components/EventLog.vue'
import GameOverModal from '@/components/GameOverModal.vue'
import CraftingPanel from '@/components/CraftingPanel.vue'
import InventoryPanel from '@/components/InventoryPanel.vue'
import { useGame } from '@/composables/useGame'

const {
  state,
  highScore,
  recipes,
  canPerformAction,
  canCraft,
  gatherWood,
  gatherStone,
  hunt,
  drink,
  craftTool,
  equipTool,
  unequipTool,
  restart,
} = useGame()

const isNewRecord = computed(() => state.value.turn >= highScore.value && state.value.turn > 0)

function handleCraft(recipeId: string) {
  craftTool(recipeId)
}

function handleEquip(toolId: string) {
  equipTool(toolId)
}

function handleUnequip() {
  unequipTool()
}
</script>

<template>
  <div class="min-h-screen bg-game-bg text-white">
    <div class="absolute inset-0 overflow-hidden pointer-events-none">
      <div class="absolute top-0 left-1/4 w-96 h-96 bg-green-900/10 rounded-full blur-3xl"></div>
      <div class="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-900/10 rounded-full blur-3xl"></div>
    </div>

    <div class="relative z-10 max-w-6xl mx-auto px-4 py-8">
      <header class="text-center mb-8">
        <h1 class="text-4xl font-bold mb-2 bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
          🏕️ 荒野生存
        </h1>
        <p class="text-gray-400">在恶劣的荒野中尽可能生存更久</p>
      </header>

      <div class="flex justify-center gap-8 mb-8">
        <div class="bg-game-card/80 backdrop-blur px-6 py-3 rounded-xl border border-game-border">
          <span class="text-gray-400 text-sm">当前回合</span>
          <p class="text-2xl font-bold text-white tabular-nums">{{ state.turn }}</p>
        </div>
        <div class="bg-game-card/80 backdrop-blur px-6 py-3 rounded-xl border border-game-border">
          <span class="text-gray-400 text-sm">最高纪录</span>
          <p class="text-2xl font-bold text-yellow-400 tabular-nums">🏆 {{ highScore }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
        <div class="space-y-6">
          <StatusPanel
            :health="state.health"
            :hunger="state.hunger"
            :thirst="state.thirst"
            :wood="state.wood"
            :stone="state.stone"
          />
          <InventoryPanel
            :inventory="state.inventory"
            :equipped-tool-id="state.equippedToolId"
            :disabled="state.isGameOver"
            @equip="handleEquip"
            @unequip="handleUnequip"
          />
        </div>

        <div class="space-y-6">
          <ActionButtons
            :can-gather-wood="canPerformAction('gatherWood')"
            :can-gather-stone="canPerformAction('gatherStone')"
            :can-hunt="canPerformAction('hunt')"
            :can-drink="canPerformAction('drink')"
            :disabled="state.isGameOver"
            @gather-wood="gatherWood"
            @gather-stone="gatherStone"
            @hunt="hunt"
            @drink="drink"
          />
          <CraftingPanel
            :recipes="recipes"
            :wood="state.wood"
            :stone="state.stone"
            :disabled="state.isGameOver"
            @craft="handleCraft"
          />
        </div>

        <div class="xl:col-span-2">
          <EventLog :logs="state.logs" />
        </div>
      </div>

      <footer class="mt-8 text-center text-gray-500 text-sm">
        <p>💡 提示：生命值归零或饥饿/口渴值满格则游戏结束</p>
      </footer>
    </div>

    <GameOverModal
      :show="state.isGameOver"
      :final-turn="state.turn"
      :high-score="highScore"
      :is-new-record="isNewRecord"
      @restart="restart"
    />
  </div>
</template>
