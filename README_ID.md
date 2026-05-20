# Early Warning Medical Project

**Early Warning Medical Project** dikembangkan untuk PT Salam Pacific Indonesia Lines (SPIL). Ini adalah platform pemantauan dan prediksi kesehatan karyawan yang dirancang untuk memberikan peringatan dini (*early warning*) di lapangan dengan mengintegrasikan data riwayat medis karyawan dengan kondisi cuaca dan kualitas udara terkini di lokasi kerja.

## Fitur Utama

* **Pemantauan Riwayat Kesehatan**: Mengumpulkan data klaim medis karyawan dan memetakan persebaran penyakit yang paling sering dialami.
* **Integrasi Data Lingkungan**: Memperbarui informasi cuaca dan indeks kualitas udara (AQI) secara otomatis berdasarkan koordinat lokasi kerja.
* **Sistem Peringatan Dini**: Mengukur status risiko keselamatan (`Aman`, `Waspada`, `Bahaya`) untuk masing-masing kantor/lokasi kerja berdasarkan batasan suhu dan tingkat polusi udara.
* **Dashboard Analitis**: Menyediakan visualisasi grafik interaktif, klasifikasi penyakit utama, serta statistik penyakit per divisi kerja.
* **Akses Keamanan**: Dilengkapi dengan JWT Authentication untuk pendaftaran akun (*Sign Up*), masuk (*Login*), serta pembaruan sesi token.

---

## Struktur Proyek

Proyek ini menggunakan arsitektur monorepo terpisah:

```
Early-Warning-Medical-Project/
├── Data/                       # File Excel data mentah untuk referensi
├── Data Science/               # Jupyter Notebook untuk proses Exploratory Data Analysis (EDA)
└── project/
    ├── backend/                # Flask REST API
    │   ├── app/                # Logika utama aplikasi (Model, Rute, Tugas Latar Belakang)
    │   ├── migrations/         # Migrasi skema database (Alembic)
    │   ├── .venv/              # Virtual environment Python local
    │   └── run.py              # Entry point Backend
    └── frontend/               # React + Vite + TypeScript web client
        ├── src/                # Kode sumber React (Komponen, Halaman, Layanan, Context)
        └── package.json        # Skrip dan dependensi Frontend
```

---

## Panduan Setup & Instalasi

### Prasyarat
* **Python** (disarankan versi 3.10 hingga 3.12)
* **Node.js** (versi LTS)
* **PostgreSQL 16+** terinstall secara lokal (Port bawaan `5432`)

### 1. Konfigurasi Database
1. Pastikan layanan PostgreSQL lokal Anda sedang berjalan (*Running*).
2. Buat database kosong baru dengan nama `early_warning_medical`.
3. Pada direktori `project/backend`, buat file `.env` baru dan masukkan variabel berikut (sesuaikan username/password sesuai postgres lokal Anda):
   ```env
   SECRET_KEY=your-flask-secret-key
   DATABASE_URL=postgresql://postgres:admin123@localhost/early_warning_medical
   JWT_SECRET_KEY=your-jwt-secret-key
   ```

### 2. Setup Backend
1. Buka terminal baru dan masuk ke folder `project/backend`:
   ```bash
   cd project/backend
   ```
2. Buat dan aktifkan virtual environment Python:
   ```bash
   python -m venv .venv
   # Di Windows (PowerShell):
   .venv\Scripts\activate
   # Di macOS/Linux:
   source .venv/bin/activate
   ```
3. Install semua dependensi yang dibutuhkan:
   ```bash
   pip install -r requirements_flexible.txt
   ```
4. Jalankan migrasi database untuk membuat tabel:
   ```bash
   flask db upgrade
   ```
5. Masukkan data awal (*seed data*) berupa data riwayat medis dan lokasi kerja karyawan:
   ```bash
   flask seed
   ```

### 3. Setup Frontend
1. Buka terminal kedua dan masuk ke folder `project/frontend`:
   ```bash
   cd project/frontend
   ```
2. Install semua dependensi Node.js:
   ```bash
   npm install
   ```

---

## Menjalankan Aplikasi

Jalankan perintah berikut di dua terminal terpisah:

### Terminal 1: Backend
```bash
cd project/backend
.venv\Scripts\activate   # (aktifkan env sesuai OS Anda)
python run.py
```
* Server Flask API akan berjalan di **`http://127.0.0.1:5000`**.

### Terminal 2: Frontend
```bash
cd project/frontend
npm run dev
```
* Client React-Vite web akan berjalan di **`http://localhost:5173`**.

---

## Panduan Penggunaan

1. Buka browser dan buka alamat **`http://localhost:5173`**.
2. Karena database belum memiliki akun pengguna yang terdaftar, klik menu **Register** untuk membuat akun baru.
3. Masuk (*Login*) menggunakan kredensial yang baru saja Anda buat.
4. Anda sekarang dapat mengakses **Dashboard** untuk analisis sebaran penyakit, menu **Early Warning** untuk melihat status mitigasi lingkungan, serta menu **Report** untuk melaporkan catatan riwayat medis baru.
