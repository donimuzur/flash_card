import React, { useRef, useState } from 'react'
import {
  X,
  Plus,
  Trash2,
  Pencil,
  Download,
  Upload,
  RotateCcw,
  Search,
  FolderPlus,
  Layers,
  Check,
  Sparkles,
} from 'lucide-react'
import type { Category, ColorKey, DifficultyLevel, FlashCard } from '../types/flashcard'
import { COLOR_OPTIONS, getColorTheme } from '../data/categories'
import { generateNextCardCode } from '../utils/randomEngine'

interface ManageCardsModalProps {
  isOpen: boolean
  onClose: () => void
  categories: Category[]
  cards: FlashCard[]
  onAddCard: (card: Omit<FlashCard, 'id' | 'createdAt'>) => void
  onUpdateCard: (card: FlashCard) => void
  onDeleteCard: (cardId: string) => void
  onAddCategory: (category: Omit<Category, 'id'>) => void
  onDeleteCategory: (categoryId: string) => void
  onImportData: (categories: Category[], cards: FlashCard[]) => void
  onResetAll: () => void
}

const EMOJI_CHOICES = ['📚', '🔢', '🧠', '💬', '🌿', '🤝', '🎨', '🎵', '🌍', '🐾', '🚀', '⭐', '🍎', '🕌', '🇬🇧', '🧩']

