import type { AISettings, Category, FlashCard, SessionStats } from '../types/flashcard'
import { DEFAULT_CATEGORIES } from '../data/categories'
import { STARTER_CARDS } from '../data/starterCards'

const KEYS = {
  CATEGORIES: 'lfc_categories_v1',
  CARDS: 'lfc_cards_v1',
  AI_SETTINGS: 'lfc_ai_settings_v1',
  SEEN_IDS: 'lfc_seen_ids_v1',
  PREFS: 'lfc_prefs_v1',
  STATS: 'lfc_stats_v1',
}

export interface UserPreferences {
  soundEnabled: boolean
  hideAnswerByDefault: boolean
  infiniteVariations: boolean
  autoSpeak: boolean
}

export const DEFAULT_PREFS: UserPreferences = {
  soundEnabled: true,
  hideAnswerByDefault: false, // Matches video: Jawaban visible immediately for parents reading aloud
  infiniteVariations: true,   // Keeps questions fresh and varied automatically!
  autoSpeak: false,
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'puter',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  groqApiKey: '',
  groqModel: 'llama-3.3-70b-versatile',
  openrouterApiKey: '',
  openrouterModel: 'meta-llama/llama-3.3-70b-instruct:free',
}

export const DEFAULT_STATS: SessionStats = {
  correct: 0,
  totalAnswered: 0,
  streak: 0,
  bestStreak: 0,
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota / private mode errors
  }
}

export function loadCategories(): Category[] {
  const saved = safeRead<Category[] | null>(KEYS.CATEGORIES, null)
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return DEFAULT_CATEGORIES
  }
  return saved
}

export function saveCategories(categories: Category[]): void {
  safeWrite(KEYS.CATEGORIES, categories)
}

export function loadCards(): FlashCard[] {
  const saved = safeRead<FlashCard[] | null>(KEYS.CARDS, null)
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return STARTER_CARDS
  }
  return saved
}

export function saveCards(cards: FlashCard[]): void {
  safeWrite(KEYS.CARDS, cards)
}

export function loadAISettings(): AISettings {
  const saved = safeRead<Partial<AISettings>>(KEYS.AI_SETTINGS, {})
  return { ...DEFAULT_AI_SETTINGS, ...saved }
}

export function saveAISettings(settings: AISettings): void {
  safeWrite(KEYS.AI_SETTINGS, settings)
}

export function loadSeenIds(): string[] {
  return safeRead<string[]>(KEYS.SEEN_IDS, [])
}

export function saveSeenIds(ids: string[]): void {
  safeWrite(KEYS.SEEN_IDS, ids)
}

export function loadPreferences(): UserPreferences {
  const saved = safeRead<Partial<UserPreferences>>(KEYS.PREFS, {})
  return { ...DEFAULT_PREFS, ...saved }
}

export function savePreferences(prefs: UserPreferences): void {
  safeWrite(KEYS.PREFS, prefs)
}

export function loadStats(): SessionStats {
  const saved = safeRead<Partial<SessionStats>>(KEYS.STATS, {})
  return { ...DEFAULT_STATS, ...saved }
}

export function saveStats(stats: SessionStats): void {
  safeWrite(KEYS.STATS, stats)
}
