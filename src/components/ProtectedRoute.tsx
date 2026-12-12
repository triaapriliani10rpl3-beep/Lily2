import React from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({
  children,
  adminOnly = false,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const { authReady, firebaseUser, emailVerified, profile, profileLoading, logout } = useAuth();

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#190E18] via-[#241221] to-[#2F152A] flex flex-col items-center justify-center gap-3 p-6 text-white">
        <Loader2 className="h-7 w-7 animate-spin text-[#F9B4D8]" />
        <p className="text-sm text-[#FBCFE8]/80">Memuat sesi LILY STORAGE...</p>
      </div>
    );
  }

  if (!firebaseUser || !emailVerified || !profile) {
    return <Navigate to="/login" replace />;
  }

  if (profile.status === 'suspended') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#190E18] via-[#241221] to-[#2F152A] flex items-center justify-center p-6">
        <div className="holo-modal max-w-md w-full rounded-3xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-xl font-semibold text-white">Akun Dinonaktifkan</h2>
          <p className="mt-2 text-sm text-[#FCE4EC]/80">
            Akun Anda saat ini berstatus suspended. Hubungi Administrator LILY STORAGE untuk informasi lebih lanjut.
          </p>
          <button
            type="button"
            onClick={() => logout()}
            className="btn-holo-cute mt-6 rounded-xl px-5 py-2.5 text-sm"
          >
            Keluar
          </button>
        </div>
      </div>
    );
  }

  if (adminOnly && profile.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
