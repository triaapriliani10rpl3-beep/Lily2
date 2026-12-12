import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'suspended';
export type FileStatus = 'active' | 'trashed';

export type ActivityAction =
  | 'login'
  | 'logout'
  | 'upload'
  | 'download'
  | 'rename'
  | 'delete'
  | 'restore'
  | 'move'
  | 'create_folder'
  | 'delete_folder'
  | 'rename_folder'
  | 'create_bucket'
  | 'update_bucket'
  | 'delete_bucket'
  | 'settings_update'
  | 'role_update';

export type ActivityTargetType = 'auth' | 'file' | 'folder' | 'bucket' | 'user' | 'settings';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  allowedBuckets: string[];
  status: UserStatus;
  department?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Bucket {
  id: string;
  name: string;
  description: string;
  capacityBytes: number;
  usedBytes: number;
  fileCount: number;
  folderCount: number;
  isDemo: boolean;
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Folder {
  id: string;
  bucketId: string;
  name: string;
  parentFolderId: string;
  createdBy: string;
  createdByName: string;
  isDemo: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FileItem {
  id: string;
  bucketId: string;
  bucketName: string;
  folderId: string;
  folderName: string;
  name: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  downloadURL: string;
  uploaderId: string;
  uploaderName: string;
  uploaderEmail: string;
  status: FileStatus;
  trashedBy: string;
  isDemo: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FileChunk {
  id: string;
  fileId: string;
  bucketId: string;
  index: number;
  data: string;
  byteLength: number;
  uploaderId: string;
  createdAt: Timestamp;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: ActivityAction;
  targetType: ActivityTargetType;
  targetName: string;
  bucketId: string;
  details: string;
  createdAt: Timestamp;
}

export const SUPPORTED_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'jpg', 'jpeg', 'png', 'pptx', 'txt'] as const;

export const SUPPORTED_MIME_TYPES: Record<string, string[]> = {
  pdf: ['application/pdf'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.ms-powerpoint'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
  txt: ['text/plain'],
};

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB (disimpan terpecah ke Cloud Firestore)
export const CHUNK_RAW_BYTES = 450 * 1024; // 450 KB per potongan (~614 KB Base64 < batas 1 MiB Firestore)
export const FIRESTORE_CHUNKS_PREFIX = 'firestore-chunks:';
export const DEFAULT_BUCKET_CAPACITY_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB
export const ADMIN_BOOTSTRAP_EMAIL = 'triaapriliani10rpl3@gmail.com';

export function isFirestoreChunkedFile(file: Pick<FileItem, 'storagePath'>): boolean {
  return Boolean(file.storagePath && file.storagePath.startsWith(FIRESTORE_CHUNKS_PREFIX));
}

export function hasCloudFileContent(file: Pick<FileItem, 'storagePath' | 'downloadURL'>): boolean {
  return Boolean(file.downloadURL) || isFirestoreChunkedFile(file);
}
export const DEFAULT_USER_BUCKETS = [
  'bucket-akademik',
  'bucket-dosen',
  'bucket-materi',
  'bucket-administrasi',
  'bucket-arsip',
];

export const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const FIELD_LIMITS = {
  idMax: 128,
  displayNameMax: 100,
  departmentMax: 100,
  bucketNameMax: 100,
  bucketDescMax: 500,
  folderNameMax: 100,
  fileNameMax: 200,
  detailsMax: 300,
};

export interface BucketSeedDef {
  id: string;
  name: string;
  description: string;
  folders: string[];
  demoFiles: {
    folderName: string;
    name: string;
    extension: string;
    mimeType: string;
    sizeBytes: number;
  }[];
}

export const LILY_SEED_DATA: BucketSeedDef[] = [
  {
    id: 'bucket-akademik',
    name: 'bucket-akademik',
    description: 'Penyimpanan terpusat dokumen akademik mahasiswa, nilai semester, KRS, dan transkrip resmi.',
    folders: ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
    demoFiles: [
      {
        folderName: 'Data_Mahasiswa',
        name: 'Rekap_Mahasiswa_Informatika_2026.xlsx',
        extension: 'xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sizeBytes: 428540,
      },
      {
        folderName: 'Kartu_Rencana_Studi',
        name: 'KRS_Semester_Ganjil_UNPAM.pdf',
        extension: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 284120,
      },
      {
        folderName: 'Transkrip_Nilai',
        name: 'Format_Transkrip_Akademik_2026.docx',
        extension: 'docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sizeBytes: 192400,
      },
    ],
  },
  {
    id: 'bucket-dosen',
    name: 'bucket-dosen',
    description: 'Repositori berkas pengajaran dosen, Rencana Pembelajaran Semester (RPS), dan direktori pengampu.',
    folders: ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
    demoFiles: [
      {
        folderName: 'Data_Dosen',
        name: 'Direktori_Dosen_Pengampu_TI.xlsx',
        extension: 'xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sizeBytes: 315000,
      },
      {
        folderName: 'RPS',
        name: 'RPS_Cloud_Computing_2026.pdf',
        extension: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 642800,
      },
      {
        folderName: 'Materi_Pengajaran',
        name: 'Panduan_Praktikum_AWS_Firebase.docx',
        extension: 'docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sizeBytes: 512300,
      },
    ],
  },
  {
    id: 'bucket-materi',
    name: 'bucket-materi',
    description: 'Kumpulan materi kuliah, modul praktikum, slide presentasi, dan referensi jurnal perkuliahan.',
    folders: ['Materi_Kuliah', 'Modul', 'Presentasi', 'Referensi'],
    demoFiles: [
      {
        folderName: 'Materi_Kuliah',
        name: 'Arsitektur_Cloud_Storage_Pertemuan_01.pptx',
        extension: 'pptx',
        mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        sizeBytes: 2458000,
      },
      {
        folderName: 'Modul',
        name: 'Modul_Keamanan_IAM_Firestore.pdf',
        extension: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1184200,
      },
      {
        folderName: 'Referensi',
        name: 'Catatan_Referensi_Object_Storage.txt',
        extension: 'txt',
        mimeType: 'text/plain',
        sizeBytes: 18450,
      },
    ],
  },
  {
    id: 'bucket-administrasi',
    name: 'bucket-administrasi',
    description: 'Arsip korespondensi surat masuk, surat keluar, dan dokumen tata usaha administrasi fakultas.',
    folders: ['Surat_Masuk', 'Surat_Keluar', 'Dokumen_Administrasi'],
    demoFiles: [
      {
        folderName: 'Surat_Masuk',
        name: 'Undangan_Seminar_Nasional_Cloud.pdf',
        extension: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 356000,
      },
      {
        folderName: 'Surat_Keluar',
        name: 'Surat_Tugas_Asisten_Lab_2026.docx',
        extension: 'docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sizeBytes: 148200,
      },
      {
        folderName: 'Dokumen_Administrasi',
        name: 'Bagan_Struktur_Layanan_TI.png',
        extension: 'png',
        mimeType: 'image/png',
        sizeBytes: 894100,
      },
    ],
  },
  {
    id: 'bucket-arsip',
    name: 'bucket-arsip',
    description: 'Penyimpanan jangka panjang untuk arsip akademik terdahulu, dokumen dosen, dan catatan historis.',
    folders: ['Arsip_Akademik', 'Arsip_Dosen', 'Arsip_Lama'],
    demoFiles: [
      {
        folderName: 'Arsip_Akademik',
        name: 'Kurikulum_Fakultas_Teknik_2023.pdf',
        extension: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1742000,
      },
      {
        folderName: 'Arsip_Dosen',
        name: 'Rekap_BKD_Semester_Genap_2024.xlsx',
        extension: 'xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sizeBytes: 489200,
      },
      {
        folderName: 'Arsip_Lama',
        name: 'Dokumentasi_Server_Kampus_2022.jpg',
        extension: 'jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1320500,
      },
    ],
  },
];
