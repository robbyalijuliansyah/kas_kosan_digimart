# AGENTS.MD — Instruksi Implementasi untuk Google Antigravity IDE

Dokumen ini merupakan panduan teknis dan aturan eksekusi bagi AI Agent di Antigravity IDE saat membangun aplikasi **KasKosan** berdasarkan `PRD.MD`, `DESIGN.MD`, referensi visual `design_kas.webp`, dan sumber data `Kosan.xlsx`.

## 1. Tumpukan Teknologi (Tech Stack)
- **Framework:** React 18+ dengan TypeScript (`strict: true`) & Vite.
- **Styling:** Tailwind CSS (gunakan variabel/kelas utilitas yang memetakan token pada `DESIGN.MD`).
- **Ikon:** `lucide-react` (ukuran konsisten `16px–20px`, `strokeWidth={2}`).
- **Visualisasi Data:** `recharts` (untuk *ResponsiveContainer*, *AreaChart* dengan kurva `monotone`, *PieChart* donut, dan *BarChart* dengan sudut rounded `radius={[8, 8, 8, 8]}`).
- **Excel Parser & Exporter:** `xlsx` (SheetJS) untuk membaca `Kosan.xlsx` dan mengekspor laporan `.xlsx`.

## 2. Protokol Wajib Ekstraksi Data `Kosan.xlsx`
1. **Inspeksi File Sumber:** Sebelum menulis data awal, baca seluruh sheet, kolom, dan baris dari file `Kosan.xlsx` yang tersedia di direktori proyek (root atau `docs/Kosan.xlsx`).
2. **Pemetaan Akurat ke `src/data/seedData.ts`:**
   - Salin seluruh transaksi pemasukan, pengeluaran, dan catatan pembayaran iuran dari `Kosan.xlsx` ke `src/data/seedData.ts` **tanpa mengubah atau mengarang nominal**.
   - Klasifikasikan otomatis setiap nama pembayar:
     - Jika nama cocok (case-insensitive / substring nama depan) dengan daftar 7 anggota inti (`Robby`, `Denis`, `Zaini`, `Faisal`, `Raihan`, `Yudha`, `Iqbal`), tetapkan `memberType: 'INTI'`.
     - Jika nama berada di luar 7 nama tersebut, tetapkan `memberType: 'NON_INTI'` dengan `customNominal` mengikuti nilai aktual yang tercatat di `Kosan.xlsx` (misalnya `50000`).
3. **Sinkronisasi Runtime:** Sediakan fungsi pada `src/lib/excelSync.ts` agar Bendahara dapat mengunggah ulang file `Kosan.xlsx` kapan saja lewat UI dan melakukan ekspor kembali ke `.xlsx`.

## 3. Struktur Direktori Proyek
```text
src/
├── components/
│   ├── auth/
│   │   └── AuthGateModal.tsx        # Pemilihan mode Viewer vs Login PIN Bendahara
│   ├── dashboard/
│   │   ├── HeroBalanceCard.tsx      # Kartu gradien saldo utama + progress ring iuran
│   │   ├── CashflowAreaChart.tsx    # Grafik area spline pemasukan vs pengeluaran
│   │   ├── QuickSummaryCard.tsx     # Sub-kartu KPI 2x2 + tombol aksi Bendahara
│   │   ├── DuesMatrixCard.tsx       # Matriks kotak status bayar + daftar 7 anggota inti & non-inti
│   │   ├── ExpenseDonutCard.tsx     # Donut distribusi kategori pengeluaran
│   │   └── MonthlyBarCard.tsx       # Grafik batang perbandingan bulanan
│   ├── transactions/
│   │   ├── TransactionSection.tsx   # Tabel desktop + kartu list mobile dengan filter & search
│   │   └── TransactionModal.tsx     # Form Tambah/Edit Iuran & Transaksi (khusus Bendahara)
│   ├── layout/
│   │   └── TopNavbar.tsx            # Header responsif, filter bulan global, & switcher role
│   └── modals/
│       ├── ExcelSyncModal.tsx       # Import/Export Kosan.xlsx & JSON Backup
│       └── ConfirmDeleteModal.tsx   # Konfirmasi hapus kustom (dilarang window.confirm)
├── context/
│   └── KasContext.tsx               # State global, persistensi localStorage, & guard otorisasi
├── data/
│   └── seedData.ts                  # Hasil ekstraksi langsung dari Kosan.xlsx
├── lib/
│   ├── auth.ts                      # Validasi SHA-256 PIN Bendahara & manajemen sesi
│   ├── formatters.ts                # Format Rupiah (Rp 110.000) & tanggal Indonesia
│   ├── kasRules.ts                  # Pure functions aturan iuran (110rb bulan 1, 100rb bulan 2+, custom non-inti)
│   └── excelSync.ts                 # Parser & generator file .xlsx menggunakan SheetJS
├── types/
│   └── kas.ts                       # Kontrak tipe data TypeScript
├── App.tsx
└── main.tsx
```