export const ManageCardsModal: React.FC<ManageCardsModalProps> = ({
  isOpen,
  onClose,
  categories,
  cards,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
  onAddCategory,
  onDeleteCategory,
  onImportData,
  onResetAll,
}) => {
  const [activeTab, setActiveTab] = useState<'cards' | 'categories'>('cards')
  const [filterCat, setFilterCat] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  // Card form state
  const [showCardForm, setShowCardForm] = useState(false)
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [formCatId, setFormCatId] = useState(categories[0]?.id || 'matematika')
  const [formSubtopic, setFormSubtopic] = useState('')
  const [formLevel, setFormLevel] = useState<DifficultyLevel>(1)
  const [formStatement, setFormStatement] = useState('')
  const [formQuestion, setFormQuestion] = useState('')
  const [formAnswer, setFormAnswer] = useState('')

  // New Category form state
  const [catName, setCatName] = useState('')
  const [catCode, setCatCode] = useState('')
  const [catColor, setCatColor] = useState<ColorKey>('rose')
  const [catIcon, setCatIcon] = useState('📚')
  const [catDesc, setCatDesc] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const flashNotice = (msg: string) => {
    setStatusNotice(msg)
    setTimeout(() => setStatusNotice(null), 3200)
  }

  const openNewCardForm = () => {
    setEditingCardId(null)
    setFormCatId(filterCat !== 'all' ? filterCat : categories[0]?.id || 'matematika')
    setFormSubtopic('')
    setFormLevel(1)
    setFormStatement('')
    setFormQuestion('')
    setFormAnswer('')
    setShowCardForm(true)
  }

  const openEditCardForm = (card: FlashCard) => {
    setEditingCardId(card.id)
    setFormCatId(card.categoryId)
    setFormSubtopic(card.subtopic)
    setFormLevel(card.level)
    setFormStatement(card.statement)
    setFormQuestion(card.question)
    setFormAnswer(card.answer)
    setShowCardForm(true)
  }

  const handleSubmitCard = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formStatement.trim() || !formQuestion.trim() || !formAnswer.trim()) return

    const cat = categories.find((c) => c.id === formCatId) || categories[0]

    if (editingCardId) {
      const existing = cards.find((c) => c.id === editingCardId)
      if (existing) {
        onUpdateCard({
          ...existing,
          categoryId: cat.id,
          subtopic: formSubtopic.trim() || cat.name,
          level: formLevel,
          statement: formStatement.trim(),
          question: formQuestion.trim(),
          answer: formAnswer.trim(),
        })
        flashNotice('Kartu berhasil diperbarui!')
      }
    } else {
      onAddCard({
        categoryId: cat.id,
        subtopic: formSubtopic.trim() || cat.name,
        code: generateNextCardCode(cat, cards),
        level: formLevel,
        statement: formStatement.trim(),
        question: formQuestion.trim(),
        answer: formAnswer.trim(),
        source: 'manual',
      })
      flashNotice('Kartu baru berhasil ditambahkan!')
    }

    setShowCardForm(false)
    setEditingCardId(null)
  }

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault()
    if (!catName.trim()) return
    const prefix =
      catCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) ||
      catName
        .trim()
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .slice(0, 2) ||
      'KT'

    onAddCategory({
      name: catName.trim(),
      codePrefix: prefix,
      color: catColor,
      icon: catIcon,
      description: catDesc.trim() || `Kartu latihan kategori ${catName.trim()}.`,
      isCustom: true,
    })

    setCatName('')
    setCatCode('')
    setCatDesc('')
    flashNotice(`Kategori "${catName.trim()}" berhasil dibuat!`)
  }

  const handleExportJSON = () => {
    const payload = {
      app: 'Listening FlashCard',
      version: 1,
      exportedAt: new Date().toISOString(),
      categories,
      cards,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `listening-flashcard-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    flashNotice('Deck berhasil diekspor ke file JSON!')
  }

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.cards)) {
          flashNotice('File JSON tidak sesuai format Listening FlashCard.')
          return
        }
        onImportData(parsed.categories, parsed.cards)
        flashNotice(`Berhasil mengimpor ${parsed.cards.length} kartu!`)
      } catch {
        flashNotice('Gagal membaca file JSON. Pastikan file valid.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const filteredCards = cards.filter((c) => {
    if (filterCat !== 'all' && c.categoryId !== filterCat) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        c.statement.toLowerCase().includes(q) ||
        c.question.toLowerCase().includes(q) ||
        c.answer.toLowerCase().includes(q) ||
        c.subtopic.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92vh] bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Kelola Kartu & Kategori
            </h2>
            <p className="text-xs font-semibold text-slate-500">
              Total {cards.length} kartu dalam {categories.length} kategori
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs + Export/Import */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 bg-slate-50/80 border-b border-slate-100">
          <div className="flex items-center gap-1.5 bg-slate-200/70 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('cards')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeTab === 'cards'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Daftar Kartu ({cards.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeTab === 'categories'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Kategori ({categories.length})
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Simpan cadangan deck ke file JSON"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Muat deck dari file JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              Impor
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImportJSON}
            />
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    'Kembalikan semua kategori & kartu ke koleksi bawaan awal? Kartu buatan manual/AI akan terhapus.'
                  )
                ) {
                  onResetAll()
                  flashNotice('Koleksi dikembalikan ke bawaan awal.')
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
              title="Reset ke kartu bawaan awal"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Status Toast inside Modal */}
        {statusNotice && (
          <div className="mx-5 mt-3 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-600" />
            {statusNotice}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {activeTab === 'cards' ? (
            <>
              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari pernyataan, pertanyaan, kode, atau subtopik..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400"
                  />
                </div>
                <select
                  value={filterCat}
                  onChange={(e) => setFilterCat(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="all">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={openNewCardForm}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#8CC63F] hover:brightness-105 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Kartu
                </button>
              </div>

              {/* Add / Edit Card Form */}
              {showCardForm && (
                <form
                  onSubmit={handleSubmitCard}
                  className="rounded-2xl border-2 border-lime-400 bg-lime-50/40 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {editingCardId ? 'Edit FlashCard' : 'Tambah FlashCard Manual'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowCardForm(false)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Kategori
                      </label>
                      <select
                        value={formCatId}
                        onChange={(e) => setFormCatId(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.icon} {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Subtopik
                      </label>
                      <input
                        type="text"
                        value={formSubtopic}
                        onChange={(e) => setFormSubtopic(e.target.value)}
                        placeholder="Misal: Pengurangan"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Level
                      </label>
                      <select
                        value={formLevel}
                        onChange={(e) => setFormLevel(Number(e.target.value) as DifficultyLevel)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
                      >
                        <option value={1}>Level 1 (Pra-SD)</option>
                        <option value={2}>Level 2 (SD Awal)</option>
                        <option value={3}>Level 3 (SD Lanjut)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Pernyataan *
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={formStatement}
                        onChange={(e) => setFormStatement(e.target.value)}
                        placeholder="Contoh: Di piring ada 5 potong kue, lalu dimakan Ayah 2 potong."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Pertanyaan *
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={formQuestion}
                        onChange={(e) => setFormQuestion(e.target.value)}
                        placeholder="Contoh: Berapa sisa kue yang ada di piring?"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 items-end">
                    <div className="flex-1 w-full">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Jawaban *
                      </label>
                      <input
                        type="text"
                        required
                        value={formAnswer}
                        onChange={(e) => setFormAnswer(e.target.value)}
                        placeholder="Contoh: 3 potong kue."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full sm:w-auto px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold hover:bg-slate-800 cursor-pointer"
                    >
                      {editingCardId ? 'Simpan Perubahan' : 'Simpan Kartu'}
                    </button>
                  </div>
                </form>
              )}

              {/* Card List */}
              <div className="space-y-2">
                {filteredCards.length === 0 ? (
                  <div className="text-center py-10 text-sm font-semibold text-slate-400">
                    Tidak ada kartu yang cocok dengan filter ini.
                  </div>
                ) : (
                  filteredCards.map((c) => {
                    const cat = categories.find((x) => x.id === c.categoryId) || categories[0]
                    const theme = getColorTheme(cat.color)
                    return (
                      <div
                        key={c.id}
                        className="rounded-2xl border border-slate-200 p-3 hover:border-slate-300 transition-colors bg-white"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full text-white"
                              style={{ backgroundColor: theme.frame }}
                            >
                              {cat.name}: {c.subtopic}
                            </span>
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              {c.code} - L{c.level}
                            </span>
                            {c.source === 'ai' && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                                <Sparkles className="w-2.5 h-2.5" /> AI
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditCardForm(c)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                              title="Edit kartu"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCard(c.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              title="Hapus kartu"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                          <p>
                            <strong className="text-slate-900">Pernyataan:</strong> {c.statement}
                          </p>
                          <p>
                            <strong className="text-slate-900">Pertanyaan:</strong> {c.question}{' '}
                            <span className="font-extrabold" style={{ color: theme.softText }}>
                              [{c.answer}]
                            </span>
                          </p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </>
          ) : (
            /* ================= CATEGORIES TAB ================= */
            <div className="space-y-5">
              {/* Create Custom Category Form */}
              <form
                onSubmit={handleCreateCategory}
                className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-3"
              >
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <FolderPlus className="w-4 h-4 text-emerald-600" />
                  Buat Kategori Baru
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Nama Kategori *
                    </label>
                    <input
                      type="text"
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="Misal: Bahasa Inggris, Agama, Pengetahuan Umum..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Kode Singkat (2–3 huruf)
                    </label>
                    <input
                      type="text"
                      maxLength={3}
                      value={catCode}
                      onChange={(e) => setCatCode(e.target.value.toUpperCase())}
                      placeholder="EN / AG / PU"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Deskripsi Singkat (membantu AI membuat soal yang pas)
                  </label>
                  <input
                    type="text"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Misal: Kosakata bahasa Inggris sehari-hari untuk anak TK dan SD."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>

                {/* Color & Icon Pickers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                      Warna Bingkai Kartu
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {COLOR_OPTIONS.map((c) => (
                        <button
                          key={c.key}
                          type="button"
                          onClick={() => setCatColor(c.key)}
                          title={c.label}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                            catColor === c.key ? 'scale-115 ring-2 ring-offset-2 ring-slate-900' : ''
                          }`}
                          style={{ backgroundColor: c.frame }}
                        >
                          {catColor === c.key && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                      Ikon Kategori
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {EMOJI_CHOICES.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setCatIcon(em)}
                          className={`w-8 h-8 rounded-xl text-base flex items-center justify-center border transition-all cursor-pointer ${
                            catIcon === em
                              ? 'border-slate-900 bg-white shadow-xs scale-105'
                              : 'border-transparent hover:bg-white'
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold hover:bg-slate-800 cursor-pointer"
                >
                  + Tambah Kategori
                </button>
              </form>

              {/* Existing Categories List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {categories.map((cat) => {
                  const theme = getColorTheme(cat.color)
                  const countInCat = cards.filter((c) => c.categoryId === cat.id).length
                  return (
                    <div
                      key={cat.id}
                      className="rounded-2xl border-2 p-3.5 bg-white flex items-start justify-between gap-2"
                      style={{ borderColor: theme.divider }}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                          style={{ backgroundColor: theme.softBg }}
                        >
                          {cat.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-sm text-slate-900 truncate">
                              {cat.name}
                            </span>
                            <span
                              className="text-[10px] font-extrabold px-2 py-0.5 rounded-full text-white shrink-0"
                              style={{ backgroundColor: theme.frame }}
                            >
                              {cat.codePrefix}
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-slate-500 line-clamp-2 mt-0.5">
                            {cat.description}
                          </p>
                          <p className="text-[11px] font-extrabold mt-1" style={{ color: theme.softText }}>
                            {countInCat} kartu
                          </p>
                        </div>
                      </div>

                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Hapus kategori "${cat.name}" beserta ${countInCat} kartu di dalamnya?`
                              )
                            ) {
                              onDeleteCategory(cat.id)
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer shrink-0"
                          title="Hapus kategori"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
