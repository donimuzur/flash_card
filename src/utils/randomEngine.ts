import type { Category, DifficultyLevel, FlashCard, GeneratedCardDraft } from '../types/flashcard'

/**
 * Fisher-Yates unbiased shuffle
 */
export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * Pick next card using shuffle-without-replacement so questions stay random
 * and never repeat until the whole active pool has been completed.
 */
export function buildNonRepeatingDeck(
  pool: FlashCard[],
  seenIds: Set<string>,
  lastCardId?: string
): { deck: FlashCard[]; didResetCycle: boolean } {
  if (pool.length === 0) return { deck: [], didResetCycle: false }

  const unseen = pool.filter((c) => !seenIds.has(c.id))
  let didResetCycle = false
  let selected = unseen.length > 0 ? shuffleArray(unseen) : shuffleArray(pool)

  if (unseen.length === 0) {
    didResetCycle = true
  }

  // Prevent immediate back-to-back repeat across cycle boundaries
  if (lastCardId && selected.length > 1 && selected[0].id === lastCardId) {
    const swapIndex = 1 + Math.floor(Math.random() * (selected.length - 1))
    ;[selected[0], selected[swapIndex]] = [selected[swapIndex], selected[0]]
  }

  return { deck: selected, didResetCycle }
}

export function generateNextCardCode(category: Category, existingCards: FlashCard[]): string {
  const prefix = category.codePrefix.toUpperCase()
  let maxNum = 0
  for (const c of existingCards) {
    if (c.categoryId === category.id) {
      const match = c.code.match(/(\d+)$/)
      if (match) {
        const n = parseInt(match[1], 10)
        if (n > maxNum) maxNum = n
      }
    }
  }
  const next = maxNum + 1
  return `${prefix}${String(next).padStart(2, '0')}`
}

// =====================================================================
// Procedural Infinite Smart Generator (Indonesian, Natural, Non-Repeating)
// =====================================================================

const KID_NAMES = [
  'Budi', 'Siti', 'Raka', 'Nina', 'Dito', 'Lani', 'Arka', 'Naya',
  'Rudi', 'Mila', 'Dafa', 'Caca', 'Bimo', 'Tari', 'Farel', 'Salsa',
  'Riko', 'Zaki', 'Kiki', 'Reno', 'Gilang', 'Fina', 'Edo', 'Dira',
]

const FAMILY = ['Ayah', 'Ibu', 'Kakak', 'Adik', 'Nenek', 'Kakek', 'Paman', 'Bibi']

const FRUITS = [
  { name: 'apel', unit: 'buah' },
  { name: 'jeruk', unit: 'buah' },
  { name: 'mangga', unit: 'buah' },
  { name: 'pisang', unit: 'buah' },
  { name: 'stroberi', unit: 'buah' },
  { name: 'anggur', unit: 'butir' },
  { name: 'donat', unit: 'potong' },
  { name: 'kue cokelat', unit: 'potong' },
  { name: 'roti keju', unit: 'potong' },
  { name: 'permen', unit: 'butir' },
]

const TOYS_AND_ITEMS = [
  { name: 'kelereng', unit: 'butir', place: 'dalam toples' },
  { name: 'balon', unit: 'buah', place: 'taman' },
  { name: 'mobil mainan', unit: 'buah', place: 'kotak mainan' },
  { name: 'pensil warna', unit: 'batang', place: 'tempat pensil' },
  { name: 'buku cerita', unit: 'buah', place: 'rak buku' },
  { name: 'stiker bintang', unit: 'lembar', place: 'meja belajar' },
  { name: 'kue kering', unit: 'keping', place: 'toples kaca' },
  { name: 'ikan hias', unit: 'ekor', place: 'akuarium' },
  { name: 'burung pipit', unit: 'ekor', place: 'dahan pohon' },
]

const COLORS = ['merah', 'biru', 'kuning', 'hijau', 'putih', 'oranye', 'ungu', 'merah muda']

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

