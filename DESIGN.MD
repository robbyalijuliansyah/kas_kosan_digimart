# Design System & UI/UX Specification — `design_kas`

## 1. Filosofi Visual (`design_kas` Aesthetic)
Desain mengadopsi gaya visual pada referensi `design_kas.webp`: **Clean Fintech Bento Dashboard**.
- **Karakter Utama:** Permukaan kartu putih bersih di atas kanvas abu-abu lembut (*cool alabaster*), sudut membulat besar, pemisahan hierarki melalui perbedaan elevasi halus dan sub-kartu berlatar abu-abu muda, serta kombinasi aksen **Royal Violet** (pemasukan/lunas/aksi utama) dan **Soft Peach-Coral** (pengeluaran/peringatan/perbandingan).
- **Anti-Slop Commitment:** Menghindari tampilan template generik, efek neon gelap berlebihan, tabel kaku penuh garis hitam, maupun teks placeholder berbahasa Inggris.

## 2. Sistem Warna (Color Tokens)

### A. Latar & Permukaan (Surfaces)
- `--bg-canvas`: `#F5F6FA` — Latar belakang utama halaman.
- `--bg-card`: `#FFFFFF` — Latar belakang setiap kartu bento utama.
- `--bg-subcard`: `#F7F8FC` — Latar sub-kartu metrik di bagian bawah kartu, field input, dan tombol ikon sekunder.
- `--border-subtle`: `#ECEEF5` — Garis batas kartu tipis (`1px solid`).

### B. Aksen Utama & Visualisasi Data
- `--brand-violet`: `#5B46E8` — Tombol aksi utama (*Catat Transaksi*, *Simpan*), status **Lunas**, gelombang grafik pemasukan, dan indikator aktif.
- `--brand-violet-hover`: `#4935D4` — State hover tombol utama.
- `--brand-lavender`: `#9B8CF2` — Gelombang grafik sekunder, status **Cicil**, dan elemen pendukung.
- `--accent-peach`: `#F6A68D` — Indikator **Pengeluaran**, gelombang perbandingan, dan status **Belum Bayar**.
- `--accent-peach-soft`: `#FDECE6` — Latar badge status belum lunas/pengeluaran.
- `--accent-obsidian`: `#1A1B25` — Segmen utama grafik donut dan angka KPI utama.

### C. Kartu Saldo Utama (Hero Gradient Card)
Mengadaptasi gaya kartu gradien pada widget *Investment* di `design_kas.webp`:
- **Background Gradient:** `linear-gradient(135deg, #4E38D6 0%, #7C65F0 55%, #F2A994 100%)`
- **Teks & Aksen:** `#FFFFFF` dengan badge kaca semi-transparan (`background: rgba(255, 255, 255, 0.18)`, `backdrop-filter: blur(8px)`).

### D. Warna Teks
- `--text-primary`: `#181926` — Judul kartu, nominal Rupiah utama, nama penghuni.
- `--text-secondary`: `#6E7187` — Label metrik, subjudul, keterangan transaksi.
- `--text-muted`: `#9CA0B5` — Label sumbu grafik, tanggal, teks bantuan.

## 3. Tipografi & Format Angka
- **Font Family:** `'Plus Jakarta Sans', 'Inter', sans-serif`.
- **Aturan Angka (`tabular-nums`):** Wajib menerapkan `font-variant-numeric: tabular-nums` pada seluruh nominal uang, persentase, dan tanggal agar deretan angka sejajar vertikal.
- **Skala Tipografi:**
  - *Hero Saldo Utama:* `30px` (Desktop) / `24px` (Mobile), `font-weight: 700`, `letter-spacing: -0.02em`.
  - *Judul Kartu Bento:* `16px`, `font-weight: 600`, `color: #181926`.
  - *Sub-KPI Nominal:* `18px`, `font-weight: 700`, `color: #181926`.
  - *Body & Tabel:* `14px`, `font-weight: 400/500`.
  - *Badge & Axis Label:* `11px–12px`, `font-weight: 500`.

## 4. Tata Letak Bento Grid & Responsivitas Multi-Device

