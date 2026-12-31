import React from 'react'
import { Eye, Sparkles, Shuffle, Volume2 } from 'lucide-react'
import type { Category, FlashCard } from '../types/flashcard'
import { getColorTheme } from '../data/categories'

interface ListeningCardProps {
  card: FlashCard
  category: Category
  isAnswerHidden: boolean
  isAnswerRevealed: boolean
  onRevealAnswer?: () => void
  isSpeaking?: boolean
  onSpeak?: () => void
  isFullscreen?: boolean
  cardIndexLabel?: string
}

export const ListeningCard: React.FC<ListeningCardProps> = ({
  card,
  category,
  isAnswerHidden,
  isAnswerRevealed,
  onRevealAnswer,
  isSpeaking,
  onSpeak,
  isFullscreen = false,
  cardIndexLabel,
}) => {
  const theme = getColorTheme(category.color)
  const showAnswer = !isAnswerHidden || isAnswerRevealed

  return (
    <div
      className={`w-full select-none bg-white flashcard-shell-shadow flex flex-col ${
        isFullscreen
          ? 'rounded-[22px] sm:rounded-[28px] p-2 sm:p-3 h-full max-h-[82vh]'
          : 'rounded-[24px] sm:rounded-[28px] p-2 sm:p-2.5 md:p-3'
      }`}
    >
      {/* Thick vibrant category-colored border frame (exact signature look from the video) */}
      <div
        className="flex-1 flex flex-col rounded-[18px] sm:rounded-[22px] p-2.5 sm:p-3.5 transition-colors duration-300"
        style={{ backgroundColor: theme.frame }}
      >
        {/* Top Colored Header Bar with White Pills */}
        <div className="flex items-center justify-between gap-2 pb-2.5 sm:pb-3 px-0.5">
          {/* Left Pill: Category: Subtopic */}
          <div className="min-w-0 bg-white rounded-full px-3 py-1 sm:px-4 sm:py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.08)] flex items-center gap-1.5 max-w-[66%]">
            <span className="truncate text-[13px] sm:text-[15px] md:text-[16px] leading-tight text-slate-900">
              <strong className="font-extrabold">{category.name}:</strong>{' '}
              <span className="font-semibold text-slate-700">{card.subtopic}</span>
            </span>
          </div>

          {/* Right Pill: Code - Level X */}
          <div className="shrink-0 bg-white rounded-full px-3 py-1 sm:px-4 sm:py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
            <span className="text-[12px] sm:text-[14px] md:text-[15px] font-extrabold text-slate-900 whitespace-nowrap">
              {card.code} - Level {card.level}
            </span>
          </div>
        </div>

        {/* Inner Crisp White Canvas with 2 Columns (Landscape/Tablet/Laptop) or 2 Stacked Sections (Portrait Phone) */}
        <div
          className={`landscape-card-inner flex-1 bg-white rounded-[14px] sm:rounded-[18px] flex flex-col sm:flex-row landscape:flex-row overflow-hidden ${
            isFullscreen ? 'min-h-[210px] sm:min-h-[300px]' : 'min-h-[320px] sm:min-h-[300px] md:min-h-[340px]'
          }`}
        >
          {/* LEFT COLUMN: Pernyataan */}
          <div className="landscape-card-col flex-1 p-5 sm:p-6 md:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3.5">
                <h2 className="text-[16px] sm:text-[18px] md:text-[21px] font-extrabold text-slate-900 tracking-tight">
                  Pernyataan:
                </h2>
                {onSpeak && (
                  <button
                    type="button"
                    data-no-drag="true"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSpeak()
                    }}
                    title="Bacakan kartu dengan suara (Spasi)"
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                      isSpeaking
                        ? 'text-white shadow-sm scale-105'
                        : 'hover:opacity-90 active:scale-95'
                    }`}
                    style={{
                      backgroundColor: isSpeaking ? theme.frame : theme.softBg,
                      color: isSpeaking ? '#ffffff' : theme.softText,
                    }}
                  >
                    <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                    <span className="hidden xs:inline sm:inline">
                      {isSpeaking ? 'Membacakan...' : 'Bacakan'}
                    </span>
                  </button>
                )}
              </div>

              <p className="landscape-card-text text-[18px] sm:text-[20px] md:text-[24px] leading-[1.48] font-semibold text-slate-700">
                {card.statement}
              </p>
            </div>

            {/* Subtle source indicator in left bottom corner on larger viewports */}
            <div className="hidden sm:flex items-center gap-1.5 pt-4">
              {card.source === 'ai' && (
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: theme.softBg, color: theme.softText }}
                >
                  <Sparkles className="w-3 h-3" />
                  Kartu AI
                </span>
              )}
              {card.source === 'dynamic' && (
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: theme.softBg, color: theme.softText }}
                >
                  <Shuffle className="w-3 h-3" />
                  Variasi Acak Baru
                </span>
              )}
            </div>
          </div>

          {/* DIVIDER: Horizontal on narrow portrait phone, Vertical on landscape phone / tablet / laptop */}
          <div
            className="h-[2px] mx-5 sm:h-auto sm:w-[2px] sm:mx-0 sm:my-6 landscape:h-auto landscape:w-[2px] landscape:mx-0 landscape:my-5 shrink-0 rounded-full transition-colors duration-300"
            style={{ backgroundColor: theme.divider }}
          />

          {/* RIGHT COLUMN: Pertanyaan + Jawaban Pill */}
          <div className="landscape-card-col flex-1 p-5 sm:p-6 md:p-8 flex flex-col justify-between gap-4 sm:gap-6">
            <div>
              <h2 className="text-[16px] sm:text-[18px] md:text-[21px] font-extrabold text-slate-900 tracking-tight mb-2.5 sm:mb-3.5">
                Pertanyaan:
              </h2>
              <p className="landscape-card-text text-[18px] sm:text-[20px] md:text-[24px] leading-[1.48] font-semibold text-slate-700">
                {card.question}
              </p>
            </div>

            {/* Bottom Answer Pill — matches the video's solid colored rounded pill! */}
            <div className="flex justify-start sm:justify-end landscape:justify-end pt-1">
              {showAnswer ? (
                <div
                  className="inline-flex items-center rounded-full px-4 py-2 sm:px-5 sm:py-2.5 text-white font-extrabold text-[14px] sm:text-[16px] md:text-[17px] shadow-sm leading-snug max-w-full"
                  style={{ backgroundColor: theme.pillBg }}
                >
                  <span className="break-words">Jawaban: {card.answer}</span>
                </div>
              ) : (
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={(e) => {
                    e.stopPropagation()
                    onRevealAnswer?.()
                  }}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2 sm:px-5 sm:py-2.5 font-extrabold text-[14px] sm:text-[15px] border-2 border-dashed transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: theme.softBg,
                    color: theme.softText,
                    borderColor: theme.frame,
                  }}
                >
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>Ketuk untuk lihat jawaban</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Crisp Footer Strip below the thick frame (matching "Listening FlashCard" strip in video) */}
      <div className="flex items-center justify-between px-3 pt-1.5 pb-0.5 text-[11px] sm:text-[12px] text-slate-500">
        <div className="flex items-center gap-1.5">
          <span className="font-extrabold text-slate-700">Listening FlashCard</span>
          <span className="hidden sm:inline text-slate-300">•</span>
          <span className="hidden sm:inline text-slate-400">
            Geser kiri / kanan untuk ganti kartu
          </span>
        </div>
        <div className="flex items-center gap-2 font-bold text-slate-500">
          {card.source === 'ai' && (
            <span className="sm:hidden inline-flex items-center gap-0.5 text-[10px] font-extrabold" style={{ color: theme.softText }}>
              <Sparkles className="w-3 h-3" /> AI
            </span>
          )}
          {card.source === 'dynamic' && (
            <span className="sm:hidden inline-flex items-center gap-0.5 text-[10px] font-extrabold" style={{ color: theme.softText }}>
              <Shuffle className="w-3 h-3" /> Variasi
            </span>
          )}
          {cardIndexLabel && <span>{cardIndexLabel}</span>}
        </div>
      </div>
    </div>
  )
}
