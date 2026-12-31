import type {
  AIProviderId,
  GenerateAIParams,
  GeneratedCardDraft,
} from '../types/flashcard'
import { generateOfflineSmartCards } from './randomEngine'

declare global {
  interface Window {
    puter?: {
      ai?: {
        chat: (
          prompt: string,
          options?: { model?: string; temperature?: number }
        ) => Promise<unknown>
      }
    }
  }
}

export interface AIProviderMeta {
  id: AIProviderId
  name: string
  badge: string
  badgeColor: string
  requiresKey: boolean
  summary: string
  helpUrl?: string
  helpLabel?: string
}

export const AI_PROVIDERS: AIProviderMeta[] = [
  {
    id: 'puter',
    name: 'Puter AI (Gratis)',
    badge: 'Tanpa API Key',
    badgeColor: 'bg-emerald-100 text-emerald-700',
    requiresKey: false,
    summary:
      'Langsung pakai AI (GPT/Gemini/Claude) dari browser tanpa perlu daftar API Key. Saat pertama klik mungkin muncul jendela login gratis Puter.',
  },
  {
    id: 'pollinations',
    name: 'Pollinations AI',
    badge: 'Tanpa Key & Login',
    badgeColor: 'bg-sky-100 text-sky-700',
    requiresKey: false,
    summary:
      'Endpoint AI terbuka tanpa API key dan tanpa login. Cocok untuk dicoba cepat (jika sedang sibuk/limit, bisa beralih ke Puter atau Gemini).',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    badge: 'Free Tier AI Studio',
    badgeColor: 'bg-violet-100 text-violet-700',
    requiresKey: true,
    summary:
      'Sangat cerdas untuk Bahasa Indonesia & soal anak! Gratis tanpa kartu kredit lewat Google AI Studio. Key hanya disimpan di perangkat Anda.',
    helpUrl: 'https://aistudio.google.com/apikey',
    helpLabel: 'Ambil Gemini API Key Gratis →',
  },
  {
    id: 'groq',
    name: 'Groq AI (Super Cepat)',
    badge: 'Free Tier Cepat',
    badgeColor: 'bg-amber-100 text-amber-800',
    requiresKey: true,
    summary:
      'Generasi super kilat (< 2 detik) memakai Llama / GPT-OSS dengan kuota gratis dari Groq Console.',
    helpUrl: 'https://console.groq.com/keys',
    helpLabel: 'Ambil Groq API Key Gratis →',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (:free)',
    badge: 'Banyak Model Gratis',
    badgeColor: 'bg-rose-100 text-rose-700',
    requiresKey: true,
    summary:
      'Akses berbagai model gratis berakhiran ":free" (Llama, Gemma, Qwen, DeepSeek) via OpenRouter.',
    helpUrl: 'https://openrouter.ai/keys',
    helpLabel: 'Ambil OpenRouter Key Gratis →',
  },
  {
    id: 'offline',
    name: 'Smart Generator Instan',
    badge: '100% Offline & Gratis',
    badgeColor: 'bg-slate-200 text-slate-700',
    requiresKey: false,
    summary:
      'Generator cerdas lokal di perangkat Anda. Selalu aktif tanpa internet, tanpa API key, tanpa batas kuota, dengan variasi angka & skenario acak.',
  },
]

