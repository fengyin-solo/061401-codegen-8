import { ref, computed } from 'vue'
import type { GameState, LogEntry, RandomEvent, ActionType, ActionEffect, Tool, CraftingRecipe, ToolType } from '@/types/game'
import { randomEvents } from '@/data/events'
import { craftingRecipes } from '@/data/recipes'

const STORAGE_KEY_HIGH_SCORE = 'survival_game_high_score'
const MAX_STAT = 100

const actionEffects: Record<ActionType, ActionEffect> = {
  gatherWood: {
    health: -5, hunger: 5, thirst: 3, wood: 10, stone: 0 },
  gatherStone: {
    health: -8, hunger: 6, thirst: 4, wood: 0, stone: 8 },
  hunt: {
    health: 15, hunger: -20, thirst: 5, wood: -5, stone: 0 },
  drink: {
    health: 0, hunger: 2, thirst: -25, wood: -3, stone: 0 },
}

const actionNames: Record<ActionType, string> = {
  gatherWood: '采集木头',
  gatherStone: '采集石头',
  hunt: '打猎',
  drink: '喝水',
}

const actionToolMap: Record<ActionType, ToolType | null> = {
  gatherWood: 'axe',
  gatherStone: 'pickaxe',
  hunt: 'bow',
  drink: 'waterBottle',
}

