import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Database,
  Download,
  Edit3,
  Eye,
  FileText,
  Folder,
  FolderInput,
  FolderPlus,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { ConfirmModal } from '../components/ConfirmModal';
import { FilePreviewModal } from '../components/FilePreviewModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createFolder,
  deleteFolder,
  downloadCloudFile,
  fetchBuckets,
  fetchFiles,
  fetchFolders,
  moveFileToFolder,
  renameFile,
  renameFolder,
  seedDemoEnvironment,
  trashFile,
  uploadFileToCloud,
} from '../services/storageService';
import {
  Bucket,
  FileItem,
  Folder as FolderType,
  SUPPORTED_EXTENSIONS,
  hasCloudFileContent,
} from '../types/storage';
import { buildDemoPreviewData } from '../utils/demoPreview';
import { formatBytes, formatDateTime, validateFileUpload } from '../utils/formatters';

interface UploadQueueItem {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

export function FileManagerPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = profile?.role === 'admin';
  const paramBucketId = searchParams.get('bucket') || '';

  const [loading, setLoading] = useState(true);
  const [isLocalPreview, setIsLocalPreview] = useState(false);
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);

  const [selectedBucketId, setSelectedBucketId] = useState(paramBucketId);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [inlineSearch, setInlineSearch] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);

  // Modals
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<FolderType | null>(null);
  const [folderNameInput, setFolderNameInput] = useState('');
  const [folderBusy, setFolderBusy] = useState(false);
  const [deletingFolder, setDeletingFolder] = useState<FolderType | null>(null);

  const [renamingFile, setRenamingFile] = useState<FileItem | null>(null);
  const [fileNameInput, setFileNameInput] = useState('');
  const [movingFile, setMovingFile] = useState<FileItem | null>(null);
  const [moveTargetFolderId, setMoveTargetFolderId] = useState('root');
  const [trashingFile, setTrashingFile] = useState<FileItem | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadAll = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const bList = await fetchBuckets(profile);

      if (bList.length === 0) {
        const preview = buildDemoPreviewData(profile.allowedBuckets, isAdmin);
        setBuckets(preview.buckets);
        const activeBucketId =
          preview.buckets.find((b) => b.id === (paramBucketId || selectedBucketId))?.id ||
          preview.buckets[0]?.id ||
          '';
        setSelectedBucketId(activeBucketId);
        setFolders(preview.folders.filter((fld) => fld.bucketId === activeBucketId));
        setFiles(preview.files.filter((f) => f.bucketId === activeBucketId));
        setIsLocalPreview(true);
      } else {
        setBuckets(bList);
        setIsLocalPreview(false);
        const activeBucketId =
          bList.find((b) => b.id === (paramBucketId || selectedBucketId))?.id || bList[0]?.id || '';
        setSelectedBucketId(activeBucketId);

        if (activeBucketId) {
          const [fldList, fList] = await Promise.all([
            fetchFolders(profile, activeBucketId),
            fetchFiles(profile, activeBucketId),
          ]);
          setFolders(fldList);
          setFiles(fList.filter((f) => f.status === 'active'));
        } else {
          setFolders([]);
          setFiles([]);
        }
      }
    } catch (err) {
      showToast('error', 'Gagal Memuat Berkas', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [profile, isAdmin, paramBucketId, selectedBucketId, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeBucket = useMemo(
    () => buckets.find((b) => b.id === selectedBucketId) || null,
    [buckets, selectedBucketId],
  );

  const activeFolder = useMemo(
    () => folders.find((fld) => fld.id === selectedFolderId) || null,
    [folders, selectedFolderId],
  );

  const filteredFiles = useMemo(() => {
    const q = inlineSearch.trim().toLowerCase();
    return files.filter((f) => {
      if (selectedFolderId !== 'all' && f.folderId !== selectedFolderId) return false;
      if (typeFilter !== 'all' && f.extension.toLowerCase() !== typeFilter) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.folderName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [files, selectedFolderId, typeFilter, inlineSearch]);

  const handleSelectBucket = (id: string) => {
    setSelectedBucketId(id);
    setSelectedFolderId('all');
    setSearchParams({ bucket: id });
  };

  const handleFilesUpload = async (fileList: FileList | File[]) => {
    if (!profile || !activeBucket) {
      showToast('error', 'Pilih Bucket Terlebih Dahulu', 'Tidak ada bucket aktif untuk menerima upload.');
      return;
    }

    if (isLocalPreview) {
      if (!isAdmin) {
        showToast('error', 'Bucket Belum Diaktifkan', 'Hubungi Admin untuk menyimpan 5 bucket ke Cloud Firestore terlebih dahulu.');
        return;
      }
      await seedDemoEnvironment(profile);
    }

    const incomingFiles = Array.from(fileList);
    if (incomingFiles.length === 0) return;

    const targetFolder = selectedFolderId === 'all' ? folders[0] || null : activeFolder;

    for (const file of incomingFiles) {
      const check = validateFileUpload(file);
      const qId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      if (!check.valid) {
        setUploadQueue((prev) => [
          ...prev,
          { id: qId, name: file.name, progress: 0, status: 'error', error: check.error },
        ]);
        showToast('error', `Gagal Validasi: ${file.name}`, check.error);
        continue;
      }

      setUploadQueue((prev) => [...prev, { id: qId, name: file.name, progress: 5, status: 'uploading' }]);

      try {
        await uploadFileToCloud({
          file,
          bucket: activeBucket,
          folder: targetFolder,
          actor: profile,
          onProgress: (pct) => {
            setUploadQueue((prev) =>
              prev.map((item) => (item.id === qId ? { ...item, progress: pct } : item)),
            );
          },
        });
        setUploadQueue((prev) =>
          prev.map((item) => (item.id === qId ? { ...item, progress: 100, status: 'done' } : item)),
        );
        showToast('success', 'Upload Berhasil', `${file.name} dipecah & disimpan ke Cloud Firestore.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan potongan data ke Cloud Firestore.';
        setUploadQueue((prev) =>
          prev.map((item) => (item.id === qId ? { ...item, status: 'error', error: msg } : item)),
        );
        showToast('error', `Upload Gagal: ${file.name}`, msg);
      }
    }

    await loadAll();
  };

  const handleDownload = async (fileItem: FileItem) => {
    if (!profile) return;
    if (!hasCloudFileContent(fileItem)) {
      showToast(
        'info',
        'Data Demo (Metadata)',
        'File demo belum memiliki isi data di cloud. Unggah file asli untuk mengunduh.',
      );
      return;
    }
    try {
      const source = await downloadCloudFile(fileItem, profile, 'File Manager');
      showToast(
        'success',
        'Unduhan Siap',
        `${fileItem.name} diambil dari ${source === 'indexeddb' ? 'cache IndexedDB lokal' : 'Cloud Firestore'}.`,
      );
    } catch (err) {
      showToast('error', 'Gagal Mengunduh', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeBucket) return;
    if (!folderNameInput.trim()) return;
    setFolderBusy(true);
    try {
      if (isLocalPreview) {
        if (!isAdmin) {
          throw new Error('Hubungi Admin untuk menyimpan struktur bucket ke Cloud Firestore terlebih dahulu.');
        }
        await seedDemoEnvironment(profile);
      }
      if (editingFolder) {
        await renameFolder(editingFolder, folderNameInput, profile);
        showToast('success', 'Folder Diubah Nama');
      } else {
        await createFolder(activeBucket, folderNameInput, profile);
        showToast('success', 'Folder Baru Dibuat');
      }
      setFolderModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast('error', 'Gagal Memproses Folder', err instanceof Error ? err.message : undefined);
    } finally {
      setFolderBusy(false);
    }
  };

  const handleConfirmDeleteFolder = async () => {
    if (!deletingFolder || !profile) return;
    setActionBusy(true);
    try {
      if (isLocalPreview) {
        if (!isAdmin) {
          throw new Error('Hubungi Admin untuk menyimpan data awal ke Cloud Firestore terlebih dahulu.');
        }
        await seedDemoEnvironment(profile);
      }
      await deleteFolder(deletingFolder, profile);
      if (selectedFolderId === deletingFolder.id) setSelectedFolderId('all');
      showToast('success', 'Folder Dihapus');
      setDeletingFolder(null);
      await loadAll();
    } catch (err) {
      showToast('error', 'Gagal Menghapus Folder', err instanceof Error ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmRenameFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingFile || !profile || !fileNameInput.trim()) return;
    setActionBusy(true);
    try {
      if (isLocalPreview) {
        if (!isAdmin) {
          throw new Error('Hubungi Admin untuk menyimpan data awal ke Cloud Firestore terlebih dahulu.');
        }
        await seedDemoEnvironment(profile);
      }
      await renameFile(renamingFile, fileNameInput, profile);
      showToast('success', 'Nama File Diperbarui');
      setRenamingFile(null);
      await loadAll();
    } catch (err) {
      showToast('error', 'Gagal Mengubah Nama', err instanceof Error ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmMoveFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movingFile || !profile) return;
    setActionBusy(true);
    try {
      if (isLocalPreview) {
        if (!isAdmin) {
          throw new Error('Hubungi Admin untuk menyimpan data awal ke Cloud Firestore terlebih dahulu.');
        }
        await seedDemoEnvironment(profile);
      }
      const target = folders.find((f) => f.id === moveTargetFolderId) || null;
      await moveFileToFolder(movingFile, target, profile);
      showToast('success', 'File Dipindahkan');
      setMovingFile(null);
      await loadAll();
    } catch (err) {
      showToast('error', 'Gagal Memindahkan File', err instanceof Error ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmTrashFile = async () => {
    if (!trashingFile || !profile) return;
    setActionBusy(true);
    try {
      if (isLocalPreview) {
        if (!isAdmin) {
          throw new Error('Hubungi Admin untuk menyimpan data awal ke Cloud Firestore terlebih dahulu.');
        }
        await seedDemoEnvironment(profile);
      }
      await trashFile(trashingFile, profile);
      showToast('success', 'Dipindahkan ke Trash', `${trashingFile.name} dapat dipulihkan dari menu Trash.`);
      setTrashingFile(null);
      await loadAll();
    } catch (err) {
      showToast('error', 'Gagal Menghapus File', err instanceof Error ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  const canModifyFolder = (fld: FolderType) => isAdmin || fld.createdBy === profile?.uid;
  const canModifyFile = (f: FileItem) => isAdmin || f.uploaderId === profile?.uid;

  return (
    <AppLayout
      breadcrumbs={[
        { label: 'My Buckets', to: '/buckets' },
        { label: activeBucket?.name || 'File Manager' },
      ]}
    >
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
            File Manager &amp; Upload
          </h1>
          <p className="mt-1 text-sm text-[#FBCFE8]/75">
            Kelola folder kategori dan unggah dokumen langsung ke Firebase Storage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#F9B4D8]" />
            <input
              type="text"
              value={inlineSearch}
              onChange={(e) => setInlineSearch(e.target.value)}
              placeholder="Cari nama file..."
              aria-label="Cari file dalam bucket"
              className="holo-input w-44 sm:w-52 rounded-xl pl-8 pr-3 py-2.5 text-sm"
            />
          </div>

          <select
            value={selectedBucketId}
            onChange={(e) => handleSelectBucket(e.target.value)}
            aria-label="Pilih Bucket"
            className="holo-input rounded-xl px-3.5 py-2.5 text-sm font-medium"
          >
            {buckets.length === 0 ? (
              <option value="">Tidak ada bucket</option>
            ) : (
              buckets.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            disabled={!activeBucket}
            onClick={() => {
              setEditingFolder(null);
              setFolderNameInput('');
              setFolderModalOpen(true);
            }}
            className="btn-holo-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-50 whitespace-nowrap"
          >
            <FolderPlus className="h-4 w-4 text-[#F9B4D8]" />
            Buat Folder
          </button>

          <button
            type="button"
            disabled={!activeBucket}
            onClick={() => fileInputRef.current?.click()}
            className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm disabled:opacity-50 whitespace-nowrap"
          >
            <UploadCloud className="h-4 w-4" />
            Upload File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={SUPPORTED_EXTENSIONS.map((ext) => `.${ext}`).join(',')}
            onChange={(e) => {
              if (e.target.files) handleFilesUpload(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>
      </div>

      {/* Holographic Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files) handleFilesUpload(e.dataTransfer.files);
        }}
        className={`mb-6 rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
          dragOver
            ? 'border-[#F9B4D8] bg-[#F472B6]/20 shadow-[0_0_28px_rgba(232,121,249,0.28)]'
            : 'holo-card border-[#F9A8D4]/35 hover:border-[#F472B6]/70'
        }`}
      >
        <UploadCloud className="mx-auto h-7 w-7 text-[#F9B4D8]" />
        <p className="mt-2 text-sm font-medium text-white">
          Tarik &amp; lepaskan banyak file di sini, atau{' '}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-[#F9B4D8] underline hover:text-[#D8B4FE]"
          >
            pilih dari perangkat
          </button>
        </p>
        <p className="mt-1 text-xs text-[#FBCFE8]/70">
          Target: {activeBucket?.name || '—'} /{' '}
          {selectedFolderId === 'all' ? folders[0]?.name || 'Root' : activeFolder?.name || 'Root'} · Format:{' '}
          PDF, DOCX, XLSX, JPG, JPEG, PNG, PPTX, TXT (Maks. 15 MB · Cloud Firestore + Cache IndexedDB)
        </p>

        {uploadQueue.length > 0 && (
          <div className="mt-4 max-w-xl mx-auto space-y-2 text-left">
            {uploadQueue.map((item) => (
              <div
                key={item.id}
                className="holo-card rounded-xl px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-white truncate">{item.name}</span>
                  <span className="font-mono text-[#F9B4D8] tabular-nums">
                    {item.status === 'error' ? 'Gagal' : `${item.progress}%`}
                  </span>
                </div>
                {item.status === 'error' ? (
                  <p className="mt-1 text-[11px] text-rose-300">{item.error}</p>
                ) : (
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#160A14] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F9B4D8] to-[#F472B6] transition-all"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Split: Folder List + File Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Folders Sidebar */}
        <section className="holo-card lg:col-span-3 rounded-2xl p-4 h-fit">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="font-serif text-base font-semibold text-white">Folder</h2>
            <span className="text-xs text-[#FBCFE8]/70 tabular-nums">{folders.length}</span>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedFolderId('all')}
              className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                selectedFolderId === 'all'
                  ? 'bg-gradient-to-r from-[#F9B4D8]/30 to-[#F472B6]/30 text-white border border-[#F9A8D4]/40'
                  : 'text-[#FCE4EC]/75 hover:bg-[#F9A8D4]/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-[#F9B4D8]" />
                Semua Folder
              </span>
              <span className="tabular-nums">{files.length}</span>
            </button>

            {folders.map((fld) => {
              const count = files.filter((f) => f.folderId === fld.id).length;
              return (
                <div
                  key={fld.id}
                  className={`group flex items-center justify-between rounded-xl px-2 py-1.5 transition-all ${
                    selectedFolderId === fld.id
                      ? 'bg-gradient-to-r from-[#F9B4D8]/30 to-[#F472B6]/30 text-white border border-[#F9A8D4]/40'
                      : 'text-[#FCE4EC]/80 hover:bg-[#F9A8D4]/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedFolderId(fld.id)}
                    className="flex-1 flex items-center gap-2 text-left text-xs font-medium px-1 py-0.5 min-w-0"
                  >
                    <Folder className="h-3.5 w-3.5 shrink-0 text-[#F472B6]" />
                    <span className="truncate">{fld.name}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] text-[#FBCFE8]/60 tabular-nums px-1">{count}</span>
                    {canModifyFolder(fld) && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFolder(fld);
                            setFolderNameInput(fld.name);
                            setFolderModalOpen(true);
                          }}
                          className="rounded p-1 text-[#FCE4EC]/60 hover:bg-[#F9A8D4]/20 hover:text-white"
                          aria-label={`Ubah nama folder ${fld.name}`}
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingFolder(fld)}
                          className="rounded p-1 text-[#FCE4EC]/60 hover:bg-rose-500/20 hover:text-rose-300"
                          aria-label={`Hapus folder ${fld.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Files Table */}
        <section className="holo-card lg:col-span-9 rounded-2xl overflow-hidden">
          {/* Type Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F9A8D4]/20 px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === 'all'
                    ? 'btn-holo-cute'
                    : 'bg-[#231120]/80 text-[#FCE4EC]/80 border border-[#F9A8D4]/20 hover:border-[#F472B6]/60'
                }`}
              >
                Semua
              </button>
              {SUPPORTED_EXTENSIONS.map((ext) => (
                <button
                  key={ext}
                  type="button"
                  onClick={() => setTypeFilter(ext)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium uppercase transition-all ${
                    typeFilter === ext
                      ? 'btn-holo-cute'
                      : 'bg-[#231120]/80 text-[#FCE4EC]/80 border border-[#F9A8D4]/20 hover:border-[#F472B6]/60'
                  }`}
                >
                  {ext}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#FBCFE8]/75 tabular-nums">
              {filteredFiles.length} berkas
            </span>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-11 rounded-xl bg-[#F9A8D4]/15 animate-pulse" />
              ))}
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="mx-auto h-9 w-9 text-[#F9B4D8]" />
              <p className="mt-3 font-serif text-lg font-semibold text-white">
                Belum Ada Berkas di Folder Ini
              </p>
              <p className="mt-1 text-xs text-[#FBCFE8]/70">
                Unggah berkas baru menggunakan tombol Upload File atau seret file ke kotak di atas.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F9A8D4]/20 text-[11px] font-semibold text-[#FBCFE8]/75 bg-[#1D0F1C]/65">
                    <th className="py-3 px-4">Nama File</th>
                    <th className="py-3 px-3">Folder</th>
                    <th className="py-3 px-3">Ukuran</th>
                    <th className="py-3 px-3">Uploader</th>
                    <th className="py-3 px-3">Diunggah</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F9A8D4]/15 text-xs">
                  {filteredFiles.map((file) => (
                    <tr key={file.id} className="hover:bg-[#F9A8D4]/10 transition-colors">
                      <td className="py-3 px-4 max-w-[240px]">
                        <button
                          type="button"
                          onClick={() => setPreviewFile(file)}
                          className="text-left font-medium text-white hover:text-[#F9B4D8] truncate block w-full"
                        >
                          {file.name}
                        </button>
                        <span className="text-[11px] text-[#FBCFE8]/65">
                          {file.extension.toUpperCase()}
                          {file.isDemo && !hasCloudFileContent(file) ? ' · Data Demo (Metadata)' : ' · Cloud Firestore'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#FCE4EC]/85 whitespace-nowrap">{file.folderName}</td>
                      <td className="py-3 px-3 font-mono text-[#F9B4D8] tabular-nums whitespace-nowrap">
                        {formatBytes(file.sizeBytes, 1)}
                      </td>
                      <td className="py-3 px-3 text-[#FCE4EC]/85 truncate max-w-[140px]">
                        {file.uploaderName}
                      </td>
                      <td className="py-3 px-3 text-[#FBCFE8]/65 tabular-nums whitespace-nowrap">
                        {formatDateTime(file.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewFile(file)}
                            className="rounded-lg p-1.5 text-[#FCE4EC]/75 hover:bg-[#F9A8D4]/20 hover:text-white transition-colors"
                            title="Preview"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(file)}
                            className="rounded-lg p-1.5 text-[#FCE4EC]/75 hover:bg-[#F9A8D4]/20 hover:text-white transition-colors"
                            title="Download"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {canModifyFile(file) && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingFile(file);
                                  setFileNameInput(file.name);
                                }}
                                className="rounded-lg p-1.5 text-[#FCE4EC]/75 hover:bg-[#F9A8D4]/20 hover:text-white transition-colors"
                                title="Rename"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMovingFile(file);
                                  setMoveTargetFolderId(file.folderId);
                                }}
                                className="rounded-lg p-1.5 text-[#FCE4EC]/75 hover:bg-[#F9A8D4]/20 hover:text-white transition-colors"
                                title="Pindahkan ke Folder"
                              >
                                <FolderInput className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setTrashingFile(file)}
                                className="rounded-lg p-1.5 text-[#FCE4EC]/75 hover:bg-rose-500/20 hover:text-rose-300 transition-colors"
                                title="Hapus ke Trash"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Folder Create / Rename Modal */}
      <AnimatePresence>
        {folderModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFolderModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#180A15]/75 backdrop-blur-md p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 12 }}
              transition={{ type: 'spring', stiffness: 330, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="holo-modal w-full max-w-md rounded-3xl p-6 text-[#FFFDFD]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#F9B4D8]" />
                  <h2 className="font-serif text-lg font-semibold text-white">
                    {editingFolder ? 'Ubah Nama Folder' : 'Buat Folder Baru'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(false)}
                  className="btn-holo-glass rounded-full p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveFolder} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">Nama Folder</label>
                  <input
                    type="text"
                    value={folderNameInput}
                    onChange={(e) => setFolderNameInput(e.target.value)}
                    placeholder="Contoh: Laporan_Praktikum"
                    maxLength={100}
                    required
                    className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFolderModalOpen(false)}
                    className="btn-holo-glass rounded-xl px-4 py-2 text-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={folderBusy}
                    className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm"
                  >
                    {folderBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Simpan
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rename File Modal */}
      <AnimatePresence>
        {renamingFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRenamingFile(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#180A15]/75 backdrop-blur-md p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 12 }}
              transition={{ type: 'spring', stiffness: 330, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="holo-modal w-full max-w-md rounded-3xl p-6 text-[#FFFDFD]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#F9B4D8]" />
                  <h2 className="font-serif text-lg font-semibold text-white">Ubah Nama File</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setRenamingFile(null)}
                  className="btn-holo-glass rounded-full p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleConfirmRenameFile} className="mt-4 space-y-4">
                <input
                  type="text"
                  value={fileNameInput}
                  onChange={(e) => setFileNameInput(e.target.value)}
                  maxLength={200}
                  required
                  className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRenamingFile(null)}
                    className="btn-holo-glass rounded-xl px-4 py-2 text-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm"
                  >
                    {actionBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Simpan
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Move File Modal */}
      <AnimatePresence>
        {movingFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMovingFile(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#180A15]/75 backdrop-blur-md p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 12 }}
              transition={{ type: 'spring', stiffness: 330, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="holo-modal w-full max-w-md rounded-3xl p-6 text-[#FFFDFD]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#F9B4D8]" />
                  <h2 className="font-serif text-lg font-semibold text-white">Pindahkan File</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMovingFile(null)}
                  className="btn-holo-glass rounded-full p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleConfirmMoveFile} className="mt-4 space-y-4">
                <p className="text-xs text-[#FCE4EC]/80">
                  Pilih folder tujuan untuk <strong className="text-white">{movingFile.name}</strong> di {activeBucket?.name}:
                </p>
                <select
                  value={moveTargetFolderId}
                  onChange={(e) => setMoveTargetFolderId(e.target.value)}
                  className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option value="root">Root Bucket</option>
                  {folders.map((fld) => (
                    <option key={fld.id} value={fld.id}>
                      {fld.name}
                    </option>
                  ))}
                </select>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setMovingFile(null)}
                    className="btn-holo-glass rounded-xl px-4 py-2 text-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm"
                  >
                    {actionBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Pindahkan
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deletingFolder)}
        title="Hapus Folder"
        description={`Hapus folder "${deletingFolder?.name}"? Pastikan folder tidak lagi digunakan.`}
        confirmLabel="Hapus Folder"
        danger
        loading={actionBusy}
        onConfirm={handleConfirmDeleteFolder}
        onCancel={() => setDeletingFolder(null)}
      />

      <ConfirmModal
        open={Boolean(trashingFile)}
        title="Pindahkan ke Trash"
        description={`Pindahkan "${trashingFile?.name}" ke Trash? Anda masih dapat memulihkannya nanti.`}
        confirmLabel="Pindahkan ke Trash"
        danger
        loading={actionBusy}
        onConfirm={handleConfirmTrashFile}
        onCancel={() => setTrashingFile(null)}
      />

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
      />
    </AppLayout>
  );
}
