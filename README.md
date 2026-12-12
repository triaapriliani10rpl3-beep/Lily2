# LILY STORAGE — Cloud Bucket Storage

> *"Your Files, Bloom Beyond Limits."*

**LILY STORAGE** adalah aplikasi Cloud Bucket Storage full-stack berbasis **React, TypeScript, Vite, Tailwind CSS, Three.js, dan Firebase** yang dirancang untuk pengelolaan berkas akademik dengan 5 bucket utama, sistem folder hierarkis, autentikasi multi-metode, serta kontrol akses berbasis role (**Admin** dan **User**).

## Fitur Utama
1. **Split-Screen 3D Hologram Login**: Visual 3D bunga lily transparan interaktif menggunakan Three.js (dengan parallax mouse, partikel glowing, dan fallback SVG apabila WebGL tidak tersedia) beserta logo Universitas Pamulang (UNPAM).
2. **Autentikasi & Proteksi Route**: Login Email/Password, Google Sign-In, Registrasi Akun + Verifikasi Email, Reset Password, Remember Me, dan `ProtectedRoute` untuk dashboard & halaman admin.
3. **Dashboard Analitik**: Statistik total bucket, total file, penggunaan storage, total folder, grafik kapasitas bucket (Recharts), berkas terbaru, dan ringkasan aktivitas terakhir.
4. **5 Bucket Utama & Struktur Folder**:
   - `bucket-akademik`: `Data_Mahasiswa`, `Data_Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai`
   - `bucket-dosen`: `Data_Dosen`, `RPS`, `Materi_Pengajaran`
   - `bucket-materi`: `Materi_Kuliah`, `Modul`, `Presentasi`, `Referensi`
   - `bucket-administrasi`: `Surat_Masuk`, `Surat_Keluar`, `Dokumen_Administrasi`
   - `bucket-arsip`: `Arsip_Akademik`, `Arsip_Dosen`, `Arsip_Lama`
5. **Upload & File Manager**: Upload multi-file dengan drag-and-drop & progress bar ke Firebase Storage (`PDF, DOCX, XLSX, JPG, JPEG, PNG, PPTX, TXT`, maks. 25 MB), preview, download, rename, move folder, dan Trash (pulihkan / hapus permanen).
6. **Search Files Real-Time**: Pencarian berdasarkan nama file, folder, bucket, filter ekstensi, rentang tanggal upload, serta sorting nama/ukuran/tanggal.
7. **RBAC & Security Rules**: Hak akses Admin vs User ditegakkan di backend melalui `firestore.rules` dan `storage.rules`.
8. **Activity Log**: Audit log otomatis untuk login, logout, upload, download, rename, delete, restore, move, manajemen folder, bucket, dan pengaturan.

## Instalasi Lokal

```bash
# 1. Install dependencies
npm install

# 2. Jalankan mode development (port 3000)
npm run dev

# 3. Verifikasi TypeScript & Build produksi
npm run lint
npm run build
```

Lihat panduan konfigurasi Firebase dan deployment lengkap pada [`docs/FIREBASE_SETUP.md`](docs/FIREBASE_SETUP.md).
