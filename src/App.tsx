import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Shuffle,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  FolderKanban,
  Flame,
  Star,
  Infinity as InfinityIcon,
  RotateCcw,
} from 'lucide-react'
import type {
  AISettings,
  Category,
  DifficultyLevel,
  FlashCard,
  GeneratedCardDraft,
  SessionStats,
} from './types/flashcard'
import { DEFAULT_CATEGORIES, getColorTheme } from './data/categories'
import { STARTER_CARDS } from './data/starterCards'
import {
  buildNonRepeatingDeck,
  createDynamicVariationCard,
  generateNextCardCode,
} from './utils/randomEngine'
import {
  DEFAULT_STATS,
  loadAISettings,
  loadCards,
  loadCategories,
  loadPreferences,
  loadSeenIds,
  loadStats,
  saveAISettings,
  saveCards,
  saveCategories,
  savePreferences,
  saveSeenIds,
  saveStats,
  type UserPreferences,
} from './utils/storage'
import {
  isSpeechSupported,
  playCelebration,
  playCorrectChime,
  playSwipeTick,
  speakFlashCard,
  stopSpeaking,
} from './utils/sound'
import { SwipeDeck } from './components/SwipeDeck'
import { AIGeneratorModal } from './components/AIGeneratorModal'
import { ManageCardsModal } from './components/ManageCardsModal'

