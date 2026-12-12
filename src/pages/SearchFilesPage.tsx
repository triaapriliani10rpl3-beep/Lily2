import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { FilePreviewModal } from '../components/FilePreviewModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { downloadCloudFile, fetchBuckets, fetchFiles } from '../services/storageService';
import { Bucket, FileItem, SUPPORTED_EXTENSIONS, hasCloudFileContent } from '../types/storage';
import { buildDemoPreviewData } from '../utils/demoPreview';
import { formatBytes, formatDateTime, toDate } from '../utils/formatters';

type SortField = 'date_desc' | 'date_asc' | 'name_asc' | 'name_desc' | 'size_desc' | 'size_asc';

export function SearchFilesPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [buckets, setBuckets] = useState<Bucket[]>([]);

  const [queryText, setQueryText] = useState('');
  const [bucketFilter, setBucketFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('date_desc');
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);

  const loadSearchIndex = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const [bData, fData] = await Promise.all([fetchBuckets(profile), fetchFiles(profile)]);
      if (bData.length === 0) {
        const preview = buildDemoPreviewData(profile.allowedBuckets, profile.role === 'admin');
        setBuckets(preview.buckets);
        setFiles(preview.files);
      } else {
        setBuckets(bData);
        setFiles(fData.filter((f) => f.status === 'active'));
      }
    } catch (err) {
      showToast('error', 'Gagal Memuat Data Pencarian', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [profile, showToast]);

  useEffect(() => {
    loadSearchIndex();
  }, [loadSearchIndex]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;

    const filtered = files.filter((f) => {
      if (bucketFilter !== 'all' && f.bucketId !== bucketFilter) return false;
      if (typeFilter !== 'all' && f.extension.toLowerCase() !== typeFilter) return false;

      if (q) {
        const matchName = f.name.toLowerCase().includes(q);
        const matchFolder = f.folderName.toLowerCase().includes(q);
        const matchBucket = f.bucketName.toLowerCase().includes(q);
        if (!matchName && !matchFolder && !matchBucket) return false;
      }

      const t = toDate(f.createdAt).getTime();
      if (fromTime && t < fromTime) return false;
      if (toTime && t > toTime) return false;
      return true;
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'name_desc':
          return b.name.localeCompare(a.name);
        case 'size_desc':
          return b.sizeBytes - a.sizeBytes;
        case 'size_asc':
          return a.sizeBytes - b.sizeBytes;
        case 'date_asc':
          return toDate(a.createdAt).getTime() - toDate(b.createdAt).getTime();
        case 'date_desc':
        default:
          return toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime();
      }
    });
  }, [files, queryText, bucketFilter, typeFilter, dateFrom, dateTo, sortBy]);

  const handleDownload = async (fileItem: FileItem) => {
    if (!profile) return;
    if (!hasCloudFileContent(fileItem)) {
      showToast('info', 'Data Demo (Metadata)', 'Unggah berkas fisik untuk mengunduh dari cloud.');
      return;
    }
    try {
      const source = await downloadCloudFile(fileItem, profile, 'Search Files');
      showToast(
        'success',
        'Unduhan Siap',
        `${fileItem.name} diambil dari ${source === 'indexeddb' ? 'cache IndexedDB lokal' : 'Cloud Firestore'}.`,
      );
    } catch (err) {
      showToast('error', 'Gagal Mengunduh', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <AppLayout breadcrumbs={[{ label: 'Search Files' }]}>
      <div className="mb-6">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
          Search Files
        </h1>
        <p className="mt-1 text-sm text-[#FBCFE8]/75">
          Cari file secara real-time berdasarkan nama file, folder, bucket, format, dan tanggal upload.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="holo-card mb-6 rounded-2xl p-5 space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#F9B4D8]" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Ketik nama file, nama folder (contoh: KRS, RPS), atau nama bucket..."
            className="holo-input w-full rounded-xl pl-10 pr-4 py-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value)}
            aria-label="Filter Bucket"
            className="holo-input rounded-xl px-3 py-2.5 text-xs font-medium"
          >
            <option value="all">Semua Bucket</option>
            {buckets.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter Tipe File"
            className="holo-input rounded-xl px-3 py-2.5 text-xs font-medium"
          >
            <option value="all">Semua Tipe</option>
            {SUPPORTED_EXTENSIONS.map((ext) => (
              <option key={ext} value={ext}>
                .{ext.toUpperCase()}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Dari Tanggal"
            className="holo-input rounded-xl px-3 py-2.5 text-xs"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Sampai Tanggal"
            className="holo-input rounded-xl px-3 py-2.5 text-xs"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortField)}
            aria-label="Urutkan"
            className="holo-input rounded-xl px-3 py-2.5 text-xs font-medium"
          >
            <option value="date_desc">Terbaru</option>
            <option value="date_asc">Terlama</option>
            <option value="name_asc">Nama (A–Z)</option>
            <option value="name_desc">Nama (Z–A)</option>
            <option value="size_desc">Ukuran Terbesar</option>
            <option value="size_asc">Ukuran Terkecil</option>
          </select>
        </div>
      </div>

      {/* Results Table */}
      <div className="holo-card rounded-2xl overflow-hidden">
        <div className="border-b border-[#F9A8D4]/20 px-5 py-3 flex items-center justify-between text-xs text-[#FBCFE8]/75">
          <span>Hasil Pencarian Real-Time</span>
          <span className="tabular-nums font-medium text-[#F9B4D8]">{results.length} berkas ditemukan</span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-11 rounded-xl bg-[#F9A8D4]/15 animate-pulse" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="p-12 text-center">
            <Search className="mx-auto h-9 w-9 text-[#F9B4D8]" />
            <p className="mt-3 font-serif text-lg font-semibold text-white">
              Tidak Ada Berkas Cocok
            </p>
            <p className="mt-1 text-xs text-[#FBCFE8]/70">
              Coba ubah kata kunci atau reset filter tipe dan tanggal.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F9A8D4]/20 text-[11px] font-semibold text-[#FBCFE8]/75 bg-[#1D0F1C]/65">
                  <th className="py-3 px-4">Nama File</th>
                  <th className="py-3 px-3">Bucket</th>
                  <th className="py-3 px-3">Folder</th>
                  <th className="py-3 px-3">Ukuran</th>
                  <th className="py-3 px-3">Tanggal Upload</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F9A8D4]/15 text-xs">
                {results.map((file) => (
                  <tr key={file.id} className="hover:bg-[#F9A8D4]/10 transition-colors">
                    <td className="py-3 px-4 max-w-[240px]">
                      <p className="font-medium text-white truncate">{file.name}</p>
                      <span className="text-[11px] text-[#FBCFE8]/65">
                        {file.extension.toUpperCase()}
                        {file.isDemo && !hasCloudFileContent(file) ? ' · Data Demo' : ' · Cloud Firestore'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#FCE4EC]/85 whitespace-nowrap">{file.bucketName}</td>
                    <td className="py-3 px-3 text-[#FCE4EC]/85 whitespace-nowrap">{file.folderName}</td>
                    <td className="py-3 px-3 font-mono text-[#F9B4D8] tabular-nums whitespace-nowrap">
                      {formatBytes(file.sizeBytes, 1)}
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
                          title="Unduh"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
      />
    </AppLayout>
  );
}
