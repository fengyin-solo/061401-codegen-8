export interface GameState {
  health: number
  hunger: number
  thirst: number
  wood: number
  stone: number
  turn: number
  isGameOver: boolean
  logs: LogEntry[]
  inventory: Tool[]
  equippedToolId: string | null
}

export type ToolType = 'axe' | 'waterBottle' | 'pickaxe' | 'bow'

export interface Tool {
  id: string
  type: ToolType
  name: string
  description: string
  maxDurability: number
  currentDurability: number
  icon: string
  effects: ToolEffects
}

export interface ToolEffects {
  gatherWoodBonus?: number
  gatherStoneBonus?: number
  huntBonus?: number
  drinkBonus?: number
  healthCostReduction?: number
  hungerCostReduction?: number
  thirstCostReduction?: number
  woodCostReduction?: number
}

export interface CraftingRecipe {
  id: string
  toolType: ToolType
  name: string
  description: string
  icon: string
  woodCost: number
  stoneCost: number
  maxDurability: number
  effects: ToolEffects
}

export interface LogEntry {
  id: number
  text: string
  type: 'action' | 'event' | 'system' | 'good' | 'bad'
  turn: number
}

export interface RandomEvent {
  id: string
  text: string
  type: 'good' | 'bad' | 'neutral'
  effects: {
    health?: number
    hunger?: number
    thirst?: number
    wood?: number
    stone?: number
  }
}

export type ActionType = 'gatherWood' | 'gatherStone' | 'hunt' | 'drink'

export interface ActionEffect {
  health?: number
  hunger?: number
  thirst?: number
  wood?: number
  stone?: number
}
