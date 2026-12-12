import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchFiles, permanentlyDeleteFile, restoreFile } from '../services/storageService';
import { FileItem } from '../types/storage';
import { formatBytes, formatDateTime } from '../utils/formatters';

export function TrashPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [trashedFiles, setTrashedFiles] = useState<FileItem[]>([]);
  const [targetDelete, setTargetDelete] = useState<FileItem | null>(null);
  const [busy, setBusy] = useState(false);

  const loadTrash = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const all = await fetchFiles(profile);
      setTrashedFiles(all.filter((f) => f.status === 'trashed'));
    } catch (err) {
      showToast('error', 'Gagal Memuat Trash', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [profile, showToast]);

  useEffect(() => {
    loadTrash();
  }, [loadTrash]);

  const handleRestore = async (file: FileItem) => {
    if (!profile) return;
    try {
      await restoreFile(file, profile);
      showToast('success', 'File Dipulihkan', `${file.name} dikembalikan ke ${file.folderName}.`);
      await loadTrash();
    } catch (err) {
      showToast('error', 'Gagal Memulihkan', err instanceof Error ? err.message : undefined);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (!targetDelete || !profile) return;
    setBusy(true);
    try {
      await permanentlyDeleteFile(targetDelete, profile);
      showToast('success', 'Dihapus Permanen', `${targetDelete.name} telah dihapus dari sistem.`);
      setTargetDelete(null);
      await loadTrash();
    } catch (err) {
      showToast('error', 'Gagal Menghapus Permanen', err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const canManage = (f: FileItem) => profile?.role === 'admin' || f.uploaderId === profile?.uid;

  return (
    <AppLayout breadcrumbs={[{ label: 'Trash' }]}>
      <div className="mb-6">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">Trash</h1>
        <p className="mt-1 text-sm text-[#FBCFE8]/75">
          Pulihkan berkas yang terhapus atau hapus permanen dari Cloud Firestore &amp; cache lokal.
        </p>
      </div>

      <div className="holo-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-11 rounded-xl bg-[#F9A8D4]/15 animate-pulse" />
            ))}
          </div>
        ) : trashedFiles.length === 0 ? (
          <div className="p-12 text-center">
            <Trash2 className="mx-auto h-9 w-9 text-[#F9B4D8]" />
            <p className="mt-3 font-serif text-lg font-semibold text-white">Trash Kosong</p>
            <p className="mt-1 text-xs text-[#FBCFE8]/70">
              Tidak ada berkas yang berada di keranjang sampah saat ini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F9A8D4]/20 text-[11px] font-semibold text-[#FBCFE8]/75 bg-[#1D0F1C]/65">
                  <th className="py-3 px-4">Nama File</th>
                  <th className="py-3 px-3">Lokasi Asal</th>
                  <th className="py-3 px-3">Ukuran</th>
                  <th className="py-3 px-3">Dihapus</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F9A8D4]/15 text-xs">
                {trashedFiles.map((file) => (
                  <tr key={file.id} className="hover:bg-[#F9A8D4]/10 transition-colors">
                    <td className="py-3 px-4 font-medium text-white">{file.name}</td>
                    <td className="py-3 px-3 text-[#FCE4EC]/85">
                      {file.bucketName} / {file.folderName}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#F9B4D8] tabular-nums">
                      {formatBytes(file.sizeBytes, 1)}
                    </td>
                    <td className="py-3 px-3 text-[#FBCFE8]/65 tabular-nums">
                      {formatDateTime(file.updatedAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {canManage(file) && (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRestore(file)}
                            className="btn-holo-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium"
                          >
                            <RotateCcw className="h-3.5 w-3.5 text-[#F9B4D8]" />
                            Pulihkan
                          </button>
                          <button
                            type="button"
                            onClick={() => setTargetDelete(file)}
                            className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#FB7185] to-[#E11D48] px-2.5 py-1.5 text-xs font-medium text-white shadow-sm hover:brightness-110 transition-all active:scale-95"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus Permanen
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(targetDelete)}
        title="Hapus File Permanen"
        description={`File "${targetDelete?.name}" akan dihapus permanen dari database dan Firebase Storage. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Permanen"
        danger
        loading={busy}
        onConfirm={handleConfirmPermanentDelete}
        onCancel={() => setTargetDelete(null)}
      />
    </AppLayout>
  );
}