const ITEM_GROUPS = [
  {
    groupLabel: 'alat tulis',
    members: ['pensil', 'penghapus', 'penggaris', 'rautan', 'buku tulis', 'spidol'],
    outsiders: ['sepotong roti', 'sepatu olahraga', 'sendok makan', 'bantal tidur', 'sabun mandi'],
  },
  {
    groupLabel: 'buah-buahan',
    members: ['apel', 'mangga', 'pisang', 'jeruk', 'semangka', 'pepaya'],
    outsiders: ['sebuah piring', 'bantal guling', 'sikat gigi', 'payung lipat', 'topi sekolah'],
  },
  {
    groupLabel: 'hewan',
    members: ['kucing', 'kelinci', 'gajah', 'jerapah', 'kura-kura', 'bebek'],
    outsiders: ['sepeda mini', 'kursi kayu', 'botol minum', 'lemari baju', 'jam dinding'],
  },
  {
    groupLabel: 'kendaraan',
    members: ['mobil', 'sepeda', 'bus', 'kereta api', 'kapal laut', 'pesawat'],
    outsiders: ['meja makan', 'kipas angin', 'boneka beruang', 'handuk mandi', 'panci dapur'],
  },
  {
    groupLabel: 'pakaian',
    members: ['baju kaus', 'celana panjang', 'jaket hangat', 'rok merah', 'kemeja'],
    outsiders: ['bola basket', 'gelas kaca', 'buku gambar', 'gunting kertas', 'sisir rambut'],
  },
  {
    groupLabel: 'alat makan',
    members: ['sendok', 'garpu', 'piring', 'mangkuk', 'gelas'],
    outsiders: ['pensil warna', 'bola sepak', 'sandal jepit', 'selimut tebal', 'tas sekolah'],
  },
]

const OPPOSITES = [
  { a: 'panas', b: 'dingin', ctx: 'Air teh baru diseduh terasa panas, sedangkan es batu terasa sebaliknya.' },
  { a: 'besar', b: 'kecil', ctx: 'Gajah memiliki tubuh yang sangat besar, sedangkan semut bertubuh sebaliknya.' },
  { a: 'cepat', b: 'lambat', ctx: 'Kelinci berlari sangat cepat, sedangkan kura-kura berjalan sebaliknya.' },
  { a: 'tinggi', b: 'pendek', ctx: 'Jerapah berleher sangat tinggi, sedangkan ayam bertubuh sebaliknya.' },
  { a: 'terang', b: 'gelap', ctx: 'Siang hari langit tampak terang, sedangkan saat lampu padam kamar menjadi sebaliknya.' },
  { a: 'berat', b: 'ringan', ctx: 'Batu besar terasa sangat berat saat diangkat, sedangkan kapas terasa sebaliknya.' },
  { a: 'bersih', b: 'kotor', ctx: 'Setelah dicuci dengan sabun, baju menjadi bersih, bukan lagi seperti sebelumnya.' },
  { a: 'panjang', b: 'pendek', ctx: 'Penggaris kayu itu sangat panjang, sedangkan pensil yang sering diraut menjadi sebaliknya.' },
  { a: 'penuh', b: 'kosong', ctx: 'Botol air yang baru diisi terasa penuh, lalu setelah diminum habis menjadi sebaliknya.' },
  { a: 'keras', b: 'lembut', ctx: 'Batu di halaman terasa keras, sedangkan bantal kapas terasa sebaliknya.' },
]

