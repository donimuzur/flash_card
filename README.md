# Listening FlashCard — Aplikasi Web Edukasi Anak + AI Gratis

Aplikasi web interaktif **Listening FlashCard** yang dirancang nyaman dipakai di **HP (Portrait & Landscape), Tablet, dan Laptop**. Orang tua cukup membacakan **Pernyataan** dan **Pertanyaan** dari kartu, sementara anak menyimak dan menjawab secara lisan.

## Fitur Utama

1. **Desain Kartu Khas Listening FlashCard**
   - Bingkai warna cerah sesuai kategori (Hijau *Matematika*, Kuning Madu *Nalar*, Biru Langit *Komunikasi*, Ungu *Sains & Alam*, Toska *Sosial & Adab*, plus warna pilihan untuk kategori buatan sendiri).
   - Header pil kategori + subtopik & kode level (`MT01 - Level 1`).
   - Tata letak 2 kolom (*Pernyataan* di kiri, *Pertanyaan* + pil *Jawaban* di kanan) pada HP Landscape, Tablet, dan Laptop — serta otomatis menumpuk rapi di HP Portrait.
   - Animasi **geser (swipe) kiri/kanan** seperti tumpukan kartu asli dengan kartu sebelahnya ikut mengintip saat digeser.

2. **Kategorisasi & Pengacakan Cerdas Anti-Bosan**
   - 76 kartu bawaan terkurasi dalam 5 kategori & 3 level (`Level 1` Pra-SD/TK, `Level 2` SD Awal, `Level 3` SD Lanjut).
   - **Shuffle tanpa pengulangan (Fisher-Yates)**: soal yang sudah muncul tidak akan diulang sampai seluruh kartu dalam filter selesai, dan progres tersimpan otomatis di browser (`localStorage`).
   - **Mode Variasi Acak Tanpa Batas**: menyelipkan variasi soal baru secara dinamis (angka, nama, benda, skenario berbeda) sehingga pertanyaan tidak selalu sama.
   - Bisa membuat kategori baru, menambah/edit/hapus kartu manual, serta **Ekspor / Impor JSON** untuk memindahkan deck antara Laptop, Tablet, dan HP.

3. **Generate Kartu dengan AI Gratis**
   - **Puter AI (Gratis — Tanpa API Key)**: langsung dipakai dari browser tanpa setup API key.
   - **Pollinations AI (Gratis — Tanpa Login & Tanpa Key)**: endpoint AI terbuka.
   - **Google Gemini (Gratis — Google AI Studio)**: super cerdas untuk Bahasa Indonesia, tanpa kartu kredit, dilengkapi auto-fallback model Flash.
   - **Groq AI & OpenRouter (`:free`)**: alternatif API gratis super cepat.
   - **Smart Generator Instan (100% Offline & Gratis)**: tetap bisa menghasilkan kartu variasi baru tanpa internet dan tanpa batas kuota.

4. **Fitur Suara & Mode Fokus**
   - **Bacakan Suara (`id-ID`)** memakai Web Speech API gratis bawaan browser.
   - **Efek suara "Ting!"** saat menekan tombol **Betul!** beserta penghitung skor & streak.
   - **Mode Layar Penuh / Fokus** & dukungan shortcut keyboard (`←`, `→`, `Enter`, `Spasi`, `H`, `F`, `R`).

## Cara Menjalankan

```bash
npm install
npm run dev
```

- **Buka di Laptop**: buka URL `http://localhost:5173` yang tampil di terminal.
- **Buka di HP / Tablet (1 Wi-Fi yang sama)**: gunakan URL `Network` (misal `http://192.168.x.x:5173`) yang otomatis tampil saat menjalankan `npm run dev` (sudah aktif `--host`). Putar HP ke posisi **Landscape** untuk tampilan penuh seperti kartu fisik!
- **Build Produksi** (siap deploy gratis ke GitHub Pages / Vercel / Netlify / Cloudflare Pages):

```bash
npm run build
```

## Deploy Gratis ke GitHub Pages

Proyek ini sudah dilengkapi workflow otomatis di `.github/workflows/deploy.yml` dan konfigurasi `base: './'` di `vite.config.ts`:

1. Buat repository baru di GitHub (misalnya `listening-flashcard`, pilih **Public**).
2. Push kode ini ke branch `main`.
3. Di repository GitHub, buka **Settings** → **Pages** → **Build and deployment** → **Source**, pilih **GitHub Actions**.
4. Tunggu ~1 menit hingga workflow selesai di tab **Actions**, lalu buka alamat website Anda di `https://<username-github>.github.io/<nama-repo>/` dari HP, Tablet, maupun Laptop!

