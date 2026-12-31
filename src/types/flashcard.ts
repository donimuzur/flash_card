export type DifficultyLevel = 1 | 2 | 3

export type CardSource = 'starter' | 'ai' | 'dynamic' | 'manual'

export type ColorKey =
  | 'green'
  | 'amber'
  | 'blue'
  | 'purple'
  | 'teal'
  | 'rose'
  | 'indigo'
  | 'coral'

export interface ColorTheme {
  key: ColorKey
  label: string
  frame: string       // Outer border & header fill (like video's lime green, golden amber, sky blue)
  frameDark: string   // Pressed / accent shade
  divider: string     // Soft vertical/horizontal divider inside card
  pillBg: string      // Answer pill background
  softBg: string      // Light chip / surface tint
  softText: string    // Text on soft tint
  ring: string        // Focus / active ring
}

export interface Category {
  id: string
  name: string
  codePrefix: string
  color: ColorKey
  icon: string
  description: string
  isCustom?: boolean
}

export interface FlashCard {
  id: string
  categoryId: string
  subtopic: string
  code: string
  level: DifficultyLevel
  statement: string
  question: string
  answer: string
  source: CardSource
  createdAt: number
}

export type AIProviderId =
  | 'puter'
  | 'pollinations'
  | 'gemini'
  | 'groq'
  | 'openrouter'
  | 'offline'

export interface AISettings {
  provider: AIProviderId
  geminiApiKey: string
  geminiModel: string
  groqApiKey: string
  groqModel: string
  openrouterApiKey: string
  openrouterModel: string
}

export interface GenerateAIParams {
  category: Category
  subtopic: string
  level: DifficultyLevel
  count: number
  ageContext: string
  existingCards: FlashCard[]
  settings: AISettings
}

export interface GeneratedCardDraft {
  tempId: string
  subtopic: string
  level: DifficultyLevel
  statement: string
  question: string
  answer: string
  selected: boolean
}

export interface SessionStats {
  correct: number
  totalAnswered: number
  streak: number
  bestStreak: number
}