const CHOICE_SCENARIOS = [
  {
    subtopic: 'Pilihan Tepat',
    statement: 'Hujan turun deras sehingga {name} harus bermain di dalam kamar yang sempit.',
    question: 'Lebih cocok menyusun puzzle atau bermain layang-layang?',
    answer: 'Menyusun puzzle.',
  },
  {
    subtopic: 'Pilihan Tepat',
    statement: 'Cuaca siang hari sangat terik saat {name} berjalan kaki pulang sekolah.',
    question: 'Lebih tepat memakai topi atau membawa selimut?',
    answer: 'Memakai topi.',
  },
  {
    subtopic: 'Pilihan Tepat',
    statement: '{name} ingin memotong kertas origami untuk membuat bentuk perahu.',
    question: 'Alat apa yang lebih tepat dipakai: gunting atau penghapus?',
    answer: 'Gunting.',
  },
  {
    subtopic: 'Pilihan Tepat',
    statement: 'Air minum {name} tidak sengaja tumpah di atas lantai ruang tamu.',
    question: 'Lebih cocok mengambil kain lap atau buku cerita?',
    answer: 'Mengambil kain lap.',
  },
  {
    subtopic: 'Sebab Akibat',
    statement: '{name} lupa menyiram bunga mawar di pot selama satu minggu penuh.',
    question: 'Apa yang kemungkinan terjadi pada bunga mawar tersebut?',
    answer: 'Bunga mawar akan layu.',
  },
  {
    subtopic: 'Urutan Kegiatan',
    statement: '{name} baru selesai bermain pasir di taman dan tangannya penuh debu.',
    question: 'Apa yang sebaiknya dilakukan {name} sebelum makan camilan?',
    answer: 'Mencuci tangan pakai sabun.',
  },
]

const SCIENCE_FACTS = [
  {
    subtopic: 'Hewan & Habitat',
    statement: 'Lumba-lumba berenang bebas di lautan luas dan bernapas dengan paru-paru.',
    question: 'Di mana tempat hidup lumba-lumba: di laut atau di hutan?',
    answer: 'Di laut.',
    level: 1 as DifficultyLevel,
  },
  {
    subtopic: 'Bagian Tubuh',
    statement: 'Saat bel sekolah berbunyi nyaring, {name} segera masuk ke dalam kelas.',
    question: 'Bagian tubuh mana yang digunakan {name} untuk mendengar bunyi bel?',
    answer: 'Telinga.',
    level: 1 as DifficultyLevel,
  },
  {
    subtopic: 'Makanan Hewan',
    statement: 'Panda adalah hewan lucu berbulu hitam putih yang gemar mengunyah batang bambu.',
    question: 'Apa makanan kesukaan panda?',
    answer: 'Bambu.',
    level: 1 as DifficultyLevel,
  },
  {
    subtopic: 'Cuaca & Alam',
    statement: 'Saat musim hujan, air jatuh dari awan yang gelap di langit menuju bumi.',
    question: 'Dari manakah air hujan turun?',
    answer: 'Dari awan di langit.',
    level: 1 as DifficultyLevel,
  },
  {
    subtopic: 'Sifat Benda',
    statement: 'Cokelat batangan yang diletakkan di dekat kompor hangat lama-lama berubah lembek dan cair.',
    question: 'Mengapa cokelat tersebut bisa mencair?',
    answer: 'Karena terkena panas.',
    level: 2 as DifficultyLevel,
  },
  {
    subtopic: 'Daur Air',
    statement: 'Pakaian basah yang dijemur {family} di halaman rumah menjadi kering saat sore hari.',
    question: 'Benda langit apa yang membantu mengeringkan jemuran?',
    answer: 'Matahari.',
    level: 2 as DifficultyLevel,
  },
  {
    subtopic: 'Hewan Malam',
    statement: 'Burung hantu tidur di siang hari dan aktif mencari makan saat langit gelap.',
    question: 'Kapan waktu burung hantu beraktivitas mencari makan?',
    answer: 'Pada malam hari.',
    level: 2 as DifficultyLevel,
  },
  {
    subtopic: 'Tumbuhan',
    statement: 'Daun hijau pada tumbuhan membantu membuat makanan sendiri dengan bantuan sinar matahari.',
    question: 'Bagian tumbuhan mana yang berperan membuat makanan dengan sinar matahari?',
    answer: 'Daun.',
    level: 3 as DifficultyLevel,
  },
]

