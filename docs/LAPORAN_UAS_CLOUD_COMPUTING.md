# Laporan Dokumentasi Implementasi — LILY STORAGE (UAS Cloud Computing)

- **Mata Kuliah**: Cloud Computing (3 SKS)
- **Program Studi**: Sistem Informasi S-1, Semester 5
- **Fakultas**: Ilmu Komputer — Universitas Pamulang (UNPAM)
- **Dosen Pengampu**: Subarkah Abdullah, S.Kom., M.Kom.
- **Nama Aplikasi**: LILY STORAGE (*"Your Files, Bloom Beyond Limits."*)

---

## 1. Diagram Alur Arsitektur Sistem

```mermaid
flowchart LR
    U["Browser Pengguna (Admin / User)"] -->|"HTTPS / React SPA + Three.js 3D Lily"| AUTH["Firebase Authentication\n(Google Sign-In & Email/Password)"]
    U -->|"Metadata Bucket, Folder, File, Log"| FS["Cloud Firestore\n+ firestore.rules (RBAC)"]
    U -->|"Upload / Download Objek Fisik"| ST["Firebase Cloud Storage\n+ storage.rules (MIME & Size Guard)"]
    AUTH -->|"ID Token & email_verified"| FS
    AUTH -->|"ID Token & email_verified"| ST
    HOST["Cloud Hosting / Vercel / App Server"] -->|"Serve Static Build (dist/)"| U
```

---

## 2. Penjelasan Implementasi Komponen

### A. Autentikasi & Keamanan Akses (`src/context/AuthContext.tsx`, `firestore.rules`, `storage.rules`)
- Mendukung login Google Sign-In, Email/Password, Registrasi akun baru beserta verifikasi email, Lupa Password, *Remember Me*, dan proteksi halaman (`ProtectedRoute`).
- Keamanan ditegakkan di backend melalui `firestore.rules` (Eight Pillars: validasi skema ketat, proteksi PII pada koleksi `users`, pembatasan akses `allowedBuckets` bagi User, dan hak penuh bagi Admin) serta `storage.rules` (maksimal 25 MB, validasi tipe berkas `PDF, DOCX, XLSX, PPTX, JPG, JPEG, PNG, TXT`).

### B. Sistem 5 Bucket Utama (`src/pages/BucketsPage.tsx`)
Mengimplementasikan 5 bucket sesuai spesifikasi soal UAS:
1. `bucket-akademik` — Penyimpanan data mahasiswa
2. `bucket-dosen` — Penyimpanan data dosen
3. `bucket-materi` — Penyimpanan materi perkuliahan
4. `bucket-administrasi` — Dokumen administrasi
5. `bucket-arsip` — Penyimpanan arsip akademik

### C. Struktur Folder (`src/pages/FileManagerPage.tsx`)
Setiap bucket dilengkapi subfolder terstruktur:
- `bucket-akademik`: `Data_Mahasiswa`, `Data_Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai`
- `bucket-dosen`: `Data_Dosen`, `RPS`, `Materi_Pengajaran`
- `bucket-materi`: `Materi_Kuliah`, `Modul`, `Presentasi`, `Referensi`
- `bucket-administrasi`: `Surat_Masuk`, `Surat_Keluar`, `Dokumen_Administrasi`
- `bucket-arsip`: `Arsip_Akademik`, `Arsip_Dosen`, `Arsip_Lama`

### D. Upload, Preview, Download & Trash (`src/services/storageService.ts`)
- Drag-and-drop maupun tombol unggah multi-file langsung ke Firebase Storage menggunakan `uploadBytesResumable` lengkap dengan progress bar real-time.
- Mendukung pratinjau gambar/PDF/TXT, pengunduhan dengan pencatatan audit log, ubah nama (*rename*), pindah folder, serta pemulihan atau penghapusan permanen melalui menu **Trash**.

### E. Fitur Pencarian Real-Time (`src/pages/SearchFilesPage.tsx`)
- Pencarian berdasarkan nama file, nama folder, atau nama bucket, dilengkapi filter ekstensi, rentang tanggal unggah, serta pengurutan berdasarkan nama, ukuran, dan tanggal.

---

## 3. Daftar Periksa Pengujian & Screenshot (Untuk Laporan PDF Mentari)
1. **Tahap Login 3D**: Screenshot halaman login split-screen dengan hologram bunga lily 3D dan logo UNPAM.
2. **Tahap 1 (Bucket Storage)**: Screenshot halaman **My Buckets** yang menampilkan 5 bucket (`bucket-akademik` s.d. `bucket-arsip`).
3. **Tahap 2 (Struktur Folder)**: Screenshot halaman **File Manager** pada `bucket-akademik` dan `bucket-dosen` yang memperlihatkan folder kategori.
4. **Tahap 3 (Upload File)**: Screenshot proses dan hasil unggah minimal 3 file (PDF, DOCX, XLSX, JPG) per bucket ke folder yang sesuai.
5. **Tahap 4 (Fitur Pencarian)**: Screenshot halaman **Search Files** saat mencari nama dokumen dan menampilkan hasil sesuai kata kunci.
6. **Tahap 5 (Deploy)**: Screenshot aplikasi yang telah berjalan pada URL cloud publik (Vercel / Firebase Hosting / Cloud Run).
