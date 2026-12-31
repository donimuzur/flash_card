// Pure Web Audio API sound effects + Web Speech API Indonesian TTS (100% free & offline)

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

/**
 * Cheerful "Ting!" chime matching the video when child answers correctly
 */
export function playCorrectChime(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const notes = [880, 1318.51] // A5 -> E6 bright bell chime

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + idx * 0.085)

    gain.gain.setValueAtTime(0.001, now + idx * 0.085)
    gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.085 + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.36)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + idx * 0.085)
    osc.stop(now + idx * 0.085 + 0.38)
  })
}

/**
 * Subtle tactile card swipe pop
 */
export function playSwipeTick(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(320, now)
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.06)

  gain.gain.setValueAtTime(0.001, now)
  gain.gain.exponentialRampToValueAtTime(0.06, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.08)
}

/**
 * Celebration chord for 5x streak or completing a category round
 */
export function playCelebration(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const notes = [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + i * 0.08)

    gain.gain.setValueAtTime(0.001, now + i * 0.08)
    gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.08 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + i * 0.08)
    osc.stop(now + i * 0.08 + 0.38)
  })
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return
  window.speechSynthesis.cancel()
}

function getIndonesianVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((v) => v.lang.toLowerCase() === 'id-id') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('id')) ||
    null
  )
}

/**
 * Reads Pernyataan then Pertanyaan aloud in Bahasa Indonesia
 */
export function speakFlashCard(
  statement: string,
  question: string,
  onSpeakingChange?: (speaking: boolean) => void
): void {
  if (!isSpeechSupported()) return

  window.speechSynthesis.cancel()
  const voice = getIndonesianVoice()

  const u1 = new SpeechSynthesisUtterance(statement)
  u1.lang = 'id-ID'
  u1.rate = 0.92
  u1.pitch = 1.03
  if (voice) u1.voice = voice

  const u2 = new SpeechSynthesisUtterance(question)
  u2.lang = 'id-ID'
  u2.rate = 0.92
  u2.pitch = 1.05
  if (voice) u2.voice = voice

  u1.onstart = () => onSpeakingChange?.(true)
  u1.onerror = () => onSpeakingChange?.(false)
  u2.onend = () => onSpeakingChange?.(false)
  u2.onerror = () => onSpeakingChange?.(false)

  window.speechSynthesis.speak(u1)
  window.speechSynthesis.speak(u2)
}
