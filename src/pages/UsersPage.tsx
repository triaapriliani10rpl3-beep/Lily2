import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, Shield, Sparkles, Users, X } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchAllUsers, fetchBuckets, updateUserAccess } from '../services/storageService';
import { Bucket, UserProfile, UserRole, UserStatus } from '../types/storage';
import { formatDateShort } from '../utils/formatters';

export function UsersPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [buckets, setBuckets] = useState<Bucket[]>([]);

  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [roleInput, setRoleInput] = useState<UserRole>('user');
  const [statusInput, setStatusInput] = useState<UserStatus>('active');
  const [allowedInput, setAllowedInput] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile || profile.role !== 'admin') return;
    setLoading(true);
    try {
      const [uList, bList] = await Promise.all([fetchAllUsers(), fetchBuckets(profile)]);
      setUsers(uList);
      setBuckets(bList);
    } catch (err) {
      showToast('error', 'Gagal Memuat Pengguna', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [profile, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openEdit = (u: UserProfile) => {
    setEditingUser(u);
    setRoleInput(u.role);
    setStatusInput(u.status);
    setAllowedInput(u.allowedBuckets || []);
  };

  const toggleBucket = (id: string) => {
    setAllowedInput((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = async () => {
    if (!editingUser || !profile) return;
    setSaving(true);
    try {
      await updateUserAccess(
        editingUser.uid,
        {
          role: roleInput,
          status: statusInput,
          allowedBuckets: allowedInput,
        },
        profile,
        editingUser.displayName,
      );
      showToast('success', 'Akses Diperbarui', `Hak akses ${editingUser.displayName} berhasil disimpan.`);
      setEditingUser(null);
      await loadData();
    } catch (err) {
      showToast('error', 'Gagal Menyimpan Perubahan', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout breadcrumbs={[{ label: 'User Management' }]}>
      <div className="mb-6">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
          User Management
        </h1>
        <p className="mt-1 text-sm text-[#FBCFE8]/75">
          Kelola role pengguna (Admin / User), status akun, dan hak akses ke masing-masing bucket.
        </p>
      </div>

      <div className="holo-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 rounded-xl bg-[#F9A8D4]/15 animate-pulse" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto h-9 w-9 text-[#F9B4D8]" />
            <p className="mt-3 font-serif text-lg font-semibold text-white">
              Belum Ada Pengguna Terdaftar
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F9A8D4]/20 text-[11px] font-semibold text-[#FBCFE8]/75 bg-[#1D0F1C]/65">
                  <th className="py-3 px-4">Pengguna</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Bucket Diizinkan</th>
                  <th className="py-3 px-3">Terdaftar</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F9A8D4]/15 text-xs">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-[#F9A8D4]/10 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-white">{u.displayName}</p>
                      <p className="text-[11px] text-[#FBCFE8]/65">{u.email}</p>
                    </td>
                    <td className="py-3 px-3 font-medium text-[#F9B4D8] uppercase">{u.role}</td>
                    <td className="py-3 px-3">
                      <span className={u.status === 'active' ? 'text-emerald-300 font-medium' : 'text-rose-300 font-medium'}>
                        {u.status === 'active' ? 'Aktif' : 'Suspended'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#FCE4EC]/80 max-w-[260px] truncate">
                      {u.role === 'admin'
                        ? 'Semua Bucket (Akses Penuh)'
                        : u.allowedBuckets?.join(', ') || 'Tidak ada'}
                    </td>
                    <td className="py-3 px-3 text-[#FBCFE8]/65 tabular-nums whitespace-nowrap">
                      {formatDateShort(u.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="btn-holo-glass inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
                      >
                        <Shield className="h-3.5 w-3.5 text-[#F9B4D8]" />
                        Kelola Akses
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit User Modal */}
      <AnimatePresence>
        {editingUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEditingUser(null)}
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
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-white">
                      Hak Akses Pengguna
                    </h2>
                    <p className="text-xs text-[#FBCFE8]/70">{editingUser.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="btn-holo-glass rounded-full p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">Role</label>
                    <select
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value as UserRole)}
                      className="holo-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">Status</label>
                    <select
                      value={statusInput}
                      onChange={(e) => setStatusInput(e.target.value as UserStatus)}
                      className="holo-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      <option value="active">Aktif</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                {roleInput === 'user' && (
                  <div>
                    <p className="text-xs font-medium text-[#FBCFE8] mb-2">
                      Bucket yang Diizinkan
                    </p>
                    <div className="holo-input space-y-2 max-h-48 overflow-y-auto rounded-xl p-3">
                      {buckets.length === 0 ? (
                        <p className="text-xs text-[#FBCFE8]/60">Belum ada bucket tersedia.</p>
                      ) : (
                        buckets.map((b) => (
                          <label
                            key={b.id}
                            className="flex items-center gap-2.5 text-xs text-white cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={allowedInput.includes(b.id)}
                              onChange={() => toggleBucket(b.id)}
                              className="h-4 w-4 rounded accent-[#F472B6]"
                            />
                            <span>{b.name}</span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="btn-holo-glass rounded-xl px-4 py-2 text-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Simpan Akses
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}
