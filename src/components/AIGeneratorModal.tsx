import React, { useEffect, useState } from 'react'
import {
  X,
  Sparkles,
  Loader2,
  Check,
  ExternalLink,
  AlertCircle,
  Wand2,
  RefreshCw,
  KeyRound,
  Cpu,
} from 'lucide-react'
import type {
  AIProviderId,
  AISettings,
  Category,
  DifficultyLevel,
  FlashCard,
  GeneratedCardDraft,
} from '../types/flashcard'
import { getColorTheme, LEVEL_LABELS } from '../data/categories'
import { AI_PROVIDERS, generateFlashCardsWithAI } from '../utils/aiGenerator'

interface AIGeneratorModalProps {
  isOpen: boolean
  onClose: () => void
  categories: Category[]
  defaultCategoryId: string
  existingCards: FlashCard[]
  aiSettings: AISettings
  onUpdateAISettings: (next: AISettings) => void
  onSaveGeneratedCards: (
    categoryId: string,
    drafts: GeneratedCardDraft[],
    providerSource: 'ai' | 'dynamic'
  ) => void
}

const TOPIC_IDEAS = [
  'Persiapan Masuk SD',
  'Hewan & Alam',
  'Buah & Makanan',
  'Keluarga & Rumah',
  'Kendaraan & Jalan',
  'Belanja & Uang',
  'Dinosaurus',
  'Cerita Sebelum Tidur',
]

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({
  isOpen,
  onClose,
  categories,
  defaultCategoryId,
  existingCards,
  aiSettings,
  onUpdateAISettings,
  onSaveGeneratedCards,
}) => {
  const initialCatId =
    defaultCategoryId !== 'all' && categories.some((c) => c.id === defaultCategoryId)
      ? defaultCategoryId
      : categories[0]?.id || 'matematika'

  const [categoryId, setCategoryId] = useState<string>(initialCatId)
  const [subtopic, setSubtopic] = useState<string>('')
  const [level, setLevel] = useState<DifficultyLevel>(1)
  const [count, setCount] = useState<number>(5)
  const [ageContext, setAgeContext] = useState<string>('')

  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [providerUsed, setProviderUsed] = useState<string>('')
  const [drafts, setDrafts] = useState<GeneratedCardDraft[]>([])

  useEffect(() => {
    if (isOpen) {
      if (defaultCategoryId !== 'all' && categories.some((c) => c.id === defaultCategoryId)) {
        setCategoryId(defaultCategoryId)
      }
      setErrorMsg(null)
    }
    // Only sync default category when opening the modal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultCategoryId])

  if (!isOpen) return null

  const activeCategory = categories.find((c) => c.id === categoryId) || categories[0]
  const theme = getColorTheme(activeCategory.color)
  const activeProviderMeta =
    AI_PROVIDERS.find((p) => p.id === aiSettings.provider) || AI_PROVIDERS[0]

  const setProvider = (provider: AIProviderId) => {
    setErrorMsg(null)
    onUpdateAISettings({ ...aiSettings, provider })
  }

  const handleGenerate = async (overrideProvider?: AIProviderId) => {
    const effectiveSettings = overrideProvider
      ? { ...aiSettings, provider: overrideProvider }
      : aiSettings
    if (overrideProvider) {
      onUpdateAISettings(effectiveSettings)
    }

    setIsLoading(true)
    setErrorMsg(null)
    try {
      const result = await generateFlashCardsWithAI({
        category: activeCategory,
        subtopic,
        level,
        count,
        ageContext,
        existingCards,
        settings: effectiveSettings,
      })
      setDrafts(result.drafts)
      setProviderUsed(result.providerUsed)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal membuat kartu dengan AI. Silakan coba lagi.'
      setErrorMsg(message)
    } finally {
      setIsLoading(false)
    }
  }

  const toggleDraft = (tempId: string) => {
    setDrafts((prev) =>
      prev.map((d) => (d.tempId === tempId ? { ...d, selected: !d.selected } : d))
    )
  }

  const selectedCount = drafts.filter((d) => d.selected).length

  const handleSaveSelected = () => {
    const chosen = drafts.filter((d) => d.selected)
    if (chosen.length === 0) return
    onSaveGeneratedCards(
      activeCategory.id,
      chosen,
      aiSettings.provider === 'offline' ? 'dynamic' : 'ai'
    )
    setDrafts([])
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-lime-500 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
                Buat FlashCard dengan AI (Gratis)
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                Otomatis membuat soal baru & tidak mengulang soal lama
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Step 1: Free AI Provider Selection */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              <Cpu className="w-3.5 h-3.5" />
              1. Pilih Mesin AI Gratis
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AI_PROVIDERS.map((p) => {
                const isSelected = aiSettings.provider === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProvider(p.id)}
                    className={`text-left p-2.5 rounded-2xl border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/70 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-xs font-extrabold text-slate-800 truncate">
                        {p.name}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <span
                      className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full ${p.badgeColor}`}
                    >
                      {p.badge}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Provider explanation + API Key input if needed */}
            <div className="mt-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 p-3 text-xs text-slate-600 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold leading-relaxed flex-1 min-w-[200px]">
                  {activeProviderMeta.summary}
                </p>
                {activeProviderMeta.helpUrl && (
                  <a
                    href={activeProviderMeta.helpUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-extrabold underline underline-offset-2 shrink-0"
                  >
                    {activeProviderMeta.helpLabel}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {aiSettings.provider === 'gemini' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 mb-1">
                      <KeyRound className="w-3 h-3" /> Google Gemini API Key (tersimpan di browser saja)
                    </label>
                    <input
                      type="password"
                      value={aiSettings.geminiApiKey}
                      onChange={(e) =>
                        onUpdateAISettings({ ...aiSettings, geminiApiKey: e.target.value })
                      }
                      placeholder="AIzaSy..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Model (otomatis fallback)
                    </label>
                    <input
                      type="text"
                      value={aiSettings.geminiModel}
                      onChange={(e) =>
                        onUpdateAISettings({ ...aiSettings, geminiModel: e.target.value })
                      }
                      placeholder="gemini-2.5-flash"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                </div>
              )}

              {aiSettings.provider === 'groq' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 mb-1">
                      <KeyRound className="w-3 h-3" /> Groq API Key (tersimpan di browser saja)
                    </label>
                    <input
                      type="password"
                      value={aiSettings.groqApiKey}
                      onChange={(e) =>
                        onUpdateAISettings({ ...aiSettings, groqApiKey: e.target.value })
                      }
                      placeholder="gsk_..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Model Groq
                    </label>
                    <select
                      value={aiSettings.groqModel}
                      onChange={(e) =>
                        onUpdateAISettings({ ...aiSettings, groqModel: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    >
                      <option value="llama-3.3-70b-versatile">llama-3.3-70b-versatile</option>
                      <option value="openai/gpt-oss-20b">openai/gpt-oss-20b</option>
                      <option value="llama-3.1-8b-instant">llama-3.1-8b-instant</option>
                    </select>
                  </div>
                </div>
              )}

              {aiSettings.provider === 'openrouter' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 mb-1">
                      <KeyRound className="w-3 h-3" /> OpenRouter API Key
                    </label>
                    <input
                      type="password"
                      value={aiSettings.openrouterApiKey}
                      onChange={(e) =>
                        onUpdateAISettings({ ...aiSettings, openrouterApiKey: e.target.value })
                      }
                      placeholder="sk-or-v1-..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Model Gratis (:free)
                    </label>
                    <input
                      type="text"
                      value={aiSettings.openrouterModel}
                      onChange={(e) =>
                        onUpdateAISettings({ ...aiSettings, openrouterModel: e.target.value })
                      }
                      placeholder="meta-llama/llama-3.3-70b-instruct:free"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Card Parameters */}
          <div className="space-y-3.5">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
              2. Pengaturan Soal FlashCard
            </label>

            {/* Category selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-bold text-slate-700 mb-1">Kategori Tujuan</span>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  Level Kesulitan
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={`py-2 px-2 rounded-xl border-2 text-center transition-all cursor-pointer ${
                        level === lvl
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{LEVEL_LABELS[lvl].title}</div>
                      <div className="text-[10px] font-semibold opacity-80 truncate">
                        {lvl === 1 ? '4–6 th' : lvl === 2 ? '6–8 th' : '8–10 th'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Subtopic + Count */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  Subtopik / Tema Khusus (opsional)
                </span>
                <input
                  type="text"
                  value={subtopic}
                  onChange={(e) => setSubtopic(e.target.value)}
                  placeholder="Kosongkan untuk acak, atau ketik misal: Pengurangan, Hewan Laut..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-slate-700 mb-1">Jumlah Kartu</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[5, 10, 15].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCount(n)}
                      className={`py-2 rounded-xl border-2 text-sm font-extrabold transition-all cursor-pointer ${
                        count === n
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick topic idea chips */}
            <div className="flex flex-wrap gap-1.5">
              {TOPIC_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setSubtopic(idea)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                    subtopic === idea
                      ? 'bg-emerald-100 border-emerald-400 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  + {idea}
                </button>
              ))}
            </div>

            {/* Optional Extra Context */}
            <div>
              <span className="block text-xs font-bold text-slate-700 mb-1">
                Minat Anak / Catatan Tambahan (opsional)
              </span>
              <input
                type="text"
                value={ageContext}
                onChange={(e) => setAgeContext(e.target.value)}
                placeholder="Contoh: Anak suka mobil balap, kucing, dan persiapan masuk SD..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>

            {/* Generate Trigger Button */}
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleGenerate()}
              className="w-full py-3.5 px-4 rounded-2xl text-white font-extrabold text-sm sm:text-base shadow-md hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: theme.frame }}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Sedang membuat {count} kartu baru...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5" />
                  <span>
                    Generate {count} Kartu {activeCategory.name} Sekarang
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Error Box with 1-Click Fallback */}
          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-rose-800 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {aiSettings.provider !== 'puter' && (
                  <button
                    type="button"
                    onClick={() => handleGenerate('puter')}
                    className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    Coba Puter AI (Tanpa Key)
                  </button>
                )}
                {aiSettings.provider !== 'offline' && (
                  <button
                    type="button"
                    onClick={() => handleGenerate('offline')}
                    className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    ⚡ Pakai Smart Generator Instan (Offline Gratis)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Preview Generated Drafts */}
          {drafts.length > 0 && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Hasil Generate ({selectedCount}/{drafts.length} dipilih)
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500">
                    Dibuat oleh: {providerUsed} • Klik kartu untuk pilih/batal
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleGenerate()}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Buat Ulang
                </button>
              </div>

              <div className="space-y-2.5">
                {drafts.map((d) => (
                  <div
                    key={d.tempId}
                    onClick={() => toggleDraft(d.tempId)}
                    className={`rounded-2xl border-2 p-3 transition-all cursor-pointer ${
                      d.selected ? 'bg-white shadow-xs' : 'bg-slate-50 opacity-55 border-slate-200'
                    }`}
                    style={d.selected ? { borderColor: theme.frame } : undefined}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full"
                        style={{ backgroundColor: theme.softBg, color: theme.softText }}
                      >
                        {activeCategory.name}: {d.subtopic} • Level {d.level}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          d.selected ? 'text-white' : 'border-2 border-slate-300'
                        }`}
                        style={d.selected ? { backgroundColor: theme.frame } : undefined}
                      >
                        {d.selected && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="font-extrabold text-slate-900">Pernyataan:</div>
                        <div className="font-semibold text-slate-700">{d.statement}</div>
                      </div>
                      <div>
                        <div className="font-extrabold text-slate-900">Pertanyaan:</div>
                        <div className="font-semibold text-slate-700 mb-1.5">{d.question}</div>
                        <span
                          className="inline-block text-[11px] font-extrabold text-white px-2.5 py-0.5 rounded-full"
                          style={{ backgroundColor: theme.pillBg }}
                        >
                          Jawaban: {d.answer}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        {drafts.length > 0 && (
          <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setDrafts([])}
              className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              Bersihkan
            </button>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={handleSaveSelected}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-white text-sm font-extrabold shadow-sm hover:brightness-105 disabled:opacity-50 transition-all cursor-pointer"
              style={{ backgroundColor: theme.frame }}
            >
              Simpan {selectedCount} Kartu & Mainkan!
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