const SOCIAL_SCENARIOS = [
  {
    subtopic: 'Sopan Santun',
    statement: '{name} ingin lewat di depan {family} yang sedang duduk berbincang di teras.',
    question: 'Kata sopan apa yang sebaiknya diucapkan {name} sambil membungkuk sedikit?',
    answer: 'Permisi.',
    level: 1 as DifficultyLevel,
  },
  {
    subtopic: 'Empati & Berbagi',
    statement: 'Teman sebangku {name} lupa membawa pensil saat pelajaran menggambar.',
    question: 'Apa sikap baik yang bisa dilakukan {name} jika punya dua pensil?',
    answer: 'Meminjamkan satu pensil kepada temannya.',
    level: 1 as DifficultyLevel,
  },
  {
    subtopic: 'Tanggung Jawab',
    statement: '{name} baru saja selesai membaca tiga buku cerita di ruang tamu.',
    question: 'Apa yang sebaiknya dilakukan pada buku-buku tersebut setelah selesai dibaca?',
    answer: 'Merapikan kembali ke rak buku.',
    level: 1 as DifficultyLevel,
  },
  {
    subtopic: 'Mengenal Emosi',
    statement: '{name} berhasil menyelesaikan gambar pemandangan dan mendapat pujian dari Ibu Guru.',
    question: 'Perasaan apa yang dirasakan {name} saat itu?',
    answer: 'Senang dan bangga.',
    level: 2 as DifficultyLevel,
  },
  {
    subtopic: 'Keselamatan Diri',
    statement: 'Saat bermain di taman, seseorang yang tidak dikenal mengajak {name} naik ke mobilnya dengan iming-iming permen.',
    question: 'Apa yang harus dilakukan {name}?',
    answer: 'Menolak dengan tegas dan segera lari ke dekat orang tua.',
    level: 2 as DifficultyLevel,
  },
  {
    subtopic: 'Kejujuran',
    statement: '{name} menemukan sebuah penghapus lucu tergeletak di lantai kelas yang bukan miliknya.',
    question: 'Apa sikap jujur yang sebaiknya dilakukan {name}?',
    answer: 'Menyerahkannya ke guru atau menanyakan siapa pemiliknya.',
    level: 3 as DifficultyLevel,
  },
]

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function pickDistinct<T>(arr: T[], count: number): T[] {
  return shuffleArray(arr).slice(0, count)
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function makeMathCard(level: DifficultyLevel): Omit<GeneratedCardDraft, 'tempId' | 'selected'> {
  const name = pick(KID_NAMES)
  const family = pick(FAMILY)
  const variant = randInt(1, 6)

  if (variant === 1) {
    // Pengurangan
    const total = level === 1 ? randInt(4, 9) : level === 2 ? randInt(10, 18) : randInt(20, 45)
    const taken = level === 1 ? randInt(1, total - 1) : level === 2 ? randInt(3, total - 2) : randInt(6, total - 5)
    const fruit = pick(FRUITS)
    const left = total - taken
    return {
      subtopic: 'Pengurangan',
      level,
      statement: `Di piring ada ${total} ${fruit.unit} ${fruit.name}, lalu dimakan ${family} ${taken} ${fruit.unit}.`,
      question: `Berapa sisa ${fruit.name} yang masih ada di piring?`,
      answer: `${left} ${fruit.unit} ${fruit.name}.`,
    }
  }

  if (variant === 2) {
    // Penjumlahan
    const a = level === 1 ? randInt(2, 6) : level === 2 ? randInt(6, 12) : randInt(12, 25)
    const b = level === 1 ? randInt(1, 5) : level === 2 ? randInt(4, 10) : randInt(8, 20)
    const item = pick(TOYS_AND_ITEMS)
    const sum = a + b
    return {
      subtopic: 'Penjumlahan',
      level,
      statement: `${name} punya ${a} ${item.unit} ${item.name} di ${item.place}, lalu ${family} memberinya lagi ${b} ${item.unit}.`,
      question: `Berapa jumlah semua ${item.name} milik ${name} sekarang?`,
      answer: `${sum} ${item.unit} ${item.name}.`,
    }
  }

  if (variant === 3) {
    // Lebih Banyak / Lebih Sedikit
    const [c1, c2] = pickDistinct(COLORS, 2)
    const n1 = level === 1 ? randInt(3, 9) : randInt(10, 25)
    let n2 = level === 1 ? randInt(2, 9) : randInt(10, 25)
    if (n2 === n1) n2 = n1 + 2
    const askMore = Math.random() > 0.5
    const winner = askMore ? (n1 > n2 ? c1 : c2) : (n1 < n2 ? c1 : c2)
    const obj = pick(['bunga', 'balon', 'kelereng', 'bendera', 'pita'])
    return {
      subtopic: askMore ? 'Lebih Banyak' : 'Lebih Sedikit',
      level,
      statement: `Di halaman ada ${n1} ${obj} warna ${c1} dan ${n2} ${obj} warna ${c2}.`,
      question: `${obj[0].toUpperCase() + obj.slice(1)} warna apa yang jumlahnya ${askMore ? 'lebih banyak' : 'lebih sedikit'}?`,
      answer: `Warna ${winner}.`,
    }
  }

  if (variant === 4) {
    // Pola Angka / Urutan
    if (level === 1) {
      const start = randInt(1, 6)
      return {
        subtopic: 'Urutan Angka',
        level,
        statement: `${name} menghitung langkah kakinya secara berurutan: ${start}, ${start + 1}, ${start + 2}, ${start + 3}.`,
        question: `Angka berapa yang disebut ${name} tepat setelah ${start + 3}?`,
        answer: `Angka ${start + 4}.`,
      }
    }
    const step = level === 2 ? pick([2, 5]) : pick([3, 4, 5, 10])
    const start = step * randInt(1, 3)
    const seq = [start, start + step, start + step * 2, start + step * 3]
    return {
      subtopic: 'Pola Bilangan',
      level,
      statement: `Di papan tulis ada barisan angka berpola: ${seq.join(', ')}.`,
      question: 'Angka berapa yang seharusnya muncul berikutnya?',
      answer: `Angka ${start + step * 4}.`,
    }
  }

  if (variant === 5) {
    // Berbagi Sama Rata / Perkalian
    if (level === 1) {
      const pairs = randInt(2, 4)
      return {
        subtopic: 'Pasangan Benda',
        level,
        statement: `Di depan pintu ada ${pairs} pasang sepatu milik keluarga ${name}.`,
        question: 'Berapa jumlah seluruh buah sepatu tersebut?',
        answer: `${pairs * 2} buah sepatu.`,
      }
    }
    const kids = level === 2 ? pick([2, 3]) : pick([3, 4, 5])
    const each = level === 2 ? randInt(2, 4) : randInt(3, 6)
    const total = kids * each
    const fruit = pick(FRUITS)
    return {
      subtopic: 'Berbagi Sama Rata',
      level,
      statement: `${family} punya ${total} ${fruit.unit} ${fruit.name} yang dibagikan sama rata kepada ${kids} anak.`,
      question: `Berapa ${fruit.name} yang diterima masing-masing anak?`,
      answer: `${each} ${fruit.unit} ${fruit.name}.`,
    }
  }

  // Waktu / Hari
  const startDayIdx = randInt(0, 6)
  const offset = level === 1 ? randInt(1, 2) : randInt(2, 4)
  const targetDay = DAYS[(startDayIdx + offset) % 7]
  return {
    subtopic: 'Hari & Waktu',
    level,
    statement: `Hari ini adalah hari ${DAYS[startDayIdx]}. Sebanyak ${offset} hari lagi ${name} akan berkunjung ke rumah ${family}.`,
    question: `Hari apa ${name} akan berkunjung ke rumah ${family}?`,
    answer: `Hari ${targetDay}.`,
  }
}

function makeNalarCard(level: DifficultyLevel): Omit<GeneratedCardDraft, 'tempId' | 'selected'> {
  const name = pick(KID_NAMES)
  const variant = randInt(1, 3)

  if (variant === 1) {
    const grp = pick(ITEM_GROUPS)
    const chosen = pickDistinct(grp.members, 3)
    const outsider = pick(grp.outsiders)
    const mixed = shuffleArray([...chosen, outsider])
    return {
      subtopic: 'Kelompok Benda',
      level,
      statement: `Di depan ${name} ada ${mixed[0]}, ${mixed[1]}, ${mixed[2]}, dan ${mixed[3]}.`,
      question: `Benda mana yang bukan termasuk ${grp.groupLabel}?`,
      answer: `${outsider[0].toUpperCase() + outsider.slice(1)}.`,
    }
  }

  if (variant === 2) {
    const sc = pick(CHOICE_SCENARIOS)
    return {
      subtopic: sc.subtopic,
      level,
      statement: sc.statement.replaceAll('{name}', name),
      question: sc.question.replaceAll('{name}', name),
      answer: sc.answer,
    }
  }

  // Perbandingan urutan 3 anak
  const [n1, n2, n3] = pickDistinct(KID_NAMES, 3)
  const trait = pick([
    { comp: 'lebih tinggi', maxQ: 'paling tinggi', minQ: 'paling pendek' },
    { comp: 'berlari lebih cepat', maxQ: 'paling cepat', minQ: 'paling lambat' },
    { comp: 'memiliki pita lebih panjang', maxQ: 'paling panjang pitanya', minQ: 'paling pendek pitanya' },
  ])
  const askMin = Math.random() > 0.5
  return {
    subtopic: 'Logika Perbandingan',
    level: level === 1 ? 2 : level,
    statement: `${n1} ${trait.comp} daripada ${n2}, dan ${n2} ${trait.comp} daripada ${n3}.`,
    question: `Di antara mereka bertiga, siapa yang ${askMin ? trait.minQ : trait.maxQ}?`,
    answer: `${askMin ? n3 : n1}.`,
  }
}

function makeKomunikasiCard(level: DifficultyLevel): Omit<GeneratedCardDraft, 'tempId' | 'selected'> {
  const name = pick(KID_NAMES)
  const family = pick(FAMILY)
  const variant = randInt(1, 3)

  if (variant === 1) {
    const opp = pick(OPPOSITES)
    return {
      subtopic: 'Lawan Kata',
      level,
      statement: opp.ctx,
      question: `Apa lawan kata dari "${opp.a}"?`,
      answer: `${opp.b[0].toUpperCase() + opp.b.slice(1)}.`,
    }
  }

  if (variant === 2) {
    const [c1, c2] = pickDistinct(COLORS, 2)
    const place = pick(['taman kota', 'pasar pagi', 'kebun binatang', 'perpustakaan', 'pantai'])
    const item = pick(['topi', 'tas', 'sepatu', 'jaket', 'botol minum'])
    const askPlace = Math.random() > 0.5
    return {
      subtopic: 'Menyimak Detail',
      level,
      statement: `Pagi ini ${name} pergi ke ${place} bersama ${family} memakai ${item} warna ${c1} dan membawa payung warna ${c2}.`,
      question: askPlace
        ? `Ke mana ${name} pergi bersama ${family}?`
        : `Apa warna ${item} yang dipakai ${name}?`,
      answer: askPlace ? `Ke ${place}.` : `Warna ${c1}.`,
    }
  }

  const timeWord = pick(['pagi hari', 'sore hari', 'hari Minggu', 'sebelum tidur'])
  const act1 = pick(['menyikat gigi', 'merapikan tempat tidur', 'mencuci tangan', 'memakai sepatu'])
  const act2 = pick(['minum susu hangat', 'membaca buku cerita', 'sarapan roti', 'menyiram tanaman'])
  return {
    subtopic: 'Menyimak Urutan',
    level,
    statement: `Pada ${timeWord}, ${name} melakukan ${act1} terlebih dahulu, lalu dilanjutkan dengan ${act2}.`,
    question: `Apa yang dilakukan ${name} setelah ${act1}?`,
    answer: `${act2[0].toUpperCase() + act2.slice(1)}.`,
  }
}

export function generateOfflineSmartCards(
  category: Category,
  level: DifficultyLevel,
  count: number,
  subtopicHint: string,
  existingCards: FlashCard[]
): GeneratedCardDraft[] {
  const existingSet = new Set(
    existingCards.map((c) => `${c.statement.toLowerCase().trim()}|${c.question.toLowerCase().trim()}`)
  )
  const results: GeneratedCardDraft[] = []
  let attempts = 0
  const maxAttempts = count * 12

  while (results.length < count && attempts < maxAttempts) {
    attempts++
    let draft: Omit<GeneratedCardDraft, 'tempId' | 'selected'>

    const catKey = category.id.toLowerCase()
    const nameKey = category.name.toLowerCase()

    if (catKey === 'matematika' || nameKey.includes('matematika') || nameKey.includes('hitung')) {
      draft = makeMathCard(level)
    } else if (catKey === 'nalar' || nameKey.includes('nalar') || nameKey.includes('logika')) {
      draft = makeNalarCard(level)
    } else if (catKey === 'komunikasi' || nameKey.includes('komunikasi') || nameKey.includes('bahasa')) {
      draft = makeKomunikasiCard(level)
    } else if (catKey === 'sains' || nameKey.includes('sains') || nameKey.includes('alam') || nameKey.includes('ipa')) {
      const f = pick(SCIENCE_FACTS)
      const name = pick(KID_NAMES)
      const family = pick(FAMILY)
      draft = {
        subtopic: subtopicHint.trim() || f.subtopic,
        level,
        statement: f.statement.replaceAll('{name}', name).replaceAll('{family}', family),
        question: f.question.replaceAll('{name}', name).replaceAll('{family}', family),
        answer: f.answer,
      }
    } else if (catKey === 'sosial' || nameKey.includes('sosial') || nameKey.includes('adab')) {
      const s = pick(SOCIAL_SCENARIOS)
      const name = pick(KID_NAMES)
      const family = pick(FAMILY)
      draft = {
        subtopic: subtopicHint.trim() || s.subtopic,
        level,
        statement: s.statement.replaceAll('{name}', name).replaceAll('{family}', family),
        question: s.question.replaceAll('{name}', name).replaceAll('{family}', family),
        answer: s.answer,
      }
    } else {
      // Mixed generator for custom categories
      const generators = [makeMathCard, makeNalarCard, makeKomunikasiCard]
      draft = pick(generators)(level)
      if (subtopicHint.trim()) {
        draft.subtopic = subtopicHint.trim()
      }
    }

    if (subtopicHint.trim() && draft.subtopic !== subtopicHint.trim()) {
      // Keep user's custom subtopic label when specified
      draft.subtopic = subtopicHint.trim()
    }

    const sig = `${draft.statement.toLowerCase().trim()}|${draft.question.toLowerCase().trim()}`
    if (!existingSet.has(sig)) {
      existingSet.add(sig)
      results.push({
        ...draft,
        tempId: `offline-${Date.now()}-${results.length}-${Math.random().toString(36).slice(2, 6)}`,
        selected: true,
      })
    }
  }

  return results
}

/**
 * Create a single live procedural bonus card for "Variasi Acak Tanpa Batas" mode
 */
export function createDynamicVariationCard(
  categories: Category[],
  selectedCategoryId: string,
  selectedLevel: DifficultyLevel | 'all',
  existingCards: FlashCard[]
): FlashCard | null {
  const targetCat =
    selectedCategoryId === 'all'
      ? pick(categories)
      : categories.find((c) => c.id === selectedCategoryId)

  if (!targetCat) return null
  const lvl: DifficultyLevel = selectedLevel === 'all' ? pick([1, 2, 3]) : selectedLevel
  const drafts = generateOfflineSmartCards(targetCat, lvl, 1, '', existingCards)
  if (drafts.length === 0) return null

  const d = drafts[0]
  return {
    id: `dyn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    categoryId: targetCat.id,
    subtopic: d.subtopic,
    code: `${targetCat.codePrefix.toUpperCase()}✦`,
    level: d.level,
    statement: d.statement,
    question: d.question,
    answer: d.answer,
    source: 'dynamic',
    createdAt: Date.now(),
  }
}