function buildPrompt(params: GenerateAIParams): string {
  const { category, subtopic, level, count, ageContext, existingCards } = params

  const levelDesc =
    level === 1
      ? 'Level 1 (Anak usia 4–6 tahun / TK & Persiapan Masuk SD: kalimat pendek, konkret, angka 1–10, kehidupan sehari-hari)'
      : level === 2
      ? 'Level 2 (Anak usia 6–8 tahun / SD Kelas 1–2: kalimat 1–2 baris, logika 2 langkah, angka 1–25)'
      : 'Level 3 (Anak usia 8–10 tahun / SD Kelas 3–4: penalaran lebih tajam, menyimak beberapa petunjuk, hitung mental)'

  const existingSample = existingCards
    .filter((c) => c.categoryId === category.id)
    .slice(-15)
    .map((c) => `- ${c.statement} | ${c.question}`)
    .join('\n')

  const seed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

  return `Kamu adalah pembuat konten "Listening FlashCard" edukasi anak berbahasa Indonesia yang hangat, jelas, dan menyenangkan untuk dibacakan orang tua kepada anak.

Buat TEPAT ${count} kartu flash card BARU dan UNIK dengan ketentuan:
- Kategori: ${category.name} (${category.description})
- Fokus Subtopik: ${subtopic.trim() ? subtopic.trim() : 'Bervariasi dan kreatif sesuai kategori'}
- Tingkat Kesulitan: ${levelDesc}
${ageContext.trim() ? `- Catatan Khusus Orang Tua: ${ageContext.trim()}` : ''}
- Seed Variasi Acak: ${seed}

Format tiap kartu (WAJIB persis seperti Listening FlashCard):
1. "subtopic": Nama subtopik singkat 1–3 kata (contoh: "Pengurangan", "Kelompok Benda", "Pilihan Tepat", "Menyimak Cerita").
2. "statement": Pernyataan cerita pendek 1–2 kalimat yang enak dibacakan lisan oleh orang tua (maksimal 22 kata).
3. "question": Pertanyaan singkat & jelas berdasarkan pernyataan tersebut (maksimal 16 kata).
4. "answer": Jawaban singkat, tepat, jelas, diakhiri tanda titik (maksimal 10 kata).

ATURAN PENTING:
- Gunakan Bahasa Indonesia yang alami, ramah anak, dan akurat secara logika & matematika (periksa ulang semua hitungan!).
- Gunakan variasi nama anak Indonesia, hewan, buah, benda, dan situasi berbeda di setiap kartu.
- JANGAN mengulang atau meniru soal yang sudah ada di bawah ini:
${existingSample || '(Belum ada kartu sebelumnya)'}

KELUARAN WAJIB HANYA berupa JSON Array murni tanpa teks pengantar, tanpa markdown, tanpa catatan tambahan:
[
  {
    "subtopic": "Contoh Subtopik",
    "statement": "Contoh pernyataan cerita pendek.",
    "question": "Contoh pertanyaan singkat?",
    "answer": "Contoh jawaban."
  }
]`
}

function parseAICardsFromText(
  rawText: string,
  level: 1 | 2 | 3,
  fallbackSubtopic: string,
  existingCards: GenerateAIParams['existingCards']
): GeneratedCardDraft[] {
  let cleaned = rawText.trim()

  // Remove markdown code fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()

  // Extract the first JSON array substring
  const startIdx = cleaned.indexOf('[')
  const endIdx = cleaned.lastIndexOf(']')
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    cleaned = cleaned.slice(startIdx, endIdx + 1)
  }

  // Repair trailing commas before ] or }
  cleaned = cleaned.replace(/,\s*([}\]])/g, '$1')

  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    // Try parsing object wrapper like { "cards": [...] }
    const objStart = rawText.indexOf('{')
    const objEnd = rawText.lastIndexOf('}')
    if (objStart !== -1 && objEnd > objStart) {
      const obj = JSON.parse(rawText.slice(objStart, objEnd + 1))
      const candidate = obj.cards || obj.flashcards || obj.data || obj.items
      if (Array.isArray(candidate)) {
        parsed = candidate
      }
    }
    if (!parsed) {
      throw new Error('Respons AI tidak berbentuk JSON kartu yang valid. Coba ulangi sekali lagi.')
    }
  }

  if (!Array.isArray(parsed)) {
    throw new Error('Format kartu dari AI tidak berupa daftar array.')
  }

  const existingSet = new Set(
    existingCards.map((c) => c.question.toLowerCase().trim())
  )

  const drafts: GeneratedCardDraft[] = []
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const statement = String(rec.statement || rec.pernyataan || '').trim()
    const question = String(rec.question || rec.pertanyaan || '').trim()
    const answer = String(rec.answer || rec.jawaban || '').trim()
    const subtopic = String(rec.subtopic || rec.subtopik || fallbackSubtopic || 'Umum').trim()

    if (!statement || !question || !answer) continue
    if (existingSet.has(question.toLowerCase())) continue
    existingSet.add(question.toLowerCase())

    drafts.push({
      tempId: `ai-${Date.now()}-${drafts.length}-${Math.random().toString(36).slice(2, 6)}`,
      subtopic: subtopic.slice(0, 32),
      level,
      statement,
      question: question.endsWith('?') ? question : `${question}?`,
      answer: answer.endsWith('.') || answer.endsWith('!') ? answer : `${answer}.`,
      selected: true,
    })
  }

  if (drafts.length === 0) {
    throw new Error('AI tidak mengembalikan kartu baru yang valid. Coba klik Generate lagi.')
  }

  return drafts
}

