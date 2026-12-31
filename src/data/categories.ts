import type { Category, ColorKey, ColorTheme } from '../types/flashcard'

export const COLOR_THEMES: Record<ColorKey, ColorTheme> = {
  green: {
    key: 'green',
    label: 'Hijau Apel',
    frame: '#8CC63F',
    frameDark: '#6FA32B',
    divider: '#BFE28F',
    pillBg: '#8CC63F',
    softBg: '#F1F9E6',
    softText: '#4D7717',
    ring: '#8CC63F',
  },
  amber: {
    key: 'amber',
    label: 'Kuning Madu',
    frame: '#F5AE3D',
    frameDark: '#D98C1A',
    divider: '#FAD28E',
    pillBg: '#F5AE3D',
    softBg: '#FEF6E7',
    softText: '#9A5B09',
    ring: '#F5AE3D',
  },
  blue: {
    key: 'blue',
    label: 'Biru Langit',
    frame: '#49A6E8',
    frameDark: '#2684C9',
    divider: '#A4D4F6',
    pillBg: '#49A6E8',
    softBg: '#EAF5FD',
    softText: '#1A5F94',
    ring: '#49A6E8',
  },
  purple: {
    key: 'purple',
    label: 'Ungu Lavender',
    frame: '#8E6CE8',
    frameDark: '#6F49D1',
    divider: '#C7B6F5',
    pillBg: '#8E6CE8',
    softBg: '#F3EFFD',
    softText: '#5332A8',
    ring: '#8E6CE8',
  },
  teal: {
    key: 'teal',
    label: 'Toska Segar',
    frame: '#2BB3A3',
    frameDark: '#1C8E80',
    divider: '#92DDD4',
    pillBg: '#2BB3A3',
    softBg: '#E9F8F6',
    softText: '#136B60',
    ring: '#2BB3A3',
  },
  rose: {
    key: 'rose',
    label: 'Merah Muda',
    frame: '#EC6B8B',
    frameDark: '#D14669',
    divider: '#F6B4C4',
    pillBg: '#EC6B8B',
    softBg: '#FDEEF2',
    softText: '#9E2A48',
    ring: '#EC6B8B',
  },
  indigo: {
    key: 'indigo',
    label: 'Biru Nila',
    frame: '#5C74E6',
    frameDark: '#3E56CC',
    divider: '#B0BDF4',
    pillBg: '#5C74E6',
    softBg: '#EEF1FD',
    softText: '#2F43A3',
    ring: '#5C74E6',
  },
  coral: {
    key: 'coral',
    label: 'Oranye Koral',
    frame: '#F27D52',
    frameDark: '#D65B2F',
    divider: '#F9BEAA',
    pillBg: '#F27D52',
    softBg: '#FEF0EB',
    softText: '#A83F1A',
    ring: '#F27D52',
  },
}

export const COLOR_OPTIONS: ColorTheme[] = Object.values(COLOR_THEMES)

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'matematika',
    name: 'Matematika',
    codePrefix: 'MT',
    color: 'green',
    icon: '🔢',
    description: 'Berhitung cerita, pengurangan, penjumlahan, perbandingan, pola, dan waktu.',
  },
  {
    id: 'nalar',
    name: 'Nalar',
    codePrefix: 'N',
    color: 'amber',
    icon: '🧠',
    description: 'Logika sehari-hari, kelompok benda, sebab-akibat, dan pilihan tepat.',
  },
  {
    id: 'komunikasi',
    name: 'Komunikasi',
    codePrefix: 'K',
    color: 'blue',
    icon: '💬',
    description: 'Menyimak detail cerita, kosakata, lawan kata, dan pemahaman kalimat.',
  },
  {
    id: 'sains',
    name: 'Sains & Alam',
    codePrefix: 'SN',
    color: 'purple',
    icon: '🌿',
    description: 'Hewan, tumbuhan, cuaca, anggota tubuh, dan pengetahuan umum anak.',
  },
  {
    id: 'sosial',
    name: 'Sosial & Adab',
    codePrefix: 'SA',
    color: 'teal',
    icon: '🤝',
    description: 'Empati, sopan santun, kebiasaan baik, emosi, dan keselamatan diri.',
  },
]

export const LEVEL_LABELS: Record<1 | 2 | 3, { title: string; subtitle: string }> = {
  1: { title: 'Level 1', subtitle: 'Pra-SD / TK (4–6 th)' },
  2: { title: 'Level 2', subtitle: 'SD Awal (6–8 th)' },
  3: { title: 'Level 3', subtitle: 'SD Lanjut (8–10 th)' },
}

export function getColorTheme(colorKey: ColorKey): ColorTheme {
  return COLOR_THEMES[colorKey] ?? COLOR_THEMES.green
}
