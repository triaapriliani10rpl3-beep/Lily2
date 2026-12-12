import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Send,
  User,
} from 'lucide-react';
import { LilyBloomPopup } from '../components/LilyBloomPopup';
import { LilyHologramCanvas } from '../components/LilyHologramCanvas';
import { FirebaseSetupModal } from '../components/FirebaseSetupModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthPage({ initialMode = 'login' }: { initialMode?: AuthMode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    authReady,
    firebaseUser,
    emailVerified,
    profile,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    resetPassword,
    resendVerification,
    refreshVerification,
    logout,
  } = useAuth();
  const { showToast } = useToast();

  const resolvedMode: AuthMode =
    location.pathname === '/register'
      ? 'register'
      : location.pathname === '/forgot-password'
        ? 'forgot'
        : initialMode;

  const [mode, setMode] = useState<AuthMode>(resolvedMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const [lilyPopupOpen, setLilyPopupOpen] = useState(false);

  useEffect(() => {
    setMode(resolvedMode);
    setErrorMsg('');
    setSuccessMsg('');
  }, [resolvedMode]);

  useEffect(() => {
    if (authReady && firebaseUser && emailVerified && profile) {
      navigate('/dashboard', { replace: true });
    }
  }, [authReady, firebaseUser, emailVerified, profile, navigate]);

  const validateInputs = (): string | null => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return 'Masukkan alamat email yang valid.';
    }
    if (mode === 'forgot') return null;

    if (!password || password.length < 6) {
      return 'Password minimal terdiri dari 6 karakter.';
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        return 'Nama lengkap minimal 2 karakter.';
      }
      if (password !== confirmPassword) {
        return 'Konfirmasi password tidak cocok.';
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const validationError = validateInputs();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password, rememberMe);
        showToast('success', 'Berhasil Masuk', 'Selamat datang kembali di LILY STORAGE.');
      } else if (mode === 'register') {
        await registerWithEmail(name, email, password);
        setSuccessMsg(
          'Akun berhasil didaftarkan! Kami telah mengirim tautan verifikasi ke email Anda. Silakan verifikasi email sebelum mengakses dashboard.',
        );
        showToast('success', 'Registrasi Berhasil', 'Periksa kotak masuk email Anda untuk verifikasi.');
      } else {
        await resetPassword(email);
        setSuccessMsg(
          'Instruksi reset password telah dikirim ke alamat email Anda. Periksa kotak masuk atau folder spam.',
        );
        showToast('success', 'Email Reset Terkirim', 'Silakan cek email Anda.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan.';
      setErrorMsg(msg);
      showToast('error', 'Autentikasi Gagal', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setGoogleSubmitting(true);
    try {
      await loginWithGoogle(rememberMe);
      showToast('success', 'Login Google Berhasil', 'Selamat datang di LILY STORAGE.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      setErrorMsg(msg);
      showToast('error', 'Login Google Gagal', msg);
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const verified = await refreshVerification();
      if (verified) {
        showToast('success', 'Email Terverifikasi', 'Mengalihkan ke dashboard...');
        navigate('/dashboard', { replace: true });
      } else {
        setErrorMsg('Email Anda belum terverifikasi. Klik tautan pada email yang kami kirimkan.');
      }
    } catch {
      setErrorMsg('Gagal memeriksa status verifikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      await resendVerification();
      setSuccessMsg('Email verifikasi ulang telah dikirimkan.');
      showToast('info', 'Email Verifikasi Terkirim');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim ulang email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#191519] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Side: 3D Hologram Lily Showcase */}
      <section className="relative lg:col-span-7 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#191519] via-[#241b24] to-[#302830] px-6 py-8 sm:px-10 lg:px-12 lg:py-10 min-h-[380px] lg:min-h-screen">
        {/* Subtle holographic ambient glow */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#D98BA8]/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 right-10 h-80 w-80 rounded-full bg-[#F6C8D8]/12 blur-3xl"
          aria-hidden="true"
        />

        {/* Top Identity Bar: Campus Logo + Brand */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/95 p-1 shadow-sm">
              <img
                src="/assets/aistudio/Logo_Universitas_Pamulang__Unpam__961eef91.png"
                alt="Logo Universitas Pamulang (UNPAM)"
                className="h-full w-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <p className="text-xs font-medium tracking-wide text-[#F6C8D8]">
                Universitas Pamulang
              </p>
              <p className="text-xs text-white/65">
                Cloud Computing Repository
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#FCE4EC] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#F6C8D8]" />
            Konfigurasi Firebase
          </button>
        </div>

        {/* Center 3D Hologram Lily Viewport */}
        <div className="relative z-10 my-4 flex-1 flex items-center justify-center min-h-[260px] sm:min-h-[340px] lg:min-h-[420px]">
          <LilyHologramCanvas
            onClick={() => setLilyPopupOpen(true)}
            className="w-full h-full max-h-[480px]"
          />
        </div>

        {/* Bottom Brand Title & Tagline */}
        <div className="relative z-10 max-w-xl">
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#FFFDFD] leading-tight">
            LILY STORAGE
          </h1>
          <p className="mt-2.5 text-base sm:text-lg font-normal text-[#F6C8D8] tracking-wide">
            &ldquo;Your Files, Bloom Beyond Limits.&rdquo;
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/65">
            <span>5 Bucket Akademik Terstruktur</span>
            <span aria-hidden="true">·</span>
            <span>Enkripsi &amp; Firebase Rules</span>
            <span aria-hidden="true">·</span>
            <span>Manajemen Role Admin &amp; User</span>
          </div>
        </div>
      </section>

      {/* Right Side: Minimalist White Auth Panel */}
      <section className="lg:col-span-5 flex flex-col justify-center bg-[#FFFDFD] px-6 py-10 sm:px-12 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          {/* Email Verification Gate if signed in via Email/Password without verification */}
          {authReady && firebaseUser && !emailVerified ? (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#191519]">
                  Verifikasi Email Diperlukan
                </h2>
                <p className="mt-2 text-sm text-[#302830]/80 leading-relaxed">
                  Akun <span className="font-semibold text-[#191519]">{firebaseUser.email}</span>{' '}
                  sudah masuk, namun tautan verifikasi email belum dikonfirmasi.
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="rounded-xl border border-[#D98BA8] bg-[#FCE4EC]/40 px-4 py-3 text-xs text-[#191519]">
                  {successMsg}
                </div>
              )}

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCheckVerification}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#191519] px-5 py-3 text-sm font-medium text-white hover:bg-[#302830] disabled:opacity-60 transition-colors"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  Saya Sudah Verifikasi Email
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleResend}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D98BA8] bg-[#FFFDFD] px-5 py-3 text-sm font-medium text-[#191519] hover:bg-[#FCE4EC]/50 disabled:opacity-60 transition-colors"
                >
                  <Send className="h-4 w-4 text-[#D98BA8]" />
                  Kirim Ulang Email Verifikasi
                </button>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="text-xs font-medium text-[#302830]/75 hover:text-[#191519] py-2"
                >
                  Keluar &amp; Gunakan Akun Lain
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <p className="text-xs font-medium tracking-wide text-[#D98BA8]">
                  {mode === 'login'
                    ? 'Akses Cloud Storage'
                    : mode === 'register'
                      ? 'Buat Akun Baru'
                      : 'Pemulihan Akses'}
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#191519]">
                  {mode === 'login'
                    ? 'Selamat Datang'
                    : mode === 'register'
                      ? 'Daftar Akun'
                      : 'Reset Password'}
                </h2>
                <p className="mt-2 text-sm text-[#302830]/75 leading-relaxed">
                  {mode === 'login'
                    ? 'Masuk ke ruang penyimpanan cloud akademik untuk mengelola bucket, folder, dan dokumen Anda.'
                    : mode === 'register'
                      ? 'Daftarkan akun Anda untuk mulai mengunggah dan mengakses dokumen pada bucket yang tersedia.'
                      : 'Masukkan alamat email terdaftar untuk menerima tautan pengaturan ulang kata sandi.'}
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 leading-relaxed"
                >
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-[#D98BA8] bg-[#FCE4EC]/45 px-4 py-3 text-xs font-medium text-[#191519] leading-relaxed"
                >
                  {successMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-medium text-[#302830] mb-1.5">
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#302830]/45" />
                      <input
                        id="auth-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Siti Rahmawati"
                        maxLength={100}
                        required
                        className="w-full rounded-xl border border-[#302830]/15 bg-[#FFFDFD] pl-10 pr-4 py-3 text-sm text-[#191519] placeholder:text-[#302830]/40 focus:border-[#D98BA8] focus:outline-none focus:ring-2 focus:ring-[#F6C8D8]/60 transition-all"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-[#302830] mb-1.5">
                    Alamat Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#302830]/45" />
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@unpam.ac.id"
                      maxLength={150}
                      required
                      className="w-full rounded-xl border border-[#302830]/15 bg-[#FFFDFD] pl-10 pr-4 py-3 text-sm text-[#191519] placeholder:text-[#302830]/40 focus:border-[#D98BA8] focus:outline-none focus:ring-2 focus:ring-[#F6C8D8]/60 transition-all"
                    />
                  </div>
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <label htmlFor="auth-password" className="block text-xs font-medium text-[#302830] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#302830]/45" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        required
                        className="w-full rounded-xl border border-[#302830]/15 bg-[#FFFDFD] pl-10 pr-11 py-3 text-sm text-[#191519] placeholder:text-[#302830]/40 focus:border-[#D98BA8] focus:outline-none focus:ring-2 focus:ring-[#F6C8D8]/60 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#302830]/55 hover:bg-[#FCE4EC] hover:text-[#191519] transition-colors"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-confirm" className="block text-xs font-medium text-[#302830] mb-1.5">
                      Konfirmasi Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#302830]/45" />
                      <input
                        id="auth-confirm"
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi password"
                        required
                        className="w-full rounded-xl border border-[#302830]/15 bg-[#FFFDFD] pl-10 pr-4 py-3 text-sm text-[#191519] placeholder:text-[#302830]/40 focus:border-[#D98BA8] focus:outline-none focus:ring-2 focus:ring-[#F6C8D8]/60 transition-all"
                      />
                    </div>
                  </div>
                )}

                {mode === 'login' && (
                  <div className="flex items-center justify-between pt-1">
                    <label className="inline-flex items-center gap-2 text-xs text-[#302830] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-[#302830]/25 accent-[#D98BA8]"
                      />
                      Ingat saya (Remember me)
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-[#D98BA8] hover:text-[#191519] transition-colors"
                    >
                      Lupa password?
                    </Link>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || googleSubmitting}
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#191519] px-5 py-3 text-sm font-medium text-[#FFFDFD] hover:bg-[#302830] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D98BA8] disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'login'
                    ? submitting
                      ? 'Memverifikasi...'
                      : 'Masuk ke LILY STORAGE'
                    : mode === 'register'
                      ? submitting
                        ? 'Mendaftarkan...'
                        : 'Daftar Sekarang'
                      : submitting
                        ? 'Mengirim...'
                        : 'Kirim Tautan Reset'}
                </button>
              </form>

              {mode !== 'forgot' && (
                <>
                  <div className="my-6 flex items-center gap-3">
                    <div className="h-px flex-1 bg-[#302830]/10" />
                    <span className="text-xs text-[#302830]/50">atau</span>
                    <div className="h-px flex-1 bg-[#302830]/10" />
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={submitting || googleSubmitting}
                    className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-[#302830]/15 bg-white px-5 py-3 text-sm font-medium text-[#191519] hover:bg-[#FCE4EC]/35 hover:border-[#D98BA8] disabled:opacity-60 transition-colors"
                  >
                    {googleSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#D98BA8]" />
                    ) : (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                        />
                      </svg>
                    )}
                    Masuk dengan Google
                  </button>
                </>
              )}

              <div className="mt-7 text-center text-xs text-[#302830]/75">
                {mode === 'login' && (
                  <p>
                    Belum memiliki akun?{' '}
                    <Link to="/register" className="font-semibold text-[#D98BA8] hover:text-[#191519]">
                      Daftar sekarang
                    </Link>
                  </p>
                )}
                {mode === 'register' && (
                  <p>
                    Sudah memiliki akun?{' '}
                    <Link to="/login" className="font-semibold text-[#D98BA8] hover:text-[#191519]">
                      Masuk di sini
                    </Link>
                  </p>
                )}
                {mode === 'forgot' && (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#D98BA8] hover:text-[#191519]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Kembali ke halaman login
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      <FirebaseSetupModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <LilyBloomPopup open={lilyPopupOpen} onClose={() => setLilyPopupOpen(false)} />
    </div>
  );
}