let puterLoadPromise: Promise<void> | null = null

function ensurePuterLoaded(): Promise<void> {
  if (typeof window !== 'undefined' && window.puter?.ai?.chat) {
    return Promise.resolve()
  }
  if (puterLoadPromise) return puterLoadPromise

  puterLoadPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://js.puter.com/v2/'
    script.async = true
    script.onload = () => {
      if (window.puter?.ai?.chat) {
        resolve()
      } else {
        puterLoadPromise = null
        reject(new Error('Puter AI gagal dimuat. Pastikan koneksi internet aktif.'))
      }
    }
    script.onerror = () => {
      puterLoadPromise = null
      reject(new Error('Tidak dapat menghubungi server Puter.js. Cek koneksi internet atau coba provider lain.'))
    }
    document.head.appendChild(script)
  })
  return puterLoadPromise
}

function extractPuterText(response: unknown): string {
  if (typeof response === 'string') return response
  if (response && typeof response === 'object') {
    const obj = response as Record<string, unknown>
    if (typeof obj.text === 'string') return obj.text
    if (obj.message && typeof obj.message === 'object') {
      const msg = obj.message as Record<string, unknown>
      if (typeof msg.content === 'string') return msg.content
      if (Array.isArray(msg.content)) {
        return msg.content
          .map((part) => (typeof part === 'string' ? part : String((part as Record<string, unknown>)?.text ?? '')))
          .join('')
      }
    }
  }
  return JSON.stringify(response)
}

async function generateWithPuter(prompt: string): Promise<string> {
  await ensurePuterLoaded()
  if (!window.puter?.ai?.chat) {
    throw new Error('Puter AI tidak tersedia di browser ini.')
  }
  const resp = await window.puter.ai.chat(prompt)
  return extractPuterText(resp)
}

async function generateWithPollinations(prompt: string): Promise<string> {
  // Try classic open POST endpoint first
  try {
    const postRes = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          {
            role: 'system',
            content: 'Balas HANYA dengan JSON Array valid dalam Bahasa Indonesia tanpa teks tambahan.',
          },
          { role: 'user', content: prompt },
        ],
        model: 'openai',
        seed: Math.floor(Math.random() * 1000000),
        jsonMode: true,
      }),
    })
    if (postRes.ok) {
      const text = await postRes.text()
      if (text && text.includes('[')) return text
    }
  } catch {
    // Fall through to GET endpoint
  }

  // Fallback simple GET route
  const seed = Math.floor(Math.random() * 1000000)
  const getUrl = `https://text.pollinations.ai/${encodeURIComponent(prompt)}?seed=${seed}&json=true`
  const getRes = await fetch(getUrl)
  if (!getRes.ok) {
    throw new Error(
      `Pollinations AI sedang sibuk / memerlukan autentikasi (HTTP ${getRes.status}). Silakan pilih "Puter AI (Gratis)" atau "Google Gemini".`
    )
  }
  return await getRes.text()
}

async function discoverGeminiFlashModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    )
    if (!res.ok) return null
    const data = (await res.json()) as {
      models?: Array<{ name: string; supportedGenerationMethods?: string[] }>
    }
    const models = data.models || []
    const flash = models.find(
      (m) =>
        m.name.includes('flash') &&
        !m.name.includes('image') &&
        !m.name.includes('audio') &&
        m.supportedGenerationMethods?.includes('generateContent')
    )
    if (flash) return flash.name.replace(/^models\//, '')
    const anyGen = models.find((m) =>
      m.supportedGenerationMethods?.includes('generateContent')
    )
    return anyGen ? anyGen.name.replace(/^models\//, '') : null
  } catch {
    return null
  }
}

async function callGeminiModel(apiKey: string, model: string, prompt: string): Promise<Response> {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.95,
          responseMimeType: 'application/json',
        },
      }),
    }
  )
}

