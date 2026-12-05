# Toko Manfaat — Platform E-Commerce UMKM Buku & Alat Tulis Kantor (ATK)

Aplikasi web *e-commerce* untuk UMKM mitra **Toko Manfaat** (Kec. Sumberrejo, Kab. Bojonegoro) yang dibangun sebagai tugas proyek mata kuliah **Proyek Perangkat Lunak (PPL)** Semester Ganjil 2026/2027 menggunakan pendekatan **Agile Scrum** (4 Sprint) dengan arsitektur terpisah **Frontend React.js (Vite)** + **Backend REST API Golang (Gin)** + **Database MySQL**.

---

## Fitur Utama (`PPL-01` s.d. `PPL-10`)

- **`PPL-01` Katalog Produk & Filter Kategori**: Etalase produk ATK dengan filter 5 kategori (*Buku & Kertas*, *Alat Tulis*, *Berkas & Map Organizer*, *Perekat & Lakban*, *Peralatan Sekolah & Meja*), pencarian nama/SKU, dan modal *Quick View*.
- **`PPL-02` Keranjang Belanja & Harga Grosir Otomatis**: Perhitungan otomatis harga grosir per produk (`qty >= wholesale_min_qty`), akumulasi penghematan, serta total berat paket (gram).
- **`PPL-03` Checkout & Integrasi Ongkos Kirim**: Integrasi **API RajaOngkir by Komerce v1** (asal Kec. Sumberrejo, Kab. Bojonegoro `66318`) untuk layanan kurir **JNE & J&T** disertai verifikasi ongkos kirim di sisi server.
- **`PPL-04` Pembayaran Online Sandbox**: Integrasi **Midtrans Snap Sandbox** (QRIS, GoPay, dan Virtual Account BCA/BNI/BRI/Mandiri) beserta validasi webhook `signature_key` SHA-512.
- **`PPL-05` Riwayat & Status Pesanan Pembeli**: Pelacakan status pesanan (`pending`, `paid`, `shipped`, `completed`, `cancelled`), nomor resi kurir, dan konfirmasi terima paket.
- **`PPL-06` Autentikasi Pengguna (JWT)**: Registrasi & login dengan hashing `bcrypt`, sesi JWT Bearer Token, serta kontrol akses berbasis peran (`customer` vs `admin`).
- **`PPL-07` Master Produk & Stok Admin**: CRUD produk lengkap dengan generator SKU per kategori, unggah foto fisik atau tautan URL gambar, dan manajemen stok.
- **`PPL-08` Manajemen Pesanan Masuk & Label Thermal**: Pembaruan status pesanan, input nomor resi pengiriman, dan cetak label pengiriman thermal ber-barcode SVG.
- **`PPL-09` Komponen Komputasional — Estimasi Restock (SMA 3 Periode)**: Prediksi kebutuhan stok pekan depan dengan rumus $\text{SMA} = \frac{D_{t-2} + D_{t-1} + D_t}{3}$, pembulatan ke atas (`ceil`), deteksi stok *Kritis*, serta Simulator SMA interaktif.
- **`PPL-10` Ringkasan Penjualan & Dashboard Omzet**: KPI omzet, pertumbuhan pendapatan, rata-rata nilai pesanan, grafik tren penjualan harian, dan 5 produk terlaris.

---

## Susunan Tim & Peran (`Scrum Team`)

| Nama Lengkap | NIM | Peran Manajemen & Dokumentasi | Modul Teknis (`PPL-xx`) |
| :--- | :---: | :--- | :--- |
| **Ahmad Hadi Nuryani** | 240411100135 | **Product Owner** (merangkap System Analyst & Penyusun SRS) | Fullstack & Analitik (`PPL-05`, `PPL-06`, `PPL-09`, `PPL-10`) |
| **Zainur Rozikin** | 240411100120 | **Scrum Master** (Project Manager) | Backend & Integrasi API (`PPL-03`, `PPL-04`) |
| **RB. Ainul Yakin** | 240411100129 | Developer & QA / Tester (Review PR & Uji Modul) | Backend & Panel Admin (`PPL-07`, `PPL-08`) |
| **Qomaruddin** | 240411100128 | Developer & Dokumentasi / Branding | Frontend & UI Etalase/Keranjang (`PPL-01`, `PPL-02`) |

---

## Teknologi yang Digunakan

- **Frontend**: React 19, Vite, React Router, Tailwind CSS, Lucide React (`frontend/`)
- **Backend**: Go (Golang) 1.25+, Gin Web Framework, JWT (`golang-jwt/jwt/v5`), `bcrypt` (`backend/`)
- **Database**: MySQL 8 (`backend/database/migrations/` & `backend/database/seed.go`)
- **API Eksternal (Sandbox)**: Midtrans Snap API & RajaOngkir by Komerce API v1
- **Deployment**: Vercel (Frontend) & Railway (Backend/MySQL)

---

## Cara Menjalankan Proyek Secara Lokal

### 1. Persiapan Environment (`.env`)
Jangan pernah meng-commit file `.env` ke repositori. Salin template konfigurasi yang tersedia:

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

Sesuaikan kredensial database MySQL (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`), `JWT_SECRET`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, dan `RAJAONGKIR_API_KEY` pada file `.env` masing-masing.

### 2. Menjalankan Backend Golang & Migrasi Database
Pastikan service MySQL sudah berjalan dan database target sudah dibuat, lalu jalankan dari folder `backend/`:

```bash
cd backend
go mod tidy

# Jalankan migrasi tabel MySQL
go run ./cmd/migration --up

# Isi data master awal (akun admin/customer & 5 kategori ATK)
go run ./cmd/seed

# Jalankan server REST API (default port 8080)
go run ./cmd/api
```

### 3. Menjalankan Frontend React (Vite)
Buka terminal baru dan jalankan dari folder `frontend/`:

```bash
cd frontend
npm install
npm run dev
```

Aplikasi frontend dapat diakses pada `http://localhost:5173` dan terhubung ke backend di `http://localhost:8080/api`.

---

## Akun Uji Coba (Demo / Sandbox)

Untuk mencoba aplikasi secara langsung pada lingkungan *deployment* atau lokal (hasil *seeder*):

| Peran | Email | Password |
| :--- | :--- | :--- |
| **Admin (Pemilik Toko)** | `admin@tokomanfaat.com` | `admin123` |
| **Pembeli (Customer)** | `budi@gmail.com` | `password123` |

---

## Tautan Artefak Proyek

| Artefak | Tautan |
| :--- | :--- |
| **Aplikasi Live (Vercel)** | https://toko-manfaat.vercel.app/ |
| **Board Agile (GitHub Projects)** | https://github.com/users/hadinuryani/projects/15 |
| **Catatan Sprint (Wiki GitHub)** | https://github.com/hadinuryani/ppl-toko-manfaat/wiki |
| **Workspace Komunikasi (Discord)** | https://discord.gg/6pSw8m4rE |
| **Video Iklan / Branding (YouTube)** | https://youtu.be/u12E1gBv2-I?si=jA-N8CILcKaNAM5M |