### A. Desktop (`>= 1280px`)
Menggunakan CSS Grid 12 kolom dengan `max-width: 1440px`, margin tengah otomatis, dan jarak antar-kartu `gap: 20px`:
- **Baris 1 (Ringkasan & Arus Kas):**
  - Kolom 1–4: **Kartu Saldo Utama Kas Kosan** (Gradient Card + Progress Ring pelunasan bulan aktif + tombol filter bulan `Bulan 1`, `Bulan 2`, `Semua`).
  - Kolom 5–8: **Grafik Tren Arus Kas** (Layered Spline Area Chart Pemasukan vs Pengeluaran + 2 sub-kartu bawah: *Pemasukan Bulan Ini* dan *Pengeluaran Bulan Ini*).
  - Kolom 9–12: **Ringkasan Kategori & Aksi Cepat** (Grid 2x2 sub-kartu: *Target Inti*, *Terkumpul Inti*, *Kontribusi Non-Inti*, *Sisa Tagihan* + tombol utama `+ Catat Transaksi` untuk Bendahara).
- **Baris 2 (Kepatuhan Iuran & Proporsi Pengeluaran):**
  - Kolom 1–7: **Matriks & Status Iuran Penghuni** (Grid kotak warna per bulan seperti widget *Overview* di `design_kas.webp` + daftar anggota dengan badge status *Lunas* / *Custom* / *Belum Lunas*).
  - Kolom 8–12: **Distribusi Pengeluaran & Perbandingan Bulanan** (Donut Chart dengan label persentase mengambang + Pill Bar Chart bulanan).
- **Baris 3 (Riwayat Transaksi Lengkap):**
  - Kolom 1–12: **Jurnal Transaksi Kas Kosan** dengan pencarian, filter jenis/kategori, dan kontrol CRUD Bendahara.

### B. Tablet (`768px – 1279px`)
- Grid 2 kolom (`gap: 16px`). Kartu Saldo Utama dan Grafik Arus Kas berdampingan di atas; Matriks Iuran dan Tabel Transaksi melebar penuh (`col-span-2`) agar nyaman dibaca.

### C. Mobile (`360px – 767px`)
- Susunan vertikal 1 kolom (`gap: 14px`, padding samping `16px`).
- **Header Ringkas:** Logo + Badge Peran (`Pantau` / `Bendahara`) + tombol aksi cepat.
- **Filter Bulan Horizontal Scrollable:** Pill selector yang mudah digeser dengan ibu jari (`Semua`, `Bulan 1`, `Bulan 2`, dst.).
- **Adaptasi Tabel ke Kartu Mobile:** Pada layar `< 768px`, baris transaksi ditampilkan sebagai daftar kartu ringkas dengan ikon kategori di kiri, judul & tanggal di tengah, serta nominal berwarna (`#5B46E8` untuk masuk, `#E05A47` untuk keluar) dan menu aksi di kanan.
- **Floating Action Button (FAB) Bendahara:** Tombol bulat melayang `#5B46E8` di pojok kanan bawah (`+`) khusus saat login sebagai Bendahara agar input transaksi dari HP sangat cepat.

## 5. Spesifikasi Komponen UI (`design_kas` Signature)
- **Kartu Bento:** `border-radius: 22px`, `padding: 22px`, `background: #FFFFFF`, `border: 1px solid #ECEEF5`, `box-shadow: 0 10px 28px -10px rgba(24, 25, 38, 0.05)`.
- **Header Kartu:** Judul kartu di kiri + tombol ikon utilitas di kanan berukuran `32px × 32px`, `border-radius: 10px`, `background: #F5F6FA`, ikon berukuran `16px` warna `#6E7187`.
- **Sub-Kartu Metrik Bawah:** `border-radius: 16px`, `background: #F7F8FC`, `padding: 12px 14px`.
- **Badge Status Iuran (Pill):**
  - `Lunas`: `background: #5B46E8; color: #FFFFFF; border-radius: 9999px;`
  - `Non-Inti (Custom)`: `background: #ECE9FE; color: #5B46E8; border-radius: 9999px;`
  - `Cicil`: `background: #FEF3C7; color: #B45309; border-radius: 9999px;`
  - `Belum Bayar`: `background: #FDECE6; color: #C94A32; border-radius: 9999px;`
- **Modal & Drawer:** Menggunakan overlay backdrop `rgba(24, 25, 38, 0.4)` dengan `backdrop-filter: blur(4px)`, kartu modal `border-radius: 24px`, dan tombol simpan penuh `#5B46E8`.