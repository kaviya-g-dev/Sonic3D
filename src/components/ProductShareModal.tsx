import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Check,
  Copy,
  ExternalLink,
  Headphones,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { Product } from '../types';
import { copyTextToClipboard } from '../utils/referral';
import { buildProductShareData, supportsNativeWebShare } from '../utils/share';

export interface ShareTarget {
  product: Product;
  variant?: string;
}

interface ProductShareModalProps {
  target: ShareTarget | null;
  onClose: () => void;
  onCopiedLink: (productName: string) => void;
  onSharedNative?: (productName: string) => void;
}

export default function ProductShareModal({
  target,
  onClose,
  onCopiedLink,
  onSharedNative,
}: ProductShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = !!useReducedMotion();
  const hasNativeShare = supportsNativeWebShare();

  useEffect(() => {
    if (target) {
      setCopied(false);
      setImgError(false);
      const raf = window.requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  const shareData = target
    ? buildProductShareData(target.product, target.variant)
    : null;

  const handleCopy = async () => {
    if (!target || !shareData) return;
    await copyTextToClipboard(shareData.url);
    setCopied(true);
    onCopiedLink(target.product.name);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    if (!target || !shareData || !hasNativeShare) return;
    try {
      await navigator.share({
        title: shareData.title,
        text: shareData.text,
        url: shareData.url,
      });
      onSharedNative?.(target.product.name);
      onClose();
    } catch {
      // User dismissed native share sheet — ignore silently
    }
  };

  return (
    <AnimatePresence>
      {target && shareData && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Share Dialog */}
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl glass-panel glass-panel-blur p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-600/25 bg-cyan-600/10 text-cyan-700 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-300">
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="share-modal-title"
                    className="font-display text-base font-semibold text-[var(--text-primary)]"
                  >
                    Share Product
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Copy link or send directly
                  </p>
                </div>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close share dialog"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Product Summary Strip */}
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
              {!imgError ? (
                <img
                  src={target.product.image}
                  alt={target.product.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-12 w-12 shrink-0 rounded-lg object-cover bg-[var(--surface-card-media)]"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-card-media)] text-[var(--text-muted)]">
                  <Headphones className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {target.product.name}
                </p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {target.variant || target.product.defaultFinish || target.product.edition} ·{' '}
                  <span className="font-mono text-[var(--text-primary)] tabular-nums">
                    ${target.product.price}
                  </span>
                </p>
              </div>
            </div>

            {/* Direct Link Copy Box */}
            <div className="mt-4">
              <label
                htmlFor="product-share-url"
                className="block text-[11px] font-medium text-[var(--text-secondary)]"
              >
                Product Link
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="product-share-url"
                  type="text"
                  readOnly
                  value={shareData.url}
                  onClick={(e) => (e.currentTarget as HTMLInputElement).select()}
                  aria-label="Shareable product link"
                  className="h-10 min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-3 font-mono text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Share Destinations */}
            <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
              <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                Quick Share
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <a
                  href={shareData.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>WhatsApp</span>
                  <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                </a>

                <a
                  href={shareData.xHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap"
                >
                  <span className="font-mono text-xs font-bold" aria-hidden="true">
                    𝕏
                  </span>
                  <span>Post on X</span>
                  <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                </a>
              </div>

              {hasNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-3 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                  <span>Share via Device Sheet</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