## 4. Aturan Logika Inti (`src/lib/kasRules.ts`)
Implementasikan sebagai fungsi murni (*pure functions*) yang terpisah dari komponen UI:
- `CORE_MEMBERS = ['Robby', 'Denis', 'Zaini', 'Faisal', 'Raihan', 'Yudha', 'Iqbal'] as const;`
- `getRequiredDues(memberType: 'INTI' | 'NON_INTI', monthIndex: number, customAmount = 0): number`
  - Jika `memberType === 'INTI'` dan `monthIndex === 1` -> kembalikan `110000`.
  - Jika `memberType === 'INTI'` dan `monthIndex >= 2` -> kembalikan `100000`.
  - Jika `memberType === 'NON_INTI'` -> kembalikan `customAmount` (contoh `50000`, fleksibel berapa pun).
- `evaluateDuesStatus(memberType, monthIndex, paidAmount, customAmount)`:
  - Untuk `INTI`: jika `paidAmount >= required` -> `'LUNAS'`; jika `paidAmount > 0` -> `'CICIL'`; jika `0` -> `'BELUM_BAYAR'`.
  - Untuk `NON_INTI`: jika `paidAmount > 0` -> `'KONTRIBUSI_LUNAS'`; jika `0` -> `'BELUM_BAYAR'`.

## 5. Guardrails Keamanan & Kualitas UI
1. **Otorisasi Ketat di State Layer:** Setiap fungsi mutasi di `KasContext.tsx` (`addTransaction`, `updateTransaction`, `deleteTransaction`, `recordDues`, `importExcelData`, `resetData`) wajib memeriksa `role === 'ADMIN'` terlebih dahulu sebelum mengubah state.
2. **Dilarang Dialog Bawaan Browser:** Jangan pernah menggunakan `window.alert()`, `window.confirm()`, atau `window.prompt()`. Gunakan komponen modal/toast yang mengikuti gaya `DESIGN.MD`.
3. **Kepatuhan Visual `design_kas.webp`:**
   - Gunakan kanvas `#F5F6FA`, kartu putih `#FFFFFF` (`rounded-[22px]`), aksen `#5B46E8` dan `#F6A68D`, serta kartu gradien hero untuk saldo kas.
   - Pastikan tidak ada elemen yang terpotong atau overflow horizontal pada lebar layar `360px`, `768px`, dan `1440px`.

## 6. Checklist Verifikasi Sebelum Selesai
- [ ] `seedData.ts` memuat seluruh data dari `Kosan.xlsx` secara akurat.
- [ ] Perhitungan otomatis menghasilkan `Rp 110.000` untuk anggota inti (`Robby`, `Denis`, `Zaini`, `Faisal`, `Raihan`, `Yudha`, `Iqbal`) di Bulan 1 dan `Rp 100.000` di Bulan 2+.
- [ ] Input anggota di luar 7 nama inti menerima nominal bebas (misal `Rp 50.000`) dan terhitung sah ke total kas tanpa status menunggak.
- [ ] Mode `VIEWER` dapat melihat seluruh dashboard interaktif tetapi tidak memiliki akses ke tombol maupun fungsi Tambah/Edit/Hapus.
- [ ] Mode `ADMIN` (setelah login PIN) dapat melakukan CRUD penuh, *import* `Kosan.xlsx`, dan *export* laporan `.xlsx`.
- [ ] `npm run build` berjalan sukses tanpa error TypeScript maupun Vite.