async function generateWithGemini(apiKey: string, preferredModel: string, prompt: string): Promise<string> {
  const trimmedKey = apiKey.trim()
  if (!trimmedKey) {
    throw new Error('Masukkan Google Gemini API Key gratis terlebih dahulu (dari aistudio.google.com/apikey).')
  }

  const candidates = Array.from(
    new Set([
      preferredModel.trim() || 'gemini-2.5-flash',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash',
    ])
  )

  let lastErr = 'Gagal menghubungi Google Gemini API.'
  for (const model of candidates) {
    const res = await callGeminiModel(trimmedKey, model, prompt)
    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      }
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text
      if (text) return text
    }
    const errText = await res.text().catch(() => '')
    if (res.status === 401 || res.status === 403) {
      throw new Error('API Key Google Gemini tidak valid atau belum aktif. Periksa kembali key Anda.')
    }
    lastErr = `Gemini (${model}) HTTP ${res.status}: ${errText.slice(0, 140)}`
    // Only try fallback model on 404 / model not found / 429 rate limit
    if (res.status !== 404 && res.status !== 400 && res.status !== 429) {
      break
    }
  }

  // Dynamic auto-discovery of latest available Gemini Flash model
  const discovered = await discoverGeminiFlashModel(trimmedKey)
  if (discovered && !candidates.includes(discovered)) {
    const res = await callGeminiModel(trimmedKey, discovered, prompt)
    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      }
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text
      if (text) return text
    }
  }

  throw new Error(lastErr)
}

async function generateWithOpenAICompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  prompt: string,
  providerLabel: string,
  extraHeaders?: Record<string, string>
): Promise<string> {
  const trimmedKey = apiKey.trim()
  if (!trimmedKey) {
    throw new Error(`Masukkan API Key ${providerLabel} terlebih dahulu.`)
  }

  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${trimmedKey}`,
      ...(extraHeaders || {}),
    },
    body: JSON.stringify({
      model: model.trim(),
      temperature: 0.9,
      messages: [
        {
          role: 'system',
          content:
            'Kamu adalah pembuat Listening FlashCard edukatif anak Bahasa Indonesia. Jawab HANYA dengan JSON Array valid.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    if (res.status === 401) {
      throw new Error(`API Key ${providerLabel} tidak valid.`)
    }
    throw new Error(`${providerLabel} gagal (HTTP ${res.status}): ${errText.slice(0, 150)}`)
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = data.choices?.[0]?.message?.content
  if (!content) {
    throw new Error(`${providerLabel} tidak mengembalikan teks respons.`)
  }
  return content
}

export async function generateFlashCardsWithAI(
  params: GenerateAIParams
): Promise<{ drafts: GeneratedCardDraft[]; providerUsed: string }> {
  const { settings, category, subtopic, level, count, existingCards } = params

  if (settings.provider === 'offline') {
    // Brief tactile delay so UI feedback feels crisp
    await new Promise((r) => setTimeout(r, 260))
    const drafts = generateOfflineSmartCards(category, level, count, subtopic, existingCards)
    return { drafts, providerUsed: 'Smart Generator Instan (Offline)' }
  }

  const prompt = buildPrompt(params)
  let rawText = ''
  let providerUsed = ''

  if (settings.provider === 'puter') {
    rawText = await generateWithPuter(prompt)
    providerUsed = 'Puter AI (Gratis)'
  } else if (settings.provider === 'pollinations') {
    rawText = await generateWithPollinations(prompt)
    providerUsed = 'Pollinations AI (Gratis)'
  } else if (settings.provider === 'gemini') {
    rawText = await generateWithGemini(settings.geminiApiKey, settings.geminiModel, prompt)
    providerUsed = 'Google Gemini (Gratis)'
  } else if (settings.provider === 'groq') {
    rawText = await generateWithOpenAICompatible(
      'https://api.groq.com/openai/v1/chat/completions',
      settings.groqApiKey,
      settings.groqModel || 'llama-3.3-70b-versatile',
      prompt,
      'Groq'
    )
    providerUsed = 'Groq AI'
  } else if (settings.provider === 'openrouter') {
    rawText = await generateWithOpenAICompatible(
      'https://openrouter.ai/api/v1/chat/completions',
      settings.openrouterApiKey,
      settings.openrouterModel || 'meta-llama/llama-3.3-70b-instruct:free',
      prompt,
      'OpenRouter',
      {
        'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'http://localhost',
        'X-Title': 'Listening FlashCard',
      }
    )
    providerUsed = 'OpenRouter (:free)'
  }

  const drafts = parseAICardsFromText(rawText, level, subtopic || category.name, existingCards)
  return { drafts, providerUsed }
}
