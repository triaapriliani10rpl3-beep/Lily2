import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CloudUpload, Heart, Sparkles, X } from 'lucide-react';

interface LilyBloomPopupProps {
  open: boolean;
  onClose: () => void;
  userName?: string;
  bucketCount?: number;
  fileCount?: number;
}

const CUTE_LILY_MESSAGES = [
  {
    title: 'Your Files, Bloom Beyond Limits',
    body: 'Setiap dokumenmu dijaga rapi seperti kelopak bunga lily hologram yang berkilau lembut dalam nuansa pink manis.',
  },
  {
    title: 'Semangat Menata Masa Depan!',
    body: 'Tugas, RPS, hingga arsip penting tersimpan aman dalam lima bucket pilihanmu. Satu file rapi hari ini, satu langkah lebih dekat ke wisuda!',
  },
  {
    title: 'Kilau Pink Penuh Energi Positif',
    body: 'Semoga harimu selembut kelopak bunga lily, seterang cahaya hologram, dan produktif tanpa hambatan.',
  },
  {
    title: 'Taman Cloud yang Selalu Mekar',
    body: 'Tidak perlu khawatir file tercecer lagi—semua folder akademik tersusun manis dan siap diakses kapan saja.',
  },
  {
    title: 'Catatan Manis dari Bunga Lily',
    body: 'Jangan lupa istirahat sejenak, minum air putih, dan biarkan LILY STORAGE menjaga seluruh berkas berhargamu.',
  },
];

interface BurstPetal {
  id: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  delay: number;
}

function createBurstPetals(seed: number): BurstPetal[] {
  return Array.from({ length: 16 }, (_, idx) => {
    const angle = (idx / 16) * Math.PI * 2 + (seed % 5) * 0.25;
    const dist = 75 + ((idx * 37 + seed * 19) % 85);
    return {
      id: seed * 100 + idx,
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist - 18,
      rotate: ((idx * 45 + seed * 30) % 360) - 180,
      scale: 0.78 + ((idx * 13) % 5) * 0.12,
      delay: (idx % 4) * 0.03,
    };
  });
}

