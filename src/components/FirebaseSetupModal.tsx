import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { firebaseProjectInfo } from '../lib/firebase';

interface FirebaseSetupModalProps {
  open: boolean;
  onClose: () => void;
}

export function FirebaseSetupModal({ open, onClose }: FirebaseSetupModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#180A15]/75 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="firebase-guide-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="holo-modal max-w-2xl w-full max-h-[88vh] overflow-y-auto rounded-3xl text-[#FFFDFD]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#F9A8D4]/20 bg-[#231120]/90 backdrop-blur-xl px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#F9B4D8]" />
                <h2 id="firebase-guide-title" className="font-serif text-lg font-semibold text-white">
                  Panduan Konfigurasi Firebase
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-holo-glass rounded-full p-1.5"
                aria-label="Tutup panduan"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-6 text-sm text-[#FCE4EC]/85 leading-relaxed">
              <div className="holo-card rounded-2xl p-4">
                <p className="font-semibold text-white">Informasi Proyek Firebase Terhubung</p>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono text-[#FBCFE8]">
                  <div>Project ID: {firebaseProjectInfo.projectId}</div>
                  <div>Storage Bucket: {firebaseProjectInfo.storageBucket}</div>
                  <div className="sm:col-span-2 break-all">
                    Firestore Database ID: {firebaseProjectInfo.firestoreDatabaseId}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-serif text-base font-semibold text-white">
                  1. Mengaktifkan Login Email/Password &amp; Reset Password
                </h3>
                <p className="mt-1">
                  Secara default, Firebase Studio memprovision <strong className="text-white">Google Sign-In</strong> secara otomatis.
                  Untuk mengaktifkan pendaftaran, login, dan reset password berbasis email:
                </p>
                <ol className="mt-2 list-decimal pl-5 space-y-1.5">
                  <li>
                    Buka{' '}
                    <a
                      href={`https://console.firebase.google.com/project/${firebaseProjectInfo.projectId}/authentication/providers`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#F9B4D8] underline hover:text-white"
                    >
                      Firebase Console → Authentication → Sign-in method
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </li>
                  <li>Pilih <strong className="text-white">Email/Password</strong>, aktifkan toggle <strong className="text-white">Enable</strong>, lalu simpan.</li>
                  <li>
                    Pastikan domain aplikasi ditambahkan di <strong className="text-white">Authentication → Settings → Authorized domains</strong>.
                  </li>
                  <li>
                    Pengguna baru wajib mengklik tautan verifikasi di email mereka karena aturan keamanan Firestore
                    memvalidasi <code className="font-mono text-xs bg-[#361730] text-[#F9B4D8] px-1.5 py-0.5 rounded">email_verified == true</code>.
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="font-serif text-base font-semibold text-white">
                  2. Penyimpanan Berkas Cloud Firestore + Cache IndexedDB
                </h3>
                <ul className="mt-2 list-disc pl-5 space-y-1.5 text-[#FCE4EC]/85">
                  <li>
                    Berkas hingga <strong className="text-white">15 MB</strong> otomatis dipecah menjadi potongan-potongan aman (~450 KB) dan disimpan ke subkoleksi Cloud Firestore sehingga dapat dibuka dari perangkat mana saja tanpa perlu mengaktifkan Firebase Storage berbayar.
                  </li>
                  <li>
                    Setiap file yang diunggah atau dibuka otomatis di-cache di <strong className="text-white">IndexedDB</strong> browser agar preview &amp; unduhan berikutnya berjalan seketika.
                  </li>
                </ul>
              </div>

              <div className="holo-card flex items-start gap-2.5 rounded-2xl p-4 text-xs">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F9B4D8] mt-0.5" />
                <span>
                  <strong className="text-white">Catatan:</strong> Anda dapat langsung masuk menggunakan tombol <strong className="text-white">Masuk dengan Google</strong>{' '}
                  untuk verifikasi instan dan inisialisasi role Admin pada email terdaftar.
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
