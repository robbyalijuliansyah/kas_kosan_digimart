# Product Requirements Document (PRD) — KasKosan Dashboard

## 1. Ringkasan Produk
- **Nama Aplikasi:** KasKosan (Sistem Manajemen & Transparansi Keuangan Bendahara Kosan)
- **Arsitektur:** Front-End Only Single Page Application (SPA) — berjalan 100% di sisi klien tanpa ketergantungan backend/database eksternal, dengan persistensi lokal (`localStorage`), autentikasi berbasis peran (*Role-Based Access Control*), serta sinkronisasi dua arah dengan file Excel (`Kosan.xlsx`).
- **Referensi Desain:** `design_kas.webp` (gaya *Clean Fintech Bento Dashboard* dengan palet putih bersih, *Royal Violet*, dan *Soft Peach-Coral*).
- **Sumber Data Utama:** `Kosan.xlsx` (sebagai *initial seed data* saat aplikasi pertama kali dimuat serta format standar untuk fitur *Import/Export* Excel).

## 2. Tujuan & Sasaran Utama
1. **Transparansi Penuh bagi Penghuni:** Seluruh penghuni kosan dapat memantau saldo kas terkini, arus pemasukan/pengeluaran, dan status pembayaran iuran bulanan secara visual dan interaktif dari HP maupun laptop.
2. **Kontrol Penuh bagi Bendahara:** Bendahara memiliki akses terproteksi untuk mencatat iuran, menambah/mengubah/menghapus transaksi pengeluaran maupun pemasukan, serta melakukan *import/export* data ke `Kosan.xlsx`.
3. **Zero Server Cost & Offline-Ready:** Berjalan sepenuhnya di browser dengan performa instan dan tetap dapat diakses meski koneksi internet terbatas.

## 3. Sistem Autentikasi & Hak Akses (Front-End Auth)
Aplikasi menyediakan dua mode akses pada layar gerbang masuk (*Auth Gate*) dan tombol pengalih peran di header:

| Peran (Role) | Metode Masuk | Hak Akses & Batasan |
| :--- | :--- | :--- |
| **Bendahara (`ADMIN`)** | Login menggunakan **PIN / Passcode Bendahara** (divalidasi menggunakan hash SHA-256 di sisi klien; sesi aktif disimpan di `sessionStorage`). | **Akses Penuh (CRUD + Data Sync):**<br>• Tambah, Edit, dan Hapus transaksi pemasukan & pengeluaran.<br>• Catat & ubah status pembayaran iuran bulanan anggota.<br>• Tambah/nonaktifkan anggota tambahan (non-inti).<br>• Upload/Import ulang file `Kosan.xlsx` & Export laporan `.xlsx` / `.json`.<br>• Ubah PIN Bendahara & Reset data ke *seed* awal. |
| **Penghuni / Viewer (`VIEWER`)** | Klik langsung **"Masuk sebagai Penghuni (Mode Pantau)"** tanpa password. | **Hanya Lihat (Read-Only):**<br>• Melihat seluruh kartu saldo, grafik arus kas, rincian pengeluaran, dan matriks pembayaran iuran.<br>• Menggunakan filter bulan, pencarian transaksi, dan melihat detail per anggota.<br>• **Terkunci:** Seluruh tombol `+ Tambah`, `Edit`, `Hapus`, `Import`, dan `Reset` disembunyikan dari UI dan diblokir pada lapisan *state management*. |

## 4. Aturan Bisnis & Logika Perhitungan Iuran
Sistem membagi pembayar iuran menjadi **2 kategori utama** dengan aturan perhitungan otomatis:

### A. Anggota Inti (7 Penghuni Tetap)
Daftar anggota inti bersifat baku dan terikat tarif wajib bulanan:
1. **Robby**
2. **Denis**
3. **Zaini**
4. **Faisal**
5. **Raihan**
6. **Yudha**
7. **Iqbal**

- **Tarif Bulan Pertama (`Bulan 1`):** **`Rp 110.000`** per orang (Total target kolektif 7 orang = **`Rp 770.000`**).
- **Tarif Bulan Kedua dan Seterusnya (`Bulan 2+`):** **`Rp 100.000`** per orang per bulan (Total target kolektif 7 orang = **`Rp 700.000`** per bulan).
- **Penentuan Status Otomatis Anggota Inti:**
  - `LUNAS`: Total pembayaran pada bulan tersebut $\ge$ tarif wajib bulan tersebut (`Rp 110.000` di Bulan 1, atau `Rp 100.000` di Bulan 2+).
  - `CICIL`: Total pembayaran $> 0$ namun $<$ tarif wajib bulan tersebut (sistem menampilkan nominal kekurangan secara otomatis).
  - `BELUM BAYAR`: Total pembayaran $= 0$.