export function useGame() {
  const state = ref<GameState>({
    health: 80,
    hunger: 30,
    thirst: 30,
    wood: 10,
    stone: 5,
    turn: 0,
    isGameOver: false,
    logs: [],
    inventory: [],
    equippedToolId: null,
  })

  const highScore = ref<number>(0)
  let logIdCounter = 0
  let toolIdCounter = 0

  const equippedTool = computed(() => {
    return state.value.inventory.find(t => t.id === state.value.equippedToolId) || null
  })

  const recipes = computed(() => craftingRecipes)

  const canAct = computed(() => !state.value.isGameOver)

  function loadHighScore() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_HIGH_SCORE)
      if (saved) {
        highScore.value = parseInt(saved, 10) || 0
      }
    } catch (e) {
      highScore.value = 0
    }
  }

  function saveHighScore() {
    if (state.value.turn > highScore.value) {
      highScore.value = state.value.turn
      try {
        localStorage.setItem(STORAGE_KEY_HIGH_SCORE, String(highScore.value))
      } catch (e) {
        // ignore
      }
    }
  }

  function addLog(text: string, type: LogEntry['type'] = 'action') {
    state.value.logs.unshift({
      id: ++logIdCounter,
      text,
      type,
      turn: state.value.turn,
    })
    if (state.value.logs.length > 50) {
      state.value.logs.pop()
    }
  }

  function clampStat(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value))
  }

  function getDurabilityMultiplier(durability: number, maxDurability: number): number {
    const ratio = durability / maxDurability
    if (ratio <= 0.2) return 0.5
    if (ratio <= 0.5) return 0.75
    return 1
  }

  function calculateToolEffects(action: ActionType, baseEffects: ActionEffect): { effects: ActionEffect; durabilityUsed: boolean } {
    const toolType = actionToolMap[action]
    if (!toolType || !equippedTool.value || equippedTool.value.type !== toolType) {
      return { effects: baseEffects, durabilityUsed: false }
    }

    const tool = equippedTool.value
    const multiplier = getDurabilityMultiplier(tool.currentDurability, tool.maxDurability)
    const toolEffects = tool.effects

    const modifiedEffects: ActionEffect = { ...baseEffects }

    if (toolEffects.gatherWoodBonus && modifiedEffects.wood !== undefined) {
      modifiedEffects.wood += Math.floor(toolEffects.gatherWoodBonus * multiplier)
    }
    if (toolEffects.gatherStoneBonus && modifiedEffects.stone !== undefined) {
      modifiedEffects.stone += Math.floor(toolEffects.gatherStoneBonus * multiplier)
    }
    if (toolEffects.huntBonus && modifiedEffects.health !== undefined) {
      modifiedEffects.health += Math.floor(toolEffects.huntBonus * multiplier)
    }
    if (toolEffects.drinkBonus && modifiedEffects.thirst !== undefined) {
      modifiedEffects.thirst -= Math.floor(toolEffects.drinkBonus * multiplier)
    }

    if (toolEffects.healthCostReduction && modifiedEffects.health !== undefined) {
      modifiedEffects.health = Math.min(0, modifiedEffects.health + Math.floor(toolEffects.healthCostReduction * multiplier))
    }
    if (toolEffects.hungerCostReduction && modifiedEffects.hunger !== undefined) {
      modifiedEffects.hunger = Math.max(0, modifiedEffects.hunger - Math.floor(toolEffects.hungerCostReduction * multiplier))
    }
    if (toolEffects.thirstCostReduction && modifiedEffects.thirst !== undefined) {
      modifiedEffects.thirst = Math.max(0, modifiedEffects.thirst - Math.floor(toolEffects.thirstCostReduction * multiplier))
    }
    if (toolEffects.woodCostReduction && modifiedEffects.wood !== undefined) {
      modifiedEffects.wood = Math.max(0, modifiedEffects.wood + Math.floor(toolEffects.woodCostReduction * multiplier))
    }

    return { effects: modifiedEffects, durabilityUsed: true }
  }

  function consumeDurability(): boolean {
    const currentEquippedId = state.value.equippedToolId
    if (!currentEquippedId) return false

    const tool = state.value.inventory.find(t => t.id === currentEquippedId)
    if (!tool) return false

    tool.currentDurability -= 1

    const ratio = tool.currentDurability / tool.maxDurability
    if (tool.currentDurability <= 0) {
      addLog(`${tool.icon} ${tool.name} 已经完全损坏，无法使用！`, 'bad')
      state.value.inventory = state.value.inventory.filter(t => t.id !== tool.id)
      state.value.equippedToolId = null
      return true
    } else if (ratio <= 0.2) {
      addLog(`${tool.icon} ${tool.name} 即将损坏（耐久：${tool.currentDurability}/${tool.maxDurability}）`, 'bad')
    } else if (ratio <= 0.5) {
      addLog(`${tool.icon} ${tool.name} 耐久度较低（耐久：${tool.currentDurability}/${tool.maxDurability}）`, 'event')
    }

    return true
  }

  function canCraft(recipe: CraftingRecipe): boolean {
    return state.value.wood >= recipe.woodCost && state.value.stone >= recipe.stoneCost
  }

  function craftTool(recipeId: string): boolean {
    const recipe = craftingRecipes.find(r => r.id === recipeId)
    if (!recipe || !canCraft(recipe)) return false

    state.value.wood -= recipe.woodCost
    state.value.stone -= recipe.stoneCost

    const newTool: Tool = {
      id: `tool_${++toolIdCounter}`,
      type: recipe.toolType,
      name: recipe.name,
      description: recipe.description,
      maxDurability: recipe.maxDurability,
      currentDurability: recipe.maxDurability,
      icon: recipe.icon,
      effects: recipe.effects,
    }

    state.value.inventory.push(newTool)
    addLog(`制作成功：${recipe.icon} ${recipe.name}（耐久：${recipe.maxDurability}/${recipe.maxDurability}）`, 'good')

    if (state.value.inventory.length === 1) {
      equipTool(newTool.id)
    }

    return true
  }

  function equipTool(toolId: string): boolean {
    const tool = state.value.inventory.find(t => t.id === toolId)
    if (!tool) return false

    state.value.equippedToolId = toolId
    addLog(`已装备：${tool.icon} ${tool.name}`, 'system')
    return true
  }

  function unequipTool(): void {
    if (state.value.equippedToolId) {
      const tool = state.value.inventory.find(t => t.id === state.value.equippedToolId)
      if (tool) {
        addLog(`已卸下：${tool.icon} ${tool.name}`, 'system')
      }
      state.value.equippedToolId = null
    }
  }

  function applyEffects(effects: ActionEffect) {
    if (effects.health !== undefined) {
      state.value.health = clampStat(state.value.health + effects.health, 0, MAX_STAT)
    }
    if (effects.hunger !== undefined) {
      state.value.hunger = clampStat(state.value.hunger + effects.hunger, 0, MAX_STAT)
    }
    if (effects.thirst !== undefined) {
      state.value.thirst = clampStat(state.value.thirst + effects.thirst, 0, MAX_STAT)
    }
    if (effects.wood !== undefined) {
      state.value.wood = Math.max(0, state.value.wood + effects.wood)
    }
    if (effects.stone !== undefined) {
      state.value.stone = Math.max(0, state.value.stone + effects.stone)
    }
  }

  function getRandomEvent(): RandomEvent {
    const index = Math.floor(Math.random() * randomEvents.length)
    return randomEvents[index]
  }

  function checkGameOver() {
    if (state.value.health <= 0 || state.value.hunger >= MAX_STAT || state.value.thirst >= MAX_STAT) {
      state.value.isGameOver = true
      saveHighScore()
      addLog('你没能在荒野中生存下来...', 'system')
    }
  }

  function canPerformAction(action: ActionType): boolean {
    if (state.value.isGameOver) return false
    const { effects } = calculateToolEffects(action, actionEffects[action])
    if (effects.wood !== undefined && state.value.wood + effects.wood < 0) {
      return false
    }
    if (effects.stone !== undefined && state.value.stone + effects.stone < 0) {
      return false
    }
    return true
  }

  function performAction(action: ActionType) {
    if (!canPerformAction(action)) return

    const baseEffects = actionEffects[action]
    const { effects, durabilityUsed } = calculateToolEffects(action, baseEffects)

    applyEffects(effects)
    state.value.turn++

    addLog(`第 ${state.value.turn} 回合：${actionNames[action]}`, 'action')

    if (durabilityUsed) {
      consumeDurability()
    }

    const event = getRandomEvent()
    applyEffects(event.effects)

    const eventLogType = event.type === 'good' ? 'good' : event.type === 'bad' ? 'bad' : 'event'
    addLog(event.text, eventLogType)

    checkGameOver()
  }

  function gatherWood() {
    performAction('gatherWood')
  }

  function gatherStone() {
    performAction('gatherStone')
  }

  function hunt() {
    performAction('hunt')
  }

  function drink() {
    performAction('drink')
  }

  function restart() {
    state.value = {
      health: 80,
      hunger: 30,
      thirst: 30,
      wood: 10,
      stone: 5,
      turn: 0,
      isGameOver: false,
      logs: [],
      inventory: [],
      equippedToolId: null,
    }
    logIdCounter = 0
    toolIdCounter = 0
    addLog('你醒来发现自己身处荒野中，需要想办法生存下去...', 'system')
  }

  loadHighScore()
  addLog('你醒来发现自己身处荒野中，需要想办法生存下去...', 'system')

  return {
    state,
    highScore,
    canAct,
    equippedTool,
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
  }
}
