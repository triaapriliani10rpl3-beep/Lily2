import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchActivityLogs } from '../services/storageService';
import { ActivityLog } from '../types/storage';
import { formatDateTime, getActionLabel } from '../utils/formatters';

export function ActivityPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [actionFilter, setActionFilter] = useState('all');

  const loadLogs = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const data = await fetchActivityLogs(profile);
      setLogs(data);
    } catch (err) {
      showToast('error', 'Gagal Memuat Aktivitas', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [profile, showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filteredLogs = useMemo(() => {
    if (actionFilter === 'all') return logs;
    return logs.filter((l) => l.action === actionFilter);
  }, [logs, actionFilter]);

  return (
    <AppLayout breadcrumbs={[{ label: 'Recent Activity' }]}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
            Activity Log
          </h1>
          <p className="mt-1 text-sm text-[#FBCFE8]/75">
            {profile?.role === 'admin'
              ? 'Rekam jejak aktivitas seluruh pengguna pada LILY STORAGE.'
              : 'Rekam jejak aktivitas akun Anda pada LILY STORAGE.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="Filter Jenis Aktivitas"
            className="holo-input rounded-xl px-3.5 py-2.5 text-xs font-medium"
          >
            <option value="all">Semua Aktivitas</option>
            <option value="login">Login</option>
            <option value="logout">Logout</option>
            <option value="upload">Upload File</option>
            <option value="download">Download File</option>
            <option value="rename">Rename File</option>
            <option value="delete">Hapus File</option>
            <option value="create_folder">Buat Folder</option>
            <option value="delete_folder">Hapus Folder</option>
            <option value="settings_update">Perubahan Pengaturan</option>
          </select>

          <button
            type="button"
            onClick={loadLogs}
            className="btn-holo-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-medium"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#F9B4D8]" />
            Muat Ulang
          </button>
        </div>
      </div>

      <div className="holo-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-11 rounded-xl bg-[#F9A8D4]/15 animate-pulse" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center">
            <Activity className="mx-auto h-9 w-9 text-[#F9B4D8]" />
            <p className="mt-3 font-serif text-lg font-semibold text-white">
              Belum Ada Log Aktivitas
            </p>
            <p className="mt-1 text-xs text-[#FBCFE8]/70">
              Aktivitas seperti login, upload, download, dan perubahan folder akan tercatat otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F9A8D4]/20 text-[11px] font-semibold text-[#FBCFE8]/75 bg-[#1D0F1C]/65">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-3">Pengguna</th>
                  <th className="py-3 px-3">Aktivitas</th>
                  <th className="py-3 px-3">Target</th>
                  <th className="py-3 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F9A8D4]/15 text-xs">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F9A8D4]/10 transition-colors">
                    <td className="py-3 px-4 text-[#FBCFE8]/75 tabular-nums whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-white">{log.userName}</p>
                      <p className="text-[11px] text-[#FBCFE8]/60">{log.userEmail}</p>
                    </td>
                    <td className="py-3 px-3 font-medium text-[#F9B4D8] whitespace-nowrap">
                      {getActionLabel(log.action)}
                    </td>
                    <td className="py-3 px-3 text-white max-w-[200px] truncate">
                      {log.targetName}
                    </td>
                    <td className="py-3 px-4 text-[#FCE4EC]/80">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