### B. Anggota Non-Inti / Tambahan (Selain 7 Nama Inti)
- Berlaku untuk penghuni tambahan, tamu menginap, atau kontributor lain di luar daftar 7 anggota inti.
- **Tarif Fleksibel (Custom Nominal):** Nominal iuran **tidak dibatasi** pada angka Rp 100.000/Rp 110.000, melainkan dapat diisi nominal berapa pun sesuai kesepakatan (contoh: **`Rp 50.000`**, `Rp 25.000`, `Rp 75.000`, dll.).
- **Penentuan Status Otomatis Anggota Non-Inti:**
  - Selama nominal pembayaran $> 0$, status tercatat sebagai **`KONTRIBUSI (LUNAS)`** sesuai nominal yang dibayarkan, langsung menambah **Total Pemasukan Kas**, dan **tidak memicu peringatan tunggakan**.

## 5. Integrasi Data `Kosan.xlsx`
1. **Initial Seed Data (`src/data/seedData.ts`):** Saat aplikasi pertama kali dijalankan (ketika `localStorage` masih kosong), aplikasi memuat seluruh data historis iuran anggota, pemasukan, dan pengeluaran yang diekstrak langsung dari file `Kosan.xlsx`.
2. **Sinkronisasi Upload Excel (In-Browser Parser):** Bendahara dapat mengunggah file `Kosan.xlsx` yang telah diperbarui secara offline melalui tombol **Import Excel** (menggunakan library `xlsx` / SheetJS) untuk memperbarui data di aplikasi secara instan.
3. **Export Laporan Excel:** Bendahara maupun Penghuni dapat mengunduh rekap keuangan terkini ke dalam format `.xlsx` terstruktur (Sheet 1: *Ringkasan Saldo*, Sheet 2: *Matriks Iuran Anggota*, Sheet 3: *Jurnal Pemasukan & Pengeluaran*).

## 6. Spesifikasi Fitur Fungsional
1. **Header & Role Switcher:**
   - Menampilkan identitas kas kosan, indikator peran aktif (`Mode Bendahara` dengan ikon gembok terbuka vs `Mode Pantau` dengan ikon mata), tombol login/logout bendahara, serta filter global periode bulan (`Semua Bulan`, `Bulan 1`, `Bulan 2`, dst.).
2. **Dashboard Analitik Interaktif (Bento Grid):**
   - **Kartu Saldo Utama (Gradient Card):** Menampilkan Total Saldo Kas Bersih real-time, total akumulasi pemasukan, total akumulasi pengeluaran, serta indikator persentase pelunasan iuran bulan terpilih.
   - **Grafik Tren Arus Kas (Layered Spline Area Chart):** Visualisasi perbandingan Pemasukan vs Pengeluaran tiap bulan dengan tooltip interaktif berformat Rupiah.
   - **Matriks & Daftar Status Iuran Anggota:**
     - Grid matriks visual per bulan untuk memantau siapa saja dari 7 anggota inti yang sudah lunas, cicil, atau belum bayar.
     - Daftar status per anggota (filterable: *Semua*, *Anggota Inti*, *Non-Inti*, *Belum Lunas*) lengkap dengan tombol aksi cepat bagi Bendahara (*Catat Bayar* / *Edit*).
   - **Distribusi Pengeluaran & Perbandingan Bulanan (Donut Chart & Pill Bar Chart):**
     - Rincian persentase dan nominal pengeluaran berdasarkan kategori (*Listrik & Token*, *WiFi*, *Air Galon*, *Kebersihan*, *Perbaikan & Lainnya*).
     - Grafik batang perbandingan Pemasukan vs Pengeluaran antar bulan.
3. **Manajemen Transaksi & Input Iuran (Khusus Bendahara):**
   - **Modal Catat Iuran:** Memilih nama anggota (dari daftar 7 inti atau ketik nama baru untuk kategori Non-Inti) dan bulan; nominal otomatis terisi `Rp 110.000` (Bulan 1 Inti) atau `Rp 100.000` (Bulan 2+ Inti), dan otomatis terbuka untuk input bebas (misal `Rp 50.000`) jika Non-Inti.
   - **Modal Catat Pengeluaran / Pemasukan Lain:** Input tanggal, kategori, keterangan, nominal, dan metode pembayaran.
   - **Tabel & Kartu Riwayat Transaksi:** Pencarian kata kunci, filter jenis (`Semua`, `Iuran`, `Pemasukan Lain`, `Pengeluaran`), serta aksi Edit dan Hapus dengan modal konfirmasi.

## 7. Kebutuhan Non-Fungsional & Responsivitas
- **Responsif Lintas Perangkat:** Tata letak adaptif penuh untuk layar Mobile (`360px–767px`), Tablet (`768px–1279px`), dan Desktop (`>= 1280px`) tanpa *horizontal scroll* yang rusak.
- **Format Angka Presisi:** Seluruh nominal menggunakan format Rupiah Indonesia standar (`Rp 110.000`) dengan perataan angka tabular (`tabular-nums`).
- **Keamanan Sisi Klien:** PIN Bendahara tidak pernah disimpan dalam bentuk *plain text* di kode sumber maupun `localStorage` (menggunakan SHA-256 hash).