export function LilyBloomPopup({
  open,
  onClose,
  userName,
  bucketCount,
  fileCount,
}: LilyBloomPopupProps) {
  const [msgIndex, setMsgIndex] = useState(0);
  const [burstSeed, setBurstSeed] = useState(1);
  const [petals, setPetals] = useState<BurstPetal[]>(() => createBurstPetals(1));

  useEffect(() => {
    if (!open) return;
    const nextSeed = burstSeed + 1;
    setBurstSeed(nextSeed);
    setPetals(createBurstPetals(nextSeed));

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

  const handleBloomAgain = () => {
    const nextSeed = burstSeed + 1;
    setBurstSeed(nextSeed);
    setPetals(createBurstPetals(nextSeed));
    setMsgIndex((prev) => (prev + 1) % CUTE_LILY_MESSAGES.length);
  };

  const activeMessage = CUTE_LILY_MESSAGES[msgIndex];
  const isLoggedInContext = typeof bucketCount === 'number' && typeof fileCount === 'number';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="lily-bloom-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#180A15]/75 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lily-popup-title"
        >
          <motion.div
            key="lily-bloom-card"
            initial={{ opacity: 0, scale: 0.82, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 23 }}
            onClick={(e) => e.stopPropagation()}
            className="holo-modal relative w-full max-w-md overflow-hidden rounded-3xl p-6 sm:p-7 text-[#FFFDFD]"
          >
            {/* Dominant Pink Holographic Glows */}
            <div
              className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full bg-[#F472B6]/30 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-16 -right-10 h-44 w-44 rounded-full bg-[#EC4899]/25 blur-3xl"
              aria-hidden="true"
            />

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pop up bunga lily"
              className="btn-holo-glass relative z-20 ml-auto flex h-8 w-8 items-center justify-center rounded-full"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Cute Animated Kawaii Hologram Lily Centerpiece + Burst Petals */}
            <div className="relative mx-auto -mt-2 mb-4 flex h-40 w-40 items-center justify-center">
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {petals.map((petal, idx) => (
                  <motion.div
                    key={petal.id}
                    initial={{ opacity: 0, x: 0, y: 0, scale: 0.2, rotate: 0 }}
                    animate={{
                      opacity: [0, 1, 0.95, 0],
                      x: petal.x,
                      y: petal.y,
                      scale: [0.3, petal.scale, petal.scale * 0.85],
                      rotate: petal.rotate,
                    }}
                    transition={{
                      duration: 1.55,
                      delay: petal.delay,
                      ease: 'easeOut',
                    }}
                    className="absolute"
                  >
                    {idx % 3 === 0 ? (
                      <Heart className="h-3.5 w-3.5 fill-[#F9A8D4] text-[#F472B6]" />
                    ) : idx % 3 === 1 ? (
                      <Sparkles className="h-3.5 w-3.5 text-[#FBCFE8]" />
                    ) : (
                      <span className="block h-3 w-2 rounded-full bg-gradient-to-b from-[#FCE7F3] to-[#F472B6]" />
                    )}
                  </motion.div>
                ))}
              </div>

              <motion.span
                animate={{ scale: [0.85, 1.25, 0.85], opacity: [0.55, 1, 0.55] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute left-2 top-5 text-[#F9A8D4]"
                aria-hidden="true"
              >
                <Sparkles className="h-4 w-4" />
              </motion.span>
              <motion.span
                animate={{ scale: [1.15, 0.8, 1.15], opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute right-2 top-7 text-[#F472B6]"
                aria-hidden="true"
              >
                <Sparkles className="h-5 w-5" />
              </motion.span>

              <motion.div
                key={`bloom-svg-${burstSeed}`}
                initial={{ scale: 0.82, rotate: -6 }}
                animate={{
                  scale: [0.86, 1.07, 1],
                  y: [0, -6, 0],
                  rotate: [0, 2, -2, 0],
                }}
                transition={{
                  scale: { duration: 0.55, ease: 'easeOut' },
                  y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
                  rotate: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="relative z-10"
              >
                <svg
                  viewBox="0 0 180 180"
                  className="h-36 w-36 drop-shadow-[0_0_26px_rgba(244,114,182,0.55)]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="cuteOuterPetal" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FFF5FA" />
                      <stop offset="55%" stopColor="#FBCFE8" />
                      <stop offset="100%" stopColor="#F472B6" />
                    </linearGradient>
                    <linearGradient id="cuteInnerPetal" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FCE7F3" />
                      <stop offset="55%" stopColor="#F9A8D4" />
                      <stop offset="100%" stopColor="#EC4899" />
                    </linearGradient>
                    <radialGradient id="cuteCenterGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#FFFDFD" />
                      <stop offset="65%" stopColor="#FCE7F3" />
                      <stop offset="100%" stopColor="#F9A8D4" />
                    </radialGradient>
                  </defs>

                  <ellipse
                    cx="90"
                    cy="154"
                    rx="54"
                    ry="9"
                    fill="none"
                    stroke="#F9A8D4"
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />

                  {[0, 60, 120, 180, 240, 300].map((deg) => (
                    <path
                      key={`outer-${deg}`}
                      d="M90 90 C68 58, 72 22, 90 12 C108 22, 112 58, 90 90 Z"
                      fill="url(#cuteOuterPetal)"
                      stroke="#F472B6"
                      strokeWidth="1.35"
                      transform={`rotate(${deg} 90 90)`}
                    />
                  ))}

                  {[30, 90, 150, 210, 270, 330].map((deg) => (
                    <path
                      key={`inner-${deg}`}
                      d="M90 90 C75 66, 78 36, 90 28 C102 36, 105 66, 90 90 Z"
                      fill="url(#cuteInnerPetal)"
                      fillOpacity="0.88"
                      stroke="#FBCFE8"
                      strokeOpacity="0.8"
                      strokeWidth="1"
                      transform={`rotate(${deg} 90 90)`}
                    />
                  ))}

                  <circle
                    cx="90"
                    cy="90"
                    r="23"
                    fill="url(#cuteCenterGlow)"
                    stroke="#F472B6"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M79 88 Q82 83 85 88"
                    fill="none"
                    stroke="#2B0E22"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M95 88 Q98 83 101 88"
                    fill="none"
                    stroke="#2B0E22"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <ellipse cx="77" cy="94" rx="4" ry="2.4" fill="#F43F5E" fillOpacity="0.52" />
                  <ellipse cx="103" cy="94" rx="4" ry="2.4" fill="#F43F5E" fillOpacity="0.52" />
                  <path
                    d="M86 94 Q90 98 94 94"
                    fill="none"
                    stroke="#2B0E22"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </svg>
              </motion.div>
            </div>

            {/* Copy & Personal Greeting */}
            <div className="relative z-10 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F9A8D4]">
                {userName ? `Hai, ${userName}` : 'Lily Hologram Greeting'}
              </p>
              <h2
                id="lily-popup-title"
                className="mt-1.5 font-serif text-2xl font-semibold text-[#FFFDFD]"
              >
                {activeMessage.title}
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#FCE4EC]/85">
                {activeMessage.body}
              </p>

              {isLoggedInContext && (
                <p className="mt-3 text-xs font-medium text-[#F9B4D8] tabular-nums">
                  {bucketCount} bucket aktif · {fileCount} berkas mekar rapi di cloud
                </p>
              )}
            </div>

            {/* Cute Interactive Actions */}
            <div className="relative z-10 mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleBloomAgain}
                className="btn-holo-glass w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium"
              >
                <Sparkles className="h-4 w-4 text-[#F9A8D4]" />
                Mekar Lagi
              </button>

              {isLoggedInContext ? (
                <Link
                  to="/files"
                  onClick={onClose}
                  className="btn-holo-cute w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm"
                >
                  <CloudUpload className="h-4 w-4" />
                  Buka File Manager
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-holo-cute w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm"
                >
                  <Heart className="h-4 w-4" />
                  Lanjut Masuk
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