export default function App() {
  // Persistent data
  const [categories, setCategories] = useState<Category[]>(() => loadCategories())
  const [cards, setCards] = useState<FlashCard[]>(() => loadCards())
  const [aiSettings, setAiSettings] = useState<AISettings>(() => loadAISettings())
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences())
  const [stats, setStats] = useState<SessionStats>(() => loadStats())
  const seenIdsRef = useRef<Set<string>>(new Set(loadSeenIds()))

  // Filters
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all')
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel | 'all'>('all')

  // Deck state: timeline of visited cards + upcoming shuffled queue
  const [timeline, setTimeline] = useState<FlashCard[]>([])
  const [cursor, setCursor] = useState<number>(0)
  const [queue, setQueue] = useState<FlashCard[]>([])

  // UI state
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showSettingsMenu, setShowSettingsMenu] = useState(false)
  const [showAIModal, setShowAIModal] = useState(false)
  const [showManageModal, setShowManageModal] = useState(false)
  const [celebrationBurst, setCelebrationBurst] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const toastTimerRef = useRef<number | null>(null)

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800)
  }, [])

  // Persist changes to localStorage
  useEffect(() => saveCategories(categories), [categories])
  useEffect(() => saveCards(cards), [cards])
  useEffect(() => saveAISettings(aiSettings), [aiSettings])
  useEffect(() => savePreferences(prefs), [prefs])
  useEffect(() => saveStats(stats), [stats])

  // Active filtered card pool
  const filteredPool = useMemo(() => {
    return cards.filter((c) => {
      const catMatch = selectedCategoryId === 'all' || c.categoryId === selectedCategoryId
      const lvlMatch = selectedLevel === 'all' || c.level === selectedLevel
      return catMatch && lvlMatch
    })
  }, [cards, selectedCategoryId, selectedLevel])

  const getCategoryById = useCallback(
    (categoryId: string): Category => {
      return categories.find((c) => c.id === categoryId) || categories[0] || DEFAULT_CATEGORIES[0]
    },
    [categories]
  )

  const markSeen = useCallback((cardId: string) => {
    if (cardId.startsWith('dyn-')) return
    seenIdsRef.current.add(cardId)
    saveSeenIds(Array.from(seenIdsRef.current))
  }, [])

  // Build fresh non-repeating deck whenever filter changes or pool is initialized
  const initializeDeck = useCallback(
    (pool: FlashCard[], preferFrontCards?: FlashCard[], announce = false) => {
      stopSpeaking()
      setIsSpeaking(false)
      setIsAnswerRevealed(false)

      if (pool.length === 0 && (!preferFrontCards || preferFrontCards.length === 0)) {
        // If empty filter, try creating a dynamic variation card if allowed
        if (prefs.infiniteVariations) {
          const dyn = createDynamicVariationCard(
            categories,
            selectedCategoryId,
            selectedLevel,
            cards
          )
          if (dyn) {
            setTimeline([dyn])
            setCursor(0)
            setQueue([])
            return
          }
        }
        setTimeline([])
        setCursor(0)
        setQueue([])
        return
      }

      const lastId = timeline[cursor]?.id
      const { deck, didResetCycle } = buildNonRepeatingDeck(pool, seenIdsRef.current, lastId)

      if (didResetCycle) {
        // Clear seen IDs for this pool only so next cycle starts fresh!
        const poolIds = new Set(pool.map((c) => c.id))
        seenIdsRef.current = new Set(
          Array.from(seenIdsRef.current).filter((id) => !poolIds.has(id))
        )
        saveSeenIds(Array.from(seenIdsRef.current))
      }

      let finalDeck = deck
      if (preferFrontCards && preferFrontCards.length > 0) {
        const frontIds = new Set(preferFrontCards.map((c) => c.id))
        finalDeck = [...preferFrontCards, ...deck.filter((c) => !frontIds.has(c.id))]
      }

      const [first, ...rest] = finalDeck
      if (first) {
        markSeen(first.id)
        setTimeline([first])
        setCursor(0)
        setQueue(rest)
      }

      if (announce) {
        showToast('Urutan kartu telah diacak ulang!')
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [categories, selectedCategoryId, selectedLevel, prefs.infiniteVariations, markSeen, showToast]
  )

  // Re-initialize deck when category or level filter changes
  useEffect(() => {
    initializeDeck(filteredPool)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategoryId, selectedLevel])

  // Ensure initial card exists if cards change (e.g., reset/import/delete current card)
  useEffect(() => {
    if (timeline.length === 0 && filteredPool.length > 0) {
      initializeDeck(filteredPool)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPool.length])

  // Compute current, prev, and next preview cards for seamless swipe peeking
  const currentCard = timeline[cursor] || null
  const prevCard = cursor > 0 ? timeline[cursor - 1] : null

  const ensureNextPreviewCard = useMemo((): FlashCard | null => {
    if (cursor < timeline.length - 1) {
      return timeline[cursor + 1]
    }
    if (queue.length > 0) {
      return queue[0]
    }
    if (filteredPool.length > 1) {
      const other = filteredPool.find((c) => c.id !== currentCard?.id)
      return other || filteredPool[0]
    }
    return null
  }, [cursor, timeline, queue, filteredPool, currentCard?.id])

  // Auto-speak when card changes if enabled
  useEffect(() => {
    stopSpeaking()
    setIsSpeaking(false)
    setIsAnswerRevealed(false)
    if (prefs.autoSpeak && currentCard && !showAIModal && !showManageModal) {
      const timer = window.setTimeout(() => {
        speakFlashCard(currentCard.statement, currentCard.question, setIsSpeaking)
      }, 280)
      return () => window.clearTimeout(timer)
    }
  }, [currentCard?.id, prefs.autoSpeak, showAIModal, showManageModal])

  // Navigate to next random card (never repeating within a cycle + optional infinite variations!)
  const goNext = useCallback(
    (playTick = true) => {
      stopSpeaking()
      setIsSpeaking(false)
      setIsAnswerRevealed(false)
      if (playTick) playSwipeTick(prefs.soundEnabled)

      // If user went back in history, walk forward first
      if (cursor < timeline.length - 1) {
        setCursor((c) => c + 1)
        return
      }

      // Periodically sprinkle a brand-new dynamic variation when Infinite Mode is active (~25% chance after 2 cards)
      const shouldInjectDynamic =
        prefs.infiniteVariations &&
        timeline.length >= 2 &&
        Math.random() < 0.25 &&
        !currentCard?.id.startsWith('dyn-')

      if (shouldInjectDynamic) {
        const dynCard = createDynamicVariationCard(
          categories,
          selectedCategoryId,
          selectedLevel,
          [...cards, ...timeline.slice(-10)]
        )
        if (dynCard) {
          setTimeline((prev) => [...prev.slice(-40), dynCard])
          setCursor((prev) => Math.min(prev + 1, 40))
          return
        }
      }

      // Take next card from non-repeating shuffled queue
      if (queue.length > 0) {
        const [next, ...rest] = queue
        markSeen(next.id)
        setTimeline((prev) => {
          const trimmed = prev.length > 40 ? prev.slice(-40) : prev
          return [...trimmed, next]
        })
        setCursor((prev) => (timeline.length > 40 ? 40 : prev + 1))
        setQueue(rest)
        return
      }

      // Queue exhausted! Start a brand-new shuffled cycle (and inject a fresh dynamic card if enabled)
      const poolIds = new Set(filteredPool.map((c) => c.id))
      seenIdsRef.current = new Set(
        Array.from(seenIdsRef.current).filter((id) => !poolIds.has(id))
      )
      saveSeenIds(Array.from(seenIdsRef.current))

      const { deck } = buildNonRepeatingDeck(filteredPool, seenIdsRef.current, currentCard?.id)

      if (prefs.infiniteVariations) {
        const dynCard = createDynamicVariationCard(
          categories,
          selectedCategoryId,
          selectedLevel,
          [...cards, ...timeline.slice(-10)]
        )
        if (dynCard) {
          setTimeline((prev) => [...prev.slice(-40), dynCard])
          setCursor((prev) => Math.min(prev + 1, 40))
          setQueue(deck)
          showToast('Semua kartu selesai! Memulai putaran acak baru + variasi segar 🎉')
          return
        }
      }

      if (deck.length > 0) {
        const [next, ...rest] = deck
        markSeen(next.id)
        setTimeline((prev) => [...prev.slice(-40), next])
        setCursor((prev) => Math.min(prev + 1, 40))
        setQueue(rest)
        showToast('Semua kartu selesai! Putaran baru diacak ulang 🔄')
      }
    },
    [
      cursor,
      timeline,
      queue,
      prefs.soundEnabled,
      prefs.infiniteVariations,
      currentCard?.id,
      categories,
      selectedCategoryId,
      selectedLevel,
      cards,
      filteredPool,
      markSeen,
      showToast,
    ]
  )

  const goPrev = useCallback(() => {
    if (cursor <= 0) return
    stopSpeaking()
    setIsSpeaking(false)
    setIsAnswerRevealed(false)
    playSwipeTick(prefs.soundEnabled)
    setCursor((c) => Math.max(0, c - 1))
  }, [cursor, prefs.soundEnabled])

  // Mark correct ("Betul!" chime just like the video + streak celebration + next card)
  const handleMarkCorrect = useCallback(() => {
    if (!currentCard) return
    const nextStreak = stats.streak + 1
    const isMilestone = nextStreak > 0 && nextStreak % 5 === 0

    if (isMilestone) {
      playCelebration(prefs.soundEnabled)
      setCelebrationBurst(`Hebat! ${nextStreak}x Betul Beruntun! 🎉`)
    } else {
      playCorrectChime(prefs.soundEnabled)
      setCelebrationBurst('Betul! ⭐')
    }

    setStats((prev) => ({
      correct: prev.correct + 1,
      totalAnswered: prev.totalAnswered + 1,
      streak: nextStreak,
      bestStreak: Math.max(prev.bestStreak, nextStreak),
    }))

    window.setTimeout(() => setCelebrationBurst(null), 950)
    window.setTimeout(() => goNext(false), 380)
  }, [currentCard, stats.streak, prefs.soundEnabled, goNext])

  const handleToggleSpeak = useCallback(() => {
    if (!currentCard) return
    if (!isSpeechSupported()) {
      showToast('Browser ini belum mendukung fitur baca suara otomatis.')
      return
    }
    if (isSpeaking) {
      stopSpeaking()
      setIsSpeaking(false)
    } else {
      speakFlashCard(currentCard.statement, currentCard.question, setIsSpeaking)
    }
  }, [currentCard, isSpeaking, showToast])

  const handleReshuffle = useCallback(() => {
    // Clear seen ids for active pool so reshuffle feels completely fresh
    const poolIds = new Set(filteredPool.map((c) => c.id))
    seenIdsRef.current = new Set(
      Array.from(seenIdsRef.current).filter((id) => !poolIds.has(id))
    )
    saveSeenIds(Array.from(seenIdsRef.current))
    playSwipeTick(prefs.soundEnabled)
    initializeDeck(filteredPool, undefined, true)
  }, [filteredPool, initializeDeck, prefs.soundEnabled])

  const toggleFullscreen = useCallback(async () => {
    const next = !isFullscreen
    setIsFullscreen(next)
    try {
      if (next && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen()
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen()
      }
    } catch {
      // Fallback to CSS-only fullscreen mode smoothly
    }
  }, [isFullscreen])

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false)
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  // Keyboard shortcuts for Laptop users
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showAIModal || showManageModal) return
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goNext(true)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        handleToggleSpeak()
      } else if (e.key === 'Enter' || e.key.toLowerCase() === 'b') {
        e.preventDefault()
        handleMarkCorrect()
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault()
        setPrefs((p) => ({ ...p, hideAnswerByDefault: !p.hideAnswerByDefault }))
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault()
        toggleFullscreen()
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault()
        handleReshuffle()
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    showAIModal,
    showManageModal,
    goNext,
    goPrev,
    handleToggleSpeak,
    handleMarkCorrect,
    toggleFullscreen,
    handleReshuffle,
    isFullscreen,
  ])

  // CRUD handlers
  const handleSaveGeneratedCards = (
    categoryId: string,
    drafts: GeneratedCardDraft[],
    providerSource: 'ai' | 'dynamic'
  ) => {
    const cat = getCategoryById(categoryId)
    const workingCards = [...cards]
    const created: FlashCard[] = []

    for (const d of drafts) {
      const code = generateNextCardCode(cat, workingCards)
      const newCard: FlashCard = {
        id: `${providerSource}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        categoryId: cat.id,
        subtopic: d.subtopic,
        code,
        level: d.level,
        statement: d.statement,
        question: d.question,
        answer: d.answer,
        source: providerSource,
        createdAt: Date.now(),
      }
      workingCards.push(newCard)
      created.push(newCard)
    }

    setCards(workingCards)
    setSelectedCategoryId(cat.id)
    setSelectedLevel('all')

    const nextPool = workingCards.filter((c) => c.categoryId === cat.id)
    initializeDeck(nextPool, created)
    playCelebration(prefs.soundEnabled)
    showToast(`✨ ${created.length} kartu baru berhasil ditambahkan ke ${cat.name}!`)
  }

  const handleAddManualCard = (cardData: Omit<FlashCard, 'id' | 'createdAt'>) => {
    const created: FlashCard = {
      ...cardData,
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    }
    const nextCards = [created, ...cards]
    setCards(nextCards)
    if (selectedCategoryId === 'all' || selectedCategoryId === created.categoryId) {
      const nextPool = nextCards.filter(
        (c) =>
          (selectedCategoryId === 'all' || c.categoryId === selectedCategoryId) &&
          (selectedLevel === 'all' || c.level === selectedLevel)
      )
      initializeDeck(nextPool, [created])
    }
  }

  const handleUpdateCard = (updated: FlashCard) => {
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
    setTimeline((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
    setQueue((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
  }

  const handleDeleteCard = (cardId: string) => {
    const nextCards = cards.filter((c) => c.id !== cardId)
    setCards(nextCards)
    if (currentCard?.id === cardId) {
      const nextPool = nextCards.filter(
        (c) =>
          (selectedCategoryId === 'all' || c.categoryId === selectedCategoryId) &&
          (selectedLevel === 'all' || c.level === selectedLevel)
      )
      initializeDeck(nextPool)
    } else {
      setQueue((prev) => prev.filter((c) => c.id !== cardId))
    }
  }

  const handleAddCategory = (catData: Omit<Category, 'id'>) => {
    const slug =
      catData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'kategori'
    const newCat: Category = {
      ...catData,
      id: `${slug}-${Date.now().toString(36)}`,
    }
    setCategories((prev) => [...prev, newCat])
  }

  const handleDeleteCategory = (catId: string) => {
    const nextCats = categories.filter((c) => c.id !== catId)
    const nextCards = cards.filter((c) => c.categoryId !== catId)
    setCategories(nextCats)
    setCards(nextCards)
    if (selectedCategoryId === catId) {
      setSelectedCategoryId('all')
    }
  }

  const handleImportData = (importedCats: Category[], importedCards: FlashCard[]) => {
    setCategories(importedCats)
    setCards(importedCards)
    setSelectedCategoryId('all')
    setSelectedLevel('all')
    initializeDeck(importedCards)
  }

  const handleResetAll = () => {
    setCategories(DEFAULT_CATEGORIES)
    setCards(STARTER_CARDS)
    seenIdsRef.current = new Set()
    saveSeenIds([])
    setStats(DEFAULT_STATS)
    setSelectedCategoryId('all')
    setSelectedLevel('all')
    initializeDeck(STARTER_CARDS)
  }

  const activeCategory = currentCard
    ? getCategoryById(currentCard.categoryId)
    : categories[0] || DEFAULT_CATEGORIES[0]
  const activeTheme = getColorTheme(activeCategory.color)

  const seenInPoolCount = useMemo(() => {
    return filteredPool.filter((c) => seenIdsRef.current.has(c.id)).length
  }, [filteredPool, cursor, timeline.length])

  const cardIndexLabel =
    filteredPool.length > 0
      ? `${Math.min(Math.max(1, seenInPoolCount), filteredPool.length)} / ${filteredPool.length} kartu`
      : 'Variasi AI'

  return (
    <div className="min-h-dvh flex flex-col">
      {/* ==================== TOP HEADER BAR ==================== */}
      {!isFullscreen && (
        <header className="landscape-compact-hide sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
          <div className="max-w-5xl mx-auto px-3 sm:px-5 h-14 sm:h-16 flex items-center justify-between gap-2">
            {/* Brand */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-white font-black text-base shadow-xs shrink-0 transition-colors duration-300"
                style={{ backgroundColor: activeTheme.frame }}
              >
                LF
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight truncate">
                  Listening FlashCard
                </h1>
                <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                  <span className="inline-flex items-center gap-0.5 text-amber-600">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                    {stats.correct} Betul
                  </span>
                  {stats.streak > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-orange-600">
                      <Flame className="w-3 h-3 fill-orange-400 text-orange-500" />
                      {stats.streak} Streak
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowAIModal(true)}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-lime-500 hover:brightness-105 active:scale-95 text-white text-xs sm:text-sm font-extrabold shadow-sm transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Buat AI</span>
                <span className="hidden md:inline text-[10px] bg-white/25 px-1.5 py-0.5 rounded-full">
                  GRATIS
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowManageModal(true)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                title="Kelola Kartu & Kategori"
              >
                <FolderKanban className="w-4 h-4" />
                <span className="hidden sm:inline">Kelola</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition-colors cursor-pointer"
                title="Mode Layar Penuh / Fokus (F)"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {/* Settings Popover Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSettingsMenu((s) => !s)}
                  className={`p-2 rounded-full transition-colors cursor-pointer ${
                    showSettingsMenu
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                  }`}
                  title="Pengaturan Cepat"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>

                {showSettingsMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowSettingsMenu(false)}
                    />
                    <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white shadow-xl border border-slate-200/80 p-3.5 z-40 space-y-2.5">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 px-1">
                        Pengaturan Bermain
                      </div>

                      <ToggleRow
                        icon={prefs.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                        label="Efek Suara Ting!"
                        desc="Bunyi ceria saat jawab betul"
                        checked={prefs.soundEnabled}
                        onChange={(v) => setPrefs((p) => ({ ...p, soundEnabled: v }))}
                      />

                      <ToggleRow
                        icon={prefs.hideAnswerByDefault ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        label="Sembunyikan Jawaban"
                        desc="Ketuk pil jawaban untuk membuka"
                        checked={prefs.hideAnswerByDefault}
                        onChange={(v) => setPrefs((p) => ({ ...p, hideAnswerByDefault: v }))}
                      />

                      <ToggleRow
                        icon={<InfinityIcon className="w-4 h-4" />}
                        label="Variasi Acak Tanpa Batas"
                        desc="Otomatis selipkan soal variasi baru"
                        checked={prefs.infiniteVariations}
                        onChange={(v) => setPrefs((p) => ({ ...p, infiniteVariations: v }))}
                      />

                      <ToggleRow
                        icon={<Volume2 className="w-4 h-4" />}
                        label="Bacakan Otomatis"
                        desc="Suara otomatis baca setiap ganti kartu"
                        checked={prefs.autoSpeak}
                        onChange={(v) => setPrefs((p) => ({ ...p, autoSpeak: v }))}
                      />

                      <div className="pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setStats(DEFAULT_STATS)
                            setShowSettingsMenu(false)
                            showToast('Skor sesi berhasil direset.')
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-extrabold text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset Skor Sesi
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>
      )}

      {/* ==================== CATEGORY & LEVEL FILTER RAIL ==================== */}
      {!isFullscreen && (
        <section className="landscape-compact-hide max-w-5xl w-full mx-auto px-3 sm:px-5 pt-3 pb-1 space-y-2">
          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
              }`}
            >
              <span>🎲</span>
              <span>Semua ({cards.length})</span>
            </button>

            {categories.map((cat) => {
              const theme = getColorTheme(cat.color)
              const countInCat = cards.filter((c) => c.categoryId === cat.id).length
              const active = selectedCategoryId === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    active
                      ? 'text-white shadow-xs scale-[1.02]'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                  }`}
                  style={active ? { backgroundColor: theme.frame } : undefined}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                      active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {countInCat}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Level Filter + Quick Utility Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['all', 1, 2, 3] as const).map((lvl) => {
                const active = selectedLevel === lvl
                return (
                  <button
                    key={String(lvl)}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                      active
                        ? 'bg-slate-800 text-white'
                        : 'bg-white/80 text-slate-600 border border-slate-200/80 hover:bg-white'
                    }`}
                  >
                    {lvl === 'all' ? 'Semua Level' : `Level ${lvl}`}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setPrefs((p) => ({ ...p, hideAnswerByDefault: !p.hideAnswerByDefault }))
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  prefs.hideAnswerByDefault
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white/80 border-slate-200 text-slate-600 hover:bg-white'
                }`}
                title="Sembunyikan/Tampilkan Jawaban (H)"
              >
                {prefs.hideAnswerByDefault ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Jawaban Tersembunyi</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline">Mode Orang Tua</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReshuffle}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-white/80 border border-slate-200 text-slate-600 hover:bg-white cursor-pointer"
                title="Acak ulang urutan kartu (R)"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Acak Ulang</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==================== MAIN FLASHCARD STAGE ==================== */}
      <main
        className={`landscape-card-stage flex-1 flex flex-col items-center justify-center w-full mx-auto px-3 sm:px-5 ${
          isFullscreen ? 'max-w-5xl py-2 sm:py-4' : 'max-w-4xl py-2 sm:py-4'
        }`}
      >
        {/* Toast notification */}
        {toastMsg && (
          <div className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-slate-900/90 text-white text-xs sm:text-sm font-extrabold shadow-lg animate-pop whitespace-nowrap max-w-[92vw] truncate">
            {toastMsg}
          </div>
        )}

        {/* Celebration burst ("Betul! ⭐") */}
        {celebrationBurst && (
          <div className="fixed top-1/3 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
            <div className="px-6 py-3 rounded-full bg-white shadow-2xl border-2 border-lime-400 text-lime-700 font-black text-lg sm:text-2xl animate-pop">
              {celebrationBurst}
            </div>
          </div>
        )}

        {/* Card Stage */}
        {currentCard ? (
          <div className="w-full relative flex items-center justify-center">
            {/* Desktop Left Side Arrow */}
            <button
              type="button"
              onClick={goPrev}
              disabled={!prevCard}
              className="hidden lg:flex items-center justify-center w-11 h-11 rounded-full bg-white shadow-md border border-slate-200/80 text-slate-700 hover:scale-105 active:scale-95 disabled:opacity-30 disabled:hover:scale-100 transition-all mr-3 shrink-0 cursor-pointer"
              title="Kartu Sebelumnya (←)"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div className="w-full max-w-[840px]">
              <SwipeDeck
                currentCard={currentCard}
                prevCard={prevCard}
                nextCard={ensureNextPreviewCard}
                getCategory={getCategoryById}
                isAnswerHidden={prefs.hideAnswerByDefault}
                isAnswerRevealed={isAnswerRevealed}
                onRevealAnswer={() => setIsAnswerRevealed(true)}
                onSwipeNext={() => goNext(true)}
                onSwipePrev={goPrev}
                isSpeaking={isSpeaking}
                onSpeak={handleToggleSpeak}
                isFullscreen={isFullscreen}
                cardIndexLabel={cardIndexLabel}
              />
            </div>

            {/* Desktop Right Side Arrow */}
            <button
              type="button"
              onClick={() => goNext(true)}
              className="hidden lg:flex items-center justify-center w-11 h-11 rounded-full bg-white shadow-md border border-slate-200/80 text-slate-700 hover:scale-105 active:scale-95 transition-all ml-3 shrink-0 cursor-pointer"
              title="Kartu Berikutnya (→)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        ) : (
          /* Empty state for a custom category with no cards yet */
          <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-lg border border-slate-200 space-y-4">
            <div className="text-4xl">✨</div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Belum ada kartu di filter ini
            </h2>
            <p className="text-sm font-semibold text-slate-500">
              Yuk buat kartu secara otomatis dengan AI Gratis atau tambah kartu manual!
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowAIModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-extrabold shadow-xs cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Buat dengan AI Gratis
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('all')
                  setSelectedLevel('all')
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-extrabold cursor-pointer"
              >
                Tampilkan Semua Kartu
              </button>
            </div>
          </div>
        )}

        {/* ==================== BOTTOM ACTION DOCK ==================== */}
        {currentCard && (
          <div className="landscape-dock w-full max-w-[840px] mt-3 sm:mt-4 flex items-center justify-between gap-2 sm:gap-3">
            {/* Prev Button */}
            <button
              type="button"
              onClick={goPrev}
              disabled={!prevCard}
              className="inline-flex items-center justify-center gap-1 px-3.5 sm:px-4 py-3 rounded-2xl bg-white border border-slate-200/90 text-slate-700 font-extrabold text-xs sm:text-sm shadow-xs hover:bg-slate-50 active:scale-95 disabled:opacity-35 transition-all cursor-pointer"
              title="Kartu Sebelumnya (←)"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Kembali</span>
            </button>

            {/* Center Primary Controls: Speak + Betul! */}
            <div className="flex items-center gap-2 flex-1 justify-center max-w-md">
              <button
                type="button"
                onClick={handleToggleSpeak}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-3 rounded-2xl font-extrabold text-xs sm:text-sm border transition-all active:scale-95 cursor-pointer ${
                  isSpeaking
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 shadow-xs'
                }`}
                title="Bacakan Pernyataan & Pertanyaan (Spasi)"
              >
                <Volume2 className={`w-4 h-4 sm:w-5 sm:h-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                <span className="hidden xs:inline">{isSpeaking ? 'Stop' : 'Suara'}</span>
              </button>

              <button
                type="button"
                onClick={handleMarkCorrect}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 rounded-2xl text-white font-black text-sm sm:text-base shadow-md hover:brightness-105 active:scale-95 transition-all cursor-pointer"
                style={{ backgroundColor: activeTheme.frame }}
                title="Tandai anak menjawab betul (Enter / B)"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Betul!</span>
              </button>

              {isFullscreen && (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center justify-center p-3 rounded-2xl bg-white border border-slate-200 text-slate-700 shadow-xs hover:bg-slate-50 cursor-pointer"
                  title="Keluar Layar Penuh (Esc)"
                >
                  <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              )}
            </div>

            {/* Next Random Button */}
            <button
              type="button"
              onClick={() => goNext(true)}
              className="inline-flex items-center justify-center gap-1 px-3.5 sm:px-4 py-3 rounded-2xl bg-white border border-slate-200/90 text-slate-700 font-extrabold text-xs sm:text-sm shadow-xs hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
              title="Kartu Acak Berikutnya (→)"
            >
              <span className="hidden sm:inline">Lanjut</span>
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        )}

        {/* Helpful Keyboard & Mobile Tip Bar (Desktop / Tablet non-fullscreen only) */}
        {!isFullscreen && (
          <div className="landscape-compact-hide hidden md:flex items-center justify-center gap-4 mt-4 text-[11px] font-bold text-slate-400">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">←</kbd>{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">→</kbd>{' '}
              Ganti Kartu
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">Enter</kbd>{' '}
              Betul!
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">Spasi</kbd>{' '}
              Bacakan
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">H</kbd>{' '}
              Sembunyikan Jawaban
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">F</kbd>{' '}
              Layar Penuh
            </span>
          </div>
        )}
      </main>

      {/* ==================== MODALS ==================== */}
      <AIGeneratorModal
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        categories={categories}
        defaultCategoryId={selectedCategoryId}
        existingCards={cards}
        aiSettings={aiSettings}
        onUpdateAISettings={setAiSettings}
        onSaveGeneratedCards={handleSaveGeneratedCards}
      />

      <ManageCardsModal
        isOpen={showManageModal}
        onClose={() => setShowManageModal(false)}
        categories={categories}
        cards={cards}
        onAddCard={handleAddManualCard}
        onUpdateCard={handleUpdateCard}
        onDeleteCard={handleDeleteCard}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
        onImportData={handleImportData}
        onResetAll={handleResetAll}
      />
    </div>
  )
}

interface ToggleRowProps {
  icon: React.ReactNode
  label: string
  desc: string
  checked: boolean
  onChange: (val: boolean) => void
}

const ToggleRow: React.FC<ToggleRowProps> = ({ icon, label, desc, checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition-colors text-left cursor-pointer"
  >
    <div className="flex items-start gap-2.5 min-w-0">
      <div className="mt-0.5 text-slate-600 shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="text-xs font-extrabold text-slate-800 leading-tight">{label}</div>
        <div className="text-[11px] font-semibold text-slate-400 leading-tight mt-0.5">{desc}</div>
      </div>
    </div>
    <div
      className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
        checked ? 'bg-emerald-500' : 'bg-slate-300'
      }`}
    >
      <div
        className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </div>
  </button>
)
