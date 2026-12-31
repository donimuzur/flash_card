import React, { useRef, useState } from 'react'
import type { Category, FlashCard } from '../types/flashcard'
import { ListeningCard } from './ListeningCard'

interface SwipeDeckProps {
  currentCard: FlashCard
  prevCard: FlashCard | null
  nextCard: FlashCard | null
  getCategory: (categoryId: string) => Category
  isAnswerHidden: boolean
  isAnswerRevealed: boolean
  onRevealAnswer: () => void
  onSwipeNext: () => void
  onSwipePrev: () => void
  isSpeaking: boolean
  onSpeak: () => void
  isFullscreen: boolean
  cardIndexLabel: string
}

export const SwipeDeck: React.FC<SwipeDeckProps> = ({
  currentCard,
  prevCard,
  nextCard,
  getCategory,
  isAnswerHidden,
  isAnswerRevealed,
  onRevealAnswer,
  onSwipeNext,
  onSwipePrev,
  isSpeaking,
  onSpeak,
  isFullscreen,
  cardIndexLabel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef<{ x: number; y: number; time: number } | null>(null)
  const axisLockRef = useRef<'x' | 'y' | null>(null)

  const [dragX, setDragX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [animatingTo, setAnimatingTo] = useState<'next' | 'prev' | null>(null)

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animatingTo) return
    const target = e.target as HTMLElement
    if (target.closest('[data-no-drag="true"]')) return

    dragStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() }
    axisLockRef.current = null
    setIsDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || animatingTo) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y

    if (!axisLockRef.current) {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        axisLockRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      } else {
        return
      }
    }

    if (axisLockRef.current === 'y') return

    // Soft resistance if swiping right with no previous card
    if (dx > 0 && !prevCard) {
      setDragX(dx * 0.25)
    } else if (dx < 0 && !nextCard) {
      setDragX(dx * 0.25)
    } else {
      setDragX(dx)
    }
  }

  const finishDrag = () => {
    if (!dragStartRef.current) return
    const elapsed = Math.max(1, Date.now() - dragStartRef.current.time)
    const velocity = dragX / elapsed
    const width = containerRef.current?.offsetWidth || 360
    const threshold = Math.min(110, width * 0.2)

    dragStartRef.current = null
    axisLockRef.current = null
    setIsDragging(false)

    if ((dragX < -threshold || velocity < -0.45) && nextCard) {
      setAnimatingTo('next')
      setDragX(-width - 24)
      setTimeout(() => {
        onSwipeNext()
        setDragX(0)
        setAnimatingTo(null)
      }, 220)
    } else if ((dragX > threshold || velocity > 0.45) && prevCard) {
      setAnimatingTo('prev')
      setDragX(width + 24)
      setTimeout(() => {
        onSwipePrev()
        setDragX(0)
        setAnimatingTo(null)
      }, 220)
    } else {
      setDragX(0)
    }
  }

  const containerWidth = containerRef.current?.offsetWidth || 720
  const gap = 24
  const transitionStyle = isDragging
    ? 'none'
    : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)'

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      className="relative w-full overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing py-1 px-0.5"
    >
      {/* Left adjacent card (peeking in when swiping right, just like video 00:07!) */}
      {prevCard && (dragX > 0 || animatingTo === 'prev') && (
        <div
          className="absolute inset-0 py-1 px-0.5 pointer-events-none"
          style={{
            transform: `translate3d(${dragX - containerWidth - gap}px, 0, 0)`,
            transition: transitionStyle,
          }}
        >
          <ListeningCard
            card={prevCard}
            category={getCategory(prevCard.categoryId)}
            isAnswerHidden={isAnswerHidden}
            isAnswerRevealed={false}
            isFullscreen={isFullscreen}
          />
        </div>
      )}

      {/* Active Current Card */}
      <div
        style={{
          transform: `translate3d(${dragX}px, 0, 0)`,
          transition: transitionStyle,
        }}
      >
        <ListeningCard
          card={currentCard}
          category={getCategory(currentCard.categoryId)}
          isAnswerHidden={isAnswerHidden}
          isAnswerRevealed={isAnswerRevealed}
          onRevealAnswer={onRevealAnswer}
          isSpeaking={isSpeaking}
          onSpeak={onSpeak}
          isFullscreen={isFullscreen}
          cardIndexLabel={cardIndexLabel}
        />
      </div>

      {/* Right adjacent card (peeking in when swiping left, just like video 00:07!) */}
      {nextCard && (dragX < 0 || animatingTo === 'next') && (
        <div
          className="absolute inset-0 py-1 px-0.5 pointer-events-none"
          style={{
            transform: `translate3d(${dragX + containerWidth + gap}px, 0, 0)`,
            transition: transitionStyle,
          }}
        >
          <ListeningCard
            card={nextCard}
            category={getCategory(nextCard.categoryId)}
            isAnswerHidden={isAnswerHidden}
            isAnswerRevealed={false}
            isFullscreen={isFullscreen}
          />
        </div>
      )}
    </div>
  )
}
