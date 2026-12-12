import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  CloudUpload,
  Database,
  FileText,
  Folder,
  HardDrive,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '../components/AppLayout';
import { LilyBloomPopup } from '../components/LilyBloomPopup';
import { LilyHologramCanvas } from '../components/LilyHologramCanvas';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchActivityLogs,
  fetchBuckets,
  fetchFiles,
  fetchFolders,
  seedDemoEnvironment,
} from '../services/storageService';
import { ActivityLog, Bucket, FileItem, Folder as FolderType, hasCloudFileContent } from '../types/storage';
import { buildDemoPreviewData } from '../utils/demoPreview';
import { formatBytes, formatDateTime, getActionLabel } from '../utils/formatters';

export function DashboardPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [isLocalPreview, setIsLocalPreview] = useState(false);
  const [lilyPopupOpen, setLilyPopupOpen] = useState(false);
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  const loadDashboard = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const [bData, fldData, fData, logData] = await Promise.all([
        fetchBuckets(profile),
        fetchFolders(profile),
        fetchFiles(profile),
        fetchActivityLogs(profile),
      ]);

      if (bData.length === 0) {
        const preview = buildDemoPreviewData(profile.allowedBuckets, profile.role === 'admin');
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
      setLogs(logData);
    } catch (err) {
      showToast('error', 'Gagal Memuat Dashboard', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [profile, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSeedDemo = async () => {
    if (!profile) return;
    setSeeding(true);
    try {
      await seedDemoEnvironment(profile);
      showToast(
        'success',
        'Tersimpan ke Cloud Firestore',
        '5 bucket utama, 17 folder, dan 15 metadata file demo kini tersimpan di Firestore.',
      );
      await loadDashboard();
    } catch (err) {
      showToast('error', 'Gagal Menyimpan ke Cloud', err instanceof Error ? err.message : undefined);
    } finally {
      setSeeding(false);
    }
  };

  const totalUsedBytes = useMemo(
    () => files.reduce((acc, f) => acc + (f.sizeBytes || 0), 0),
    [files],
  );
  const totalCapacityBytes = useMemo(
    () => buckets.reduce((acc, b) => acc + (b.capacityBytes || 0), 0),
    [buckets],
  );

  const chartData = useMemo(() => {
    return buckets.map((b) => {
      const bucketFiles = files.filter((f) => f.bucketId === b.id);
      const usedMB = Number(
        (bucketFiles.reduce((s, f) => s + f.sizeBytes, 0) / (1024 * 1024)).toFixed(2),
      );
      return {
        name: b.name.replace('bucket-', ''),
        fullName: b.name,
        usedMB,
        fileCount: bucketFiles.length,
      };
    });
  }, [buckets, files]);

  const frequentBuckets = useMemo(() => {
    return [...buckets]
      .sort((a, b) => {
        const countA = files.filter((f) => f.bucketId === a.id).length;
        const countB = files.filter((f) => f.bucketId === b.id).length;
        return countB - countA;
      })
      .slice(0, 5);
  }, [buckets, files]);

  const recentFiles = useMemo(() => files.slice(0, 6), [files]);
  const recentLogs = useMemo(() => logs.slice(0, 6), [logs]);

  return (
    <AppLayout breadcrumbs={[{ label: 'Dashboard' }]}>
      {/* Hologram Pink-Dominant Lily Hero Showcase */}
      <section className="holo-card relative mb-8 overflow-hidden rounded-3xl text-[#FFFDFD]">
        <div
          className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-[#F472B6]/28 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-12 h-80 w-80 rounded-full bg-[#EC4899]/22 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-6 py-7 sm:px-9 sm:py-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-[0_0_16px_rgba(249,180,216,0.5)]">
                <img
                  src="/assets/aistudio/Logo_Universitas_Pamulang__Unpam__961eef91.png"
                  alt="Logo UNPAM"
                  className="h-full w-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-[#F9B4D8]">
                  Universitas Pamulang · Cloud Storage Workspace
                </p>
                <p className="text-xs text-[#FBCFE8]/80">
                  Selamat datang kembali, {profile?.displayName}
                </p>
              </div>
            </div>

            <div>
              <h1 className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                LILY STORAGE
              </h1>
              <p className="mt-1.5 text-sm sm:text-base text-transparent bg-clip-text bg-gradient-to-r from-[#FFF0F7] via-[#F9A8D4] to-[#F472B6] font-medium">
                &ldquo;Your Files, Bloom Beyond Limits.&rdquo;
              </p>
              <p className="mt-2 max-w-xl text-xs sm:text-sm text-[#FCE4EC]/80 leading-relaxed">
                Infrastruktur bucket storage akademik bernuansa bunga lily hologram pink elegan
                dengan kontrol akses berbasis role dan penyimpanan objek Firebase Cloud.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/files"
                className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm whitespace-nowrap"
              >
                <CloudUpload className="h-4 w-4" />
                Upload &amp; Kelola File
              </Link>
              <Link
                to="/search"
                className="btn-holo-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                <Search className="h-4 w-4 text-[#F9B4D8]" />
                Cari Dokumen
              </Link>
              {isLocalPreview && profile?.role === 'admin' && (
                <button
                  type="button"
                  onClick={handleSeedDemo}
                  disabled={seeding}
                  className="btn-holo-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium disabled:opacity-60 whitespace-nowrap"
                >
                  {seeding ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-[#F9A8D4]" />
                  )}
                  {seeding ? 'Menyimpan...' : 'Simpan 5 Bucket & Data Demo ke Cloud'}
                </button>
              )}
            </div>
          </div>

          {/* Embedded Interactive 3D Hologram Lily Flower */}
          <div className="lg:col-span-5 h-[240px] sm:h-[270px] flex items-center justify-center">
            <LilyHologramCanvas
              compact
              onClick={() => setLilyPopupOpen(true)}
              className="w-full h-full"
            />
          </div>
        </div>
      </section>

      {/* Preview Mode Notice */}
      {!loading && isLocalPreview && (
        <div className="holo-card mb-6 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[#F472B6]/45">
          <div className="text-xs sm:text-sm text-[#FCE4EC]">
            <strong className="text-white">Mode Preview Data Demo:</strong> Menampilkan 5 bucket utama,
            17 folder, dan 15 metadata contoh agar struktur aplikasi langsung terlihat.{' '}
            {profile?.role === 'admin'
              ? 'Klik tombol "Simpan ke Cloud" untuk menyimpannya secara permanen ke Firestore.'
              : 'Hubungi Admin untuk menyimpan data awal ini ke Cloud Firestore.'}
          </div>
          {profile?.role === 'admin' && (
            <button
              type="button"
              onClick={handleSeedDemo}
              disabled={seeding}
              className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs whitespace-nowrap shrink-0"
            >
              {seeding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Simpan ke Cloud
            </button>
          )}
        </div>
      )}

      {/* 4 Holographic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="holo-card h-28 rounded-2xl p-5 animate-pulse">
              <div className="h-3 w-24 rounded bg-[#F9A8D4]/25" />
              <div className="mt-4 h-7 w-16 rounded bg-[#F472B6]/25" />
            </div>
          ))
        ) : (
          <>
            <div className="holo-card-interactive rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#FBCFE8]/85">Total Bucket</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F9A8D4]/30 to-[#F472B6]/25 border border-[#F9A8D4]/40 text-[#F9B4D8]">
                  <Database className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-serif text-3xl font-semibold text-white tabular-nums">
                {buckets.length}
              </p>
              <p className="mt-1 text-xs text-[#F9B4D8]/70">Bucket dapat diakses</p>
            </div>

            <div className="holo-card-interactive rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#FBCFE8]/85">Total File</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F9A8D4]/30 to-[#F472B6]/25 border border-[#F9A8D4]/40 text-[#FCE7F3]">
                  <FileText className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-serif text-3xl font-semibold text-white tabular-nums">
                {files.length}
              </p>
              <p className="mt-1 text-xs text-[#F9B4D8]/70">Dokumen aktif tersimpan</p>
            </div>

            <div className="holo-card-interactive rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#FBCFE8]/85">Penggunaan Storage</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F9A8D4]/30 to-[#F472B6]/25 border border-[#F9A8D4]/40 text-[#F9B4D8]">
                  <HardDrive className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-serif text-3xl font-semibold text-white tabular-nums">
                {formatBytes(totalUsedBytes, 1)}
              </p>
              <p className="mt-1 text-xs text-[#F9B4D8]/70 tabular-nums">
                dari kapasitas {formatBytes(totalCapacityBytes, 0)}
              </p>
            </div>

            <div className="holo-card-interactive rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#FBCFE8]/85">Total Folder</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F9A8D4]/30 to-[#F472B6]/25 border border-[#F9A8D4]/40 text-[#F472B6]">
                  <Folder className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-serif text-3xl font-semibold text-white tabular-nums">
                {folders.length}
              </p>
              <p className="mt-1 text-xs text-[#F9B4D8]/70">Direktori kategori aktif</p>
            </div>
          </>
        )}
      </div>

      {/* Chart + Active Buckets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <div className="holo-card lg:col-span-7 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-serif text-lg font-semibold text-white">
                Grafik Penggunaan Storage per Bucket
              </h2>
              <p className="text-xs text-[#FBCFE8]/75 mt-0.5">
                Distribusi ukuran dokumen akademik dalam satuan Megabyte (MB)
              </p>
            </div>
            <Link
              to="/buckets"
              className="btn-holo-glass inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium"
            >
              Kelola Bucket
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="holoBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FCE7F3" />
                    <stop offset="45%" stopColor="#F9A8D4" />
                    <stop offset="100%" stopColor="#F472B6" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(249, 168, 212, 0.16)"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#FCE4EC', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(249, 168, 212, 0.35)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#FBCFE8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  unit=" MB"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(244, 114, 182, 0.12)' }}
                  contentStyle={{
                    backgroundColor: '#231120',
                    border: '1px solid rgba(249, 168, 212, 0.55)',
                    borderRadius: '14px',
                    color: '#FFFDFD',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown) => [`${val} MB`, 'Terpakai']}
                />
                <Bar dataKey="usedMB" fill="url(#holoBarGrad)" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Buckets List */}
        <div className="holo-card lg:col-span-5 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-white">5 Bucket Utama</h2>
            <Link
              to="/buckets"
              className="text-xs font-medium text-[#F9B4D8] hover:text-white transition-colors"
            >
              Lihat Semua
            </Link>
          </div>
          <div className="space-y-2.5">
            {frequentBuckets.map((b) => {
              const bFiles = files.filter((f) => f.bucketId === b.id);
              const bFolders = folders.filter((fld) => fld.bucketId === b.id);
              const bUsed = bFiles.reduce((s, f) => s + f.sizeBytes, 0);
              return (
                <Link
                  key={b.id}
                  to={`/files?bucket=${b.id}`}
                  className="block rounded-xl border border-[#F9A8D4]/25 bg-[#231120]/70 p-3 hover:border-[#F472B6]/75 hover:bg-[#33162D]/85 hover:-translate-y-0.5 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white truncate">{b.name}</span>
                    <span className="text-xs font-mono text-[#F9B4D8] tabular-nums shrink-0">
                      {bFiles.length} file · {bFolders.length} folder
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#160A14] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FCE7F3] via-[#F9A8D4] to-[#F472B6]"
                      style={{
                        width: `${Math.min(100, Math.max(6, (bUsed / Math.max(1, b.capacityBytes)) * 100))}%`,
                      }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Files & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="holo-card lg:col-span-7 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-white">File Terbaru</h2>
            <Link
              to="/files"
              className="btn-holo-glass rounded-xl px-3 py-1.5 text-xs font-medium"
            >
              Buka File Manager
            </Link>
          </div>
          {recentFiles.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#FCE4EC]/60">Belum ada file tersimpan.</p>
          ) : (
            <div className="divide-y divide-[#F9A8D4]/15">
              {recentFiles.map((file) => (
                <div
                  key={file.id}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-[#F472B6]/10 px-2 -mx-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{file.name}</p>
                    <p className="mt-0.5 text-xs text-[#FBCFE8]/70 truncate">
                      {file.bucketName} / {file.folderName} · {file.extension.toUpperCase()}
                      {file.isDemo && !hasCloudFileContent(file) ? ' · Data Demo (Metadata)' : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono text-[#F9B4D8] tabular-nums">
                      {formatBytes(file.sizeBytes, 1)}
                    </p>
                    <p className="text-[11px] text-[#FBCFE8]/60 tabular-nums">
                      {formatDateTime(file.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="holo-card lg:col-span-5 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-white">Aktivitas Terakhir</h2>
            <Link
              to="/activity"
              className="btn-holo-glass rounded-xl px-3 py-1.5 text-xs font-medium"
            >
              Log Lengkap
            </Link>
          </div>
          {recentLogs.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#FCE4EC]/65 leading-relaxed">
              Aktivitas Anda akan tercatat di sini setelah melakukan login, upload, atau perubahan folder.
            </p>
          ) : (
            <div className="divide-y divide-[#F9A8D4]/15">
              {recentLogs.map((log) => (
                <div key={log.id} className="py-3 flex items-start gap-3">
                  <Activity className="h-4 w-4 text-[#F472B6] shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white truncate">
                      {getActionLabel(log.action)} — {log.targetName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#FBCFE8]/65 truncate">
                      {log.userName} · {formatDateTime(log.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <LilyBloomPopup
        open={lilyPopupOpen}
        onClose={() => setLilyPopupOpen(false)}
        userName={profile?.displayName}
        bucketCount={buckets.length}
        fileCount={files.length}
      />
    </AppLayout>
  );
}
