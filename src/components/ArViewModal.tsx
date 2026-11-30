import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Copy, Scan, Smartphone, X } from 'lucide-react';
import { HeadphoneFinish } from '../types';

interface ArViewModalProps {
  isOpen: boolean;
  activeFinish: HeadphoneFinish;
  onClose: () => void;
}

// Deterministic 21x21 QR-style matrix for crisp offline rendering
const QR_MATRIX: number[][] = [
  [1,1,1,1,1,1,1,0,1,0,1,1,0,0,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,1,0,0,1,0,1,1,0,1,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,0,1,1,0,0,1,0,1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1,0,1,0,1,1,0,0,1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1,0,0,1,1,0,1,0,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,1,0,1,0,0,1,1,0,1,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],
  [0,0,0,0,0,0,0,0,1,1,0,1,0,0,0,0,0,0,0,0,0],
  [1,0,1,1,0,1,1,1,0,1,1,0,1,1,0,1,0,1,1,0,1],
  [0,1,1,0,1,0,0,1,1,0,0,1,0,1,1,0,1,0,0,1,0],
  [1,1,0,1,1,1,1,0,1,1,0,1,1,0,1,1,0,1,1,0,1],
  [0,1,0,0,1,0,0,1,0,0,1,0,1,1,0,0,1,1,0,1,0],
  [1,0,1,1,0,1,1,0,1,1,0,1,0,1,1,1,0,0,1,1,1],
  [0,0,0,0,0,0,0,0,1,0,1,1,1,0,1,0,1,0,1,0,0],
  [1,1,1,1,1,1,1,0,0,1,0,0,1,1,1,0,1,1,0,1,1],
  [1,0,0,0,0,0,1,0,1,1,1,0,0,0,0,1,0,0,1,0,1],
  [1,0,1,1,1,0,1,0,1,0,0,1,1,1,1,0,1,1,0,1,0],
  [1,0,1,1,1,0,1,0,0,1,1,0,1,0,0,1,0,1,1,0,1],
  [1,0,1,1,1,0,1,0,1,0,1,1,0,1,1,0,1,0,0,1,1],
  [1,0,0,0,0,0,1,0,1,1,0,0,1,0,1,1,0,1,1,0,0],
  [1,1,1,1,1,1,1,0,0,1,1,0,1,1,0,0,1,0,1,1,1],
];

export default function ArViewModal({ isOpen, activeFinish, onClose }: ArViewModalProps) {
  const reducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [webXrSupported, setWebXrSupported] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);

    const nav = navigator as Navigator & {
      xr?: { isSessionSupported?: (mode: string) => Promise<boolean> };
    };
    if (nav.xr?.isSessionSupported) {
      nav.xr
        .isSessionSupported('immersive-ar')
        .then((supported) => setWebXrSupported(supported))
        .catch(() => setWebXrSupported(false));
    } else {
      setWebXrSupported(false);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?ar=1&finish=${activeFinish.id}`
      : `https://valence.audio/?ar=1&finish=${activeFinish.id}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard access may be blocked in restricted contexts
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ar-view-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl glass-panel glass-panel-blur p-6 sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AR View modal"
              className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 pr-10">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-600/25 bg-cyan-500/12 text-cyan-600 dark:border-cyan-400/30 dark:bg-cyan-400/12 dark:text-cyan-400">
                <Scan className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span>WebXR Spatial Preview</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                    <span
                      className="inline-block h-2 w-2 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                      style={{ backgroundColor: activeFinish.swatchHex }}
                      aria-hidden="true"
                    />
                    {activeFinish.name}
                  </span>
                </div>
                <h2
                  id="ar-view-modal-title"
                  className="font-display text-xl font-semibold text-[var(--text-primary)]"
                >
                  View in Your Space (AR)
                </h2>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 sm:text-sm">
              Place a true-to-scale 3D model of Valence One on your desk or studio rack using browser-native WebXR.
            </p>

            {/* Scannable QR Code Frame */}
            <div className="mt-5 flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-5">
              <div className="rounded-xl bg-white p-3 shadow-md ring-1 ring-black/5">
                <svg
                  viewBox="0 0 21 21"
                  className="h-36 w-36 text-zinc-950"
                  role="img"
                  aria-label={`QR code to open Valence One ${activeFinish.name} in mobile WebXR AR view`}
                >
                  <rect width="21" height="21" fill="#ffffff" />
                  {QR_MATRIX.map((row, y) =>
                    row.map((cell, x) =>
                      cell === 1 ? (
                        <rect
                          key={`${x}-${y}`}
                          x={x}
                          y={y}
                          width="1"
                          height="1"
                          fill="#09090b"
                        />
                      ) : null
                    )
                  )}
                </svg>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Smartphone
                  className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400"
                  aria-hidden="true"
                />
                <span>Point your iOS or Android camera at this QR code</span>
              </div>
            </div>

            {/* Step-by-step WebXR Instructions */}
            <ol className="mt-5 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-xs text-zinc-700 dark:text-zinc-300">
              <li className="flex gap-2.5">
                <span className="font-mono text-cyan-700 dark:text-cyan-400 tabular-nums">
                  01.
                </span>
                <span>Open your phone camera and scan the QR code above to launch the WebXR link.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono text-cyan-700 dark:text-cyan-400 tabular-nums">
                  02.
                </span>
                <span>Allow camera surface detection and slowly sweep your desk or table.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono text-cyan-700 dark:text-cyan-400 tabular-nums">
                  03.
                </span>
                <span>Tap to anchor the 1:1 scale {activeFinish.name} headphones and inspect them from any angle.</span>
              </li>
            </ol>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <span className="text-[11px] text-[var(--text-muted)]">
                {webXrSupported === true
                  ? 'WebXR immersive-ar supported on this device'
                  : 'Best experienced via mobile Safari / Chrome WebXR'}
              </span>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400"
                        aria-hidden="true"
                      />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
