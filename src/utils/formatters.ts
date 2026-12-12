import { Timestamp } from 'firebase/firestore';
import {
  FIELD_LIMITS,
  MAX_FILE_SIZE_BYTES,
  SUPPORTED_EXTENSIONS,
  SUPPORTED_MIME_TYPES,
  VALID_ID_REGEX,
} from '../types/storage';

export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(i === 0 ? 0 : dm)} ${sizes[i]}`;
}

export function toDate(value: Timestamp | Date | string | null | undefined): Date {
  if (!value) return new Date(0);
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed;
}

export function formatDateTime(value: Timestamp | Date | string | null | undefined): string {
  const date = toDate(value);
  if (date.getTime() === 0) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateShort(value: Timestamp | Date | string | null | undefined): string {
  const date = toDate(value);
  if (date.getTime() === 0) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getExtensionFromName(fileName: string): string {
  const parts = fileName.trim().toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function validateFileUpload(file: File): { valid: boolean; error?: string; extension: string } {
  const ext = getExtensionFromName(file.name);
  if (!SUPPORTED_EXTENSIONS.includes(ext as (typeof SUPPORTED_EXTENSIONS)[number])) {
    return {
      valid: false,
      extension: ext,
      error: `Format .${ext || 'unknown'} tidak didukung. Gunakan PDF, DOCX, XLSX, JPG, JPEG, PNG, PPTX, atau TXT.`,
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      extension: ext,
      error: 'File kosong (0 byte) tidak dapat diunggah.',
    };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      extension: ext,
      error: `Ukuran file melebihi batas maksimal ${formatBytes(MAX_FILE_SIZE_BYTES, 0)}.`,
    };
  }
  if (file.name.length > FIELD_LIMITS.fileNameMax) {
    return {
      valid: false,
      extension: ext,
      error: `Nama file terlalu panjang (maksimal ${FIELD_LIMITS.fileNameMax} karakter).`,
    };
  }
  const allowedMimes = SUPPORTED_MIME_TYPES[ext] || [];
  if (file.type && allowedMimes.length > 0 && !allowedMimes.includes(file.type)) {
    // Allow fallback when OS leaves file.type generic, reject blatant mismatches
    if (file.type !== 'application/octet-stream') {
      return {
        valid: false,
        extension: ext,
        error: `Tipe MIME (${file.type}) tidak sesuai dengan ekstensi .${ext}.`,
      };
    }
  }
  return { valid: true, extension: ext };
}

export function makeSafeId(prefix: string, raw?: string): string {
  const base = (raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 10);
  const id = base ? `${prefix}_${base}_${rand}` : `${prefix}_${Date.now()}_${rand}`;
  return id.slice(0, FIELD_LIMITS.idMax);
}

export function isValidFirestoreId(id: string): boolean {
  return id.length >= 1 && id.length <= FIELD_LIMITS.idMax && VALID_ID_REGEX.test(id);
}

export function truncateText(str: string, max: number): string {
  return str.trim().slice(0, max);
}

export function getActionLabel(action: string): string {
  const map: Record<string, string> = {
    login: 'Login ke sistem',
    logout: 'Logout dari sistem',
    upload: 'Upload file ke Cloud',
    download: 'Unduh file',
    rename: 'Ubah nama file',
    delete: 'Hapus file',
    restore: 'Pulihkan file',
    move: 'Pindahkan file',
    create_folder: 'Buat folder baru',
    delete_folder: 'Hapus folder',
    rename_folder: 'Ubah nama folder',
    create_bucket: 'Buat bucket baru',
    update_bucket: 'Perbarui bucket',
    delete_bucket: 'Hapus bucket',
    settings_update: 'Perbarui profil & pengaturan',
    role_update: 'Perbarui role & akses pengguna',
  };
  return map[action] || action;
}

export function translateFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  const message = error instanceof Error ? error.message : String(error);

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau password tidak sesuai. Silakan periksa kembali.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan login atau gunakan fitur lupa password.';
    case 'auth/weak-password':
      return 'Password terlalu lemah. Gunakan minimal 6 karakter dengan kombinasi huruf dan angka.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan login. Silakan tunggu beberapa menit sebelum mencoba lagi.';
    case 'auth/operation-not-allowed':
      return 'Provider Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method). Aktifkan terlebih dahulu atau gunakan Login Google.';
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum proses selesai.';
    case 'auth/unauthorized-domain':
      return 'Domain ini belum didaftarkan di Firebase Authentication → Settings → Authorized domains.';
    case 'auth/network-request-failed':
      return 'Koneksi jaringan bermasalah. Periksa internet Anda dan coba lagi.';
    default:
      return message || 'Terjadi kesalahan autentikasi.';
  }
}
