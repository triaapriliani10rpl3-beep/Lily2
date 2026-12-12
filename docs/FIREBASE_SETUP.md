# Panduan Konfigurasi Firebase & Deployment — LILY STORAGE

## 1. Status Konfigurasi Awal
Saat aplikasi ini diprovision:
- **Firestore Database** dan **Google Sign-In** sudah terkonfigurasi otomatis melalui `firebase-applet-config.json`.
- **Firestore Security Rules** (`firestore.rules`) sudah di-lint menggunakan `@firebase/eslint-plugin-security-rules` dan di-deploy ke project Firebase aktif.
- **Email/Password Authentication** dan **Firebase Storage** memerlukan aktivasi pada Firebase Console sebelum fitur pendaftaran email, reset password, dan unggah file fisik aktif digunakan.

---

## 2. Mengaktifkan Email/Password & Reset Password
1. Buka [Firebase Console](https://console.firebase.google.com/) dan pilih project Anda (`gen-lang-client-0690037146` atau project tujuan Anda).
2. Masuk ke menu **Authentication → Sign-in method**.
3. Klik **Add new provider → Email/Password**, aktifkan **Enable**, lalu klik **Save**.
4. Masuk ke **Authentication → Settings → Authorized domains** dan pastikan domain tempat aplikasi dijalankan (termasuk `localhost` dan domain produksi) terdaftar.
5. **Catatan Verifikasi Email**: Demi mematuhi Zero-Trust Security Rules (`request.auth.token.email_verified == true`), pengguna yang mendaftar lewat Email/Password wajib mengklik tautan verifikasi yang dikirimkan ke email mereka sebelum menulis data ke Firestore. Login dengan Google otomatis terverifikasi.

---

## 3. Mengaktifkan Firebase Storage & Aturan Keamanan
1. Buka **Firebase Console → Storage** dan klik **Get Started** untuk menginisialisasi bucket Cloud Storage.
2. Buka tab **Storage → Rules** dan salin seluruh isi berkas `storage.rules` di root proyek:
   - Memastikan hanya pengguna terverifikasi yang dapat membaca dan menulis objek.
   - Membatasi ukuran berkas maksimal 25 MB.
   - Memvalidasi tipe konten (`PDF, DOCX, XLSX, PPTX, JPG, JPEG, PNG, TXT`).
3. Klik **Publish**.
4. (Opsional untuk preview PDF/TXT lintas origin) Terapkan konfigurasi CORS pada bucket via `gsutil cors set cors.json gs://<storageBucket>`:
   ```json
   [
     {
       "origin": ["*"],
       "method": ["GET", "HEAD"],
       "maxAgeSeconds": 3600
     }
   ]
   ```

---

## 4. Inisialisasi 5 Bucket & Data Demo
1. Login sebagai **Admin** (email bootstrap admin terverifikasi atau pengguna yang diberi role `admin`).
2. Pada halaman **Dashboard** atau **My Buckets**, klik tombol **"Inisialisasi 5 Bucket & Data Demo"**.
3. Sistem akan membuat 5 bucket utama (`bucket-akademik`, `bucket-dosen`, `bucket-materi`, `bucket-administrasi`, `bucket-arsip`), 17 folder kategori, serta 15 metadata file contoh (`isDemo: true`).
4. Data demo bertanda *"Data Demo (Metadata)"* berfungsi sebagai katalog awal dan belum memiliki file fisik di Storage sampai Anda mengunggah berkas nyata melalui **File Manager**.

---

## 5. Panduan Deployment

### Opsi A: Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # pilih folder dist sebagai public directory, konfigurasi SPA rewrite: Yes
npm run build
firebase deploy --only hosting,firestore:rules,storage
```

### Opsi B: Vercel
1. Hubungkan repository ke [Vercel](https://vercel.com/).
2. Atur Build Command: `npm run build`, Output Directory: `dist`.
3. Tambahkan rewrite SPA di `vercel.json` agar semua route React Router (`/login`, `/dashboard`, `/files`, dll.) diarahkan ke `/index.html`:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
4. Tambahkan domain Vercel Anda ke **Firebase Console → Authentication → Settings → Authorized domains**.
