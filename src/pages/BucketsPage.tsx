import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Database,
  Edit3,
  Folder,
  FolderOpen,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createBucket,
  deleteBucket,
  fetchBuckets,
  fetchFiles,
  fetchFolders,
  seedDemoEnvironment,
  updateBucketMeta,
} from '../services/storageService';
import { Bucket, FileItem, Folder as FolderType } from '../types/storage';
import { buildDemoPreviewData } from '../utils/demoPreview';
import { formatBytes, formatDateShort } from '../utils/formatters';

export function BucketsPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const isAdmin = profile?.role === 'admin';

  const [loading, setLoading] = useState(true);
  const [isLocalPreview, setIsLocalPreview] = useState(false);
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBucket, setEditingBucket] = useState<Bucket | null>(null);
  const [bucketName, setBucketName] = useState('');
  const [bucketDesc, setBucketDesc] = useState('');
  const [bucketCapGB, setBucketCapGB] = useState(5);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [deletingBucket, setDeletingBucket] = useState<Bucket | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const [bData, fldData, fData] = await Promise.all([
        fetchBuckets(profile),
        fetchFolders(profile),
        fetchFiles(profile),
      ]);
      if (bData.length === 0) {
        const preview = buildDemoPreviewData(profile.allowedBuckets, isAdmin);
        setBuckets(preview.buckets);
        setFolders(preview.folders);
        setFiles(preview.files);
        setIsLocalPreview(true);
      } else {
        setBuckets(bData);
        setFolders(fldData);
        setFiles(fData.filter((f) => f.status === 'active'));
        setIsLocalPreview(false);
      }
    } catch (err) {
      showToast('error', 'Gagal Memuat Bucket', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [profile, isAdmin, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingBucket(null);
    setBucketName('');
    setBucketDesc('');
    setBucketCapGB(5);
    setModalOpen(true);
  };

  const openEditModal = (b: Bucket) => {
    setEditingBucket(b);
    setBucketName(b.name);
    setBucketDesc(b.description);
    setBucketCapGB(Math.max(1, Math.round(b.capacityBytes / (1024 * 1024 * 1024))));
    setModalOpen(true);
  };

  const handleSaveBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (bucketName.trim().length < 2) {
      showToast('error', 'Nama Bucket Tidak Valid', 'Masukkan minimal 2 karakter.');
      return;
    }

    setSaving(true);
    try {
      if (isLocalPreview) {
        await seedDemoEnvironment(profile);
      }
      if (editingBucket) {
        await updateBucketMeta(
          editingBucket.id,
          {
            name: bucketName.trim(),
            description: bucketDesc.trim(),
            capacityBytes: Math.max(1, bucketCapGB) * 1024 * 1024 * 1024,
          },
          profile,
        );
        showToast('success', 'Bucket Diperbarui');
      } else {
        await createBucket(
          { name: bucketName, description: bucketDesc, capacityGB: bucketCapGB },
          profile,
        );
        showToast('success', 'Bucket Dibuat');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast('error', 'Gagal Menyimpan Bucket', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBucket || !profile) return;
    setDeleteBusy(true);
    try {
      if (isLocalPreview) {
        await seedDemoEnvironment(profile);
      }
      await deleteBucket(deletingBucket, profile);
      showToast('success', 'Bucket Dihapus', `${deletingBucket.name} telah dihapus.`);
      setDeletingBucket(null);
      await loadData();
    } catch (err) {
      showToast('error', 'Gagal Menghapus Bucket', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSeed = async () => {
    if (!profile) return;
    setSeeding(true);
    try {
      await seedDemoEnvironment(profile);
      showToast('success', '5 Bucket Utama Tersimpan ke Cloud Firestore');
      await loadData();
    } catch (err) {
      showToast('error', 'Gagal Memasang Bucket Demo', err instanceof Error ? err.message : undefined);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AppLayout breadcrumbs={[{ label: 'My Buckets' }]}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
            Cloud Storage Buckets
          </h1>
          <p className="mt-1 text-sm text-[#FBCFE8]/75">
            Daftar bucket penyimpanan objek beserta struktur folder dan kapasitasnya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && isLocalPreview && (
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="btn-holo-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0"
            >
              {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-[#F9B4D8]" />}
              Simpan 5 Bucket Demo ke Cloud
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Buat Bucket Baru
            </button>
          )}
        </div>
      </div>

      {!loading && isLocalPreview && (
        <div className="holo-card mb-6 rounded-2xl border-[#F472B6]/45 px-5 py-3.5 text-xs sm:text-sm text-[#FCE4EC]">
          <strong className="text-white">Preview Data Demo:</strong> 5 bucket di bawah ini sedang ditampilkan sebagai pratinjau lokal.{' '}
          {isAdmin
            ? 'Klik "Simpan 5 Bucket Demo ke Cloud" di atas agar seluruh bucket & folder tersimpan permanen di Firestore.'
            : 'Admin dapat menyinkronkan data demo ini ke Cloud Firestore.'}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="holo-card h-64 rounded-2xl p-6 animate-pulse">
              <div className="h-5 w-40 rounded bg-[#F9A8D4]/25" />
              <div className="mt-3 h-3 w-full rounded bg-[#F472B6]/20" />
              <div className="mt-2 h-3 w-2/3 rounded bg-[#F472B6]/15" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {buckets.map((bucket) => {
            const bucketFolders = folders.filter((fld) => fld.bucketId === bucket.id);
            const bucketFiles = files.filter((f) => f.bucketId === bucket.id);
            const usedBytes = bucketFiles.reduce((sum, f) => sum + f.sizeBytes, 0);
            const pct = Math.min(100, (usedBytes / Math.max(1, bucket.capacityBytes)) * 100);

            return (
              <article
                key={bucket.id}
                className="holo-card-interactive flex flex-col justify-between rounded-2xl p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F9B4D8]/30 to-[#F472B6]/30 border border-[#F9A8D4]/40 text-[#F9B4D8]">
                        <Database className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-serif text-lg font-semibold text-white truncate">
                          {bucket.name}
                        </h2>
                        <p className="text-xs text-[#FBCFE8]/65 tabular-nums">
                          Dibuat {formatDateShort(bucket.createdAt)}
                        </p>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(bucket)}
                          className="rounded-lg p-1.5 text-[#FCE4EC]/70 hover:bg-[#F9A8D4]/20 hover:text-white transition-colors"
                          aria-label={`Edit ${bucket.name}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingBucket(bucket)}
                          className="rounded-lg p-1.5 text-[#FCE4EC]/70 hover:bg-rose-500/20 hover:text-rose-300 transition-colors"
                          aria-label={`Hapus ${bucket.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-4 text-xs text-[#FCE4EC]/80 leading-relaxed line-clamp-2">
                    {bucket.description || 'Tidak ada deskripsi bucket.'}
                  </p>

                  <div className="mt-4 flex items-center justify-between text-xs text-[#FBCFE8]/80 tabular-nums">
                    <span>{bucketFiles.length} file · {bucketFolders.length} folder</span>
                    <span className="font-mono text-[#F9B4D8]">
                      {formatBytes(usedBytes, 1)} / {formatBytes(bucket.capacityBytes, 0)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#160A14] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F9B4D8] via-[#F472B6] to-[#F472B6]"
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#F9A8D4]/15">
                    <p className="text-[11px] font-medium text-[#FBCFE8]/70 mb-2">
                      Daftar Folder ({bucketFolders.length})
                    </p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[#FCE4EC]/90">
                      {bucketFolders.map((fld) => (
                        <span key={fld.id} className="inline-flex items-center gap-1">
                          <Folder className="h-3.5 w-3.5 text-[#F472B6]" />
                          {fld.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <Link
                  to={`/files?bucket=${bucket.id}`}
                  className="btn-holo-cute mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
                >
                  <FolderOpen className="h-4 w-4" />
                  Buka Bucket
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Bucket Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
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
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-[#F9B4D8]" />
                  <h2 className="font-serif text-lg font-semibold text-white">
                    {editingBucket ? 'Edit Bucket' : 'Buat Bucket Baru'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-holo-glass rounded-full p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveBucket} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">Nama Bucket</label>
                  <input
                    type="text"
                    value={bucketName}
                    onChange={(e) => setBucketName(e.target.value)}
                    disabled={Boolean(editingBucket)}
                    placeholder="contoh: bucket-penelitian"
                    maxLength={100}
                    required
                    className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">Deskripsi</label>
                  <textarea
                    rows={3}
                    value={bucketDesc}
                    onChange={(e) => setBucketDesc(e.target.value)}
                    placeholder="Jelaskan kegunaan bucket ini..."
                    maxLength={500}
                    className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">Kapasitas (GB)</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={bucketCapGB}
                    onChange={(e) => setBucketCapGB(Number(e.target.value))}
                    className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-holo-glass rounded-xl px-4 py-2 text-sm font-medium"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Simpan
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deletingBucket)}
        title="Hapus Bucket"
        description={`Apakah Anda yakin ingin menghapus bucket "${deletingBucket?.name}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Bucket"
        danger
        loading={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingBucket(null)}
      />
    </AppLayout>
  );
}
