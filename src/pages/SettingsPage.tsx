import React, { useState } from 'react';
import { BookOpen, KeyRound, Loader2, Save, ShieldCheck } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { FirebaseSetupModal } from '../components/FirebaseSetupModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { firebaseProjectInfo } from '../lib/firebase';
import { updateOwnProfile } from '../services/storageService';

export function SettingsPage() {
  const { profile, reloadProfile, resetPassword } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [department, setDepartment] = useState(profile?.department || '');
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (displayName.trim().length < 2) {
      showToast('error', 'Nama terlalu pendek', 'Masukkan minimal 2 karakter.');
      return;
    }
    setSaving(true);
    try {
      await updateOwnProfile(profile.uid, displayName, department, profile.email);
      await reloadProfile();
      showToast('success', 'Profil Diperbarui', 'Perubahan profil telah disimpan.');
    } catch (err) {
      showToast('error', 'Gagal Memperbarui Profil', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!profile?.email) return;
    setSendingReset(true);
    try {
      await resetPassword(profile.email);
      showToast('success', 'Email Reset Terkirim', `Tautan ubah kata sandi dikirim ke ${profile.email}.`);
    } catch (err) {
      showToast('error', 'Gagal Mengirim Email Reset', err instanceof Error ? err.message : undefined);
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <AppLayout breadcrumbs={[{ label: 'Settings' }]}>
      <div className="mb-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
          Pengaturan &amp; Dokumentasi
        </h1>
        <p className="mt-1 text-sm text-[#FBCFE8]/75">
          Kelola informasi profil Anda, keamanan akun, serta panduan konfigurasi Firebase.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Form */}
        <section className="holo-card lg:col-span-6 rounded-2xl p-6">
          <h2 className="font-serif text-lg font-semibold text-white">Profil Pengguna</h2>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">Email</label>
              <input
                type="email"
                value={profile?.email || ''}
                disabled
                className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm opacity-65"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">Nama Lengkap</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={100}
                required
                className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#FBCFE8] mb-1.5">
                Fakultas / Unit / Prodi
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                maxLength={100}
                placeholder="Contoh: Sistem Informasi S-1 — UNPAM"
                className="holo-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-holo-cute inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Simpan Profil
              </button>
            </div>
          </form>
        </section>

        {/* Security & Firebase Guide */}
        <section className="lg:col-span-6 space-y-6">
          <div className="holo-card rounded-2xl p-6">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-[#F9B4D8]" />
              <h2 className="font-serif text-lg font-semibold text-white">Keamanan Akun</h2>
            </div>
            <p className="mt-2 text-xs text-[#FCE4EC]/80 leading-relaxed">
              Role akun Anda saat ini adalah{' '}
              <strong className="text-[#F9B4D8] uppercase">{profile?.role}</strong>. Untuk mengubah kata sandi
              login email, kirim tautan reset password resmi melalui Firebase Authentication.
            </p>
            <button
              type="button"
              disabled={sendingReset}
              onClick={handleSendPasswordReset}
              className="btn-holo-glass mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium"
            >
              {sendingReset && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Kirim Email Ubah Password
            </button>
          </div>

          <div className="holo-card rounded-2xl border-[#F472B6]/45 p-6">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#F472B6]" />
              <h2 className="font-serif text-lg font-semibold text-white">
                Konfigurasi Firebase &amp; UAS Cloud Computing
              </h2>
            </div>
            <div className="mt-3 space-y-1 text-xs text-[#FCE4EC]/85">
              <p>Universitas Pamulang · Fakultas Ilmu Komputer · Sistem Informasi S-1</p>
              <p>Mata Kuliah: Cloud Computing (Semester 5) · Dosen: Subarkah Abdullah, S.Kom., M.Kom.</p>
            </div>
            <div className="mt-3 space-y-1 text-xs font-mono text-[#FBCFE8] pt-3 border-t border-[#F9A8D4]/20">
              <p>Project ID: {firebaseProjectInfo.projectId}</p>
              <p>Storage Bucket: {firebaseProjectInfo.storageBucket}</p>
              <p className="break-all">Database ID: {firebaseProjectInfo.firestoreDatabaseId}</p>
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="btn-holo-cute mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Buka Panduan Lengkap Firebase
            </button>
          </div>
        </section>
      </div>

      <FirebaseSetupModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </AppLayout>
  );
}
