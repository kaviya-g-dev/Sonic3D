import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Headphones, Heart, Minus, Plus, Share2, ShoppingBag, X } from 'lucide-react';
import { VARIANT_SWATCH_HEX } from '../data/catalog';
import { FinishId, Product } from '../types';
import StarRating from './StarRating';
import BatteryLifeWidget from './BatteryLifeWidget';

interface QuickViewModalProps {
  product: Product | null;
  isWishlisted: boolean;
  shareSuspended?: boolean;
  onToggleWishlist: (product: Product, variant?: string) => void;
  onClose: () => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  onShare?: (product: Product, variant: string) => void;
  onSync3DFinish?: (finishId: FinishId) => void;
}

const FINISH_NAME_TO_ID: Record<string, FinishId> = {
  'Matte Black': 'matte-black',
  'Neon Cyan': 'neon-cyan',
  'Crimson Red': 'crimson-red',
  'Titanium Silver': 'titanium-silver',
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function QuickViewModal({
  product,
  isWishlisted,
  shareSuspended = false,
  onToggleWishlist,
  onClose,
  onAddToCart,
  onShare,
  onSync3DFinish,
}: QuickViewModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [imgError, setImgError] = useState(false);
  const reducedMotion = useReducedMotion();

  const modalSurfaceRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const finishOptionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.defaultFinish || product.finishes?.[0] || 'Standard');
      setQuantity(1);
      setImgError(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (shareSuspended) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalSurfaceRef.current) {
        const focusables = Array.from(
          modalSurfaceRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !modalSurfaceRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !modalSurfaceRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, [product, onClose, shareSuspended]);

  const handleVariantSelect = (variant: string) => {
    setSelectedVariant(variant);
    if (product?.id === 'valence-one' && onSync3DFinish && FINISH_NAME_TO_ID[variant]) {
      onSync3DFinish(FINISH_NAME_TO_ID[variant]);
    }
  };

  const handleFinishKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    finishes: string[],
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % finishes.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + finishes.length) % finishes.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = finishes.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      handleVariantSelect(finishes[nextIndex]);
      finishOptionRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <AnimatePresence>
      {product && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal Surface */}
          <motion.div
            ref={modalSurfaceRef}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 grid max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl glass-panel glass-panel-blur md:grid-cols-12"
          >
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
              {onShare && (
                <button
                  type="button"
                  onClick={() =>
                    onShare(
                      product,
                      selectedVariant ||
                        product.defaultFinish ||
                        product.finishes?.[0] ||
                        'Standard'
                    )
                  }
                  aria-label={`Share ${product.name}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                  <span>Share</span>
                </button>
              )}
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close product details"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Left Visual Column */}
            <div className="relative bg-[var(--surface-card-media)] md:col-span-5">
              {!imgError ? (
                <img
                  src={product.image}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-60 w-full object-cover md:h-full"
                />
              ) : (
                <div className="flex h-60 w-full flex-col items-center justify-center gap-2 bg-zinc-100 dark:bg-zinc-900 text-[var(--text-muted)] md:h-full">
                  <Headphones className="h-12 w-12" />
                  <span className="text-sm">{product.name}</span>
                </div>
              )}
            </div>

            {/* Right Purchase & Review Module */}
            <div className="flex max-h-[calc(90vh-15rem)] flex-col md:col-span-7 md:max-h-[90vh]">
              <div
                tabIndex={0}
                aria-label={`${product.name} specifications and reviews`}
                className="flex-1 overflow-y-auto p-6 sm:p-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-500"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] pr-28">
                  <span className="uppercase tracking-wider">{product.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{product.edition}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      product.availability === 'Limited'
                        ? 'border-amber-600/25 bg-amber-500/10 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300'
                        : 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300'
                    }`}
                  >
                    {product.availability}
                  </span>
                </div>

                <h2
                  id="quick-view-title"
                  className="mt-2 pr-10 font-display text-2xl font-semibold text-[var(--text-primary)]"
                >
                  {product.name}
                </h2>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="font-mono text-xl font-medium text-[var(--text-primary)] tabular-nums">
                    ${product.price}
                  </span>
                  <span className="text-[var(--text-muted)]" aria-hidden="true">
                    ·
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <StarRating rating={product.rating} size="md" />
                    <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                      {product.rating.toFixed(1)}
                    </span>
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      ({product.reviewCount} verified reviews)
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {product.description}
                </p>

                {/* Variant / Finish Selector */}
                {product.finishes && product.finishes.length > 0 && (
                  <div className="mt-5">
                    <div className="text-xs font-medium text-[var(--text-secondary)]">
                      Color / Edition:{' '}
                      <span className="text-[var(--text-primary)]">{selectedVariant}</span>
                    </div>
                    <div
                      role="radiogroup"
                      aria-label="Select color or edition"
                      className="mt-2.5 flex flex-wrap gap-2"
                    >
                      {product.finishes.map((variant, index) => {
                        const active = selectedVariant === variant;
                        const swatchHex = VARIANT_SWATCH_HEX[variant];
                        return (
                          <button
                            key={variant}
                            ref={(el) => {
                              finishOptionRefs.current[index] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            tabIndex={active ? 0 : -1}
                            onClick={() => handleVariantSelect(variant)}
                            onKeyDown={(e) =>
                              handleFinishKeyDown(e, product.finishes!, index)
                            }
                            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                                : 'border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {swatchHex && (
                              <span
                                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/25 dark:ring-white/25"
                                style={{ backgroundColor: swatchHex }}
                                aria-hidden="true"
                              />
                            )}
                            <span>{variant}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Acoustic Specifications Table */}
                <dl className="mt-6 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                  {product.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex items-center justify-between gap-4 py-2.5 text-xs"
                    >
                      <dt className="text-[var(--text-secondary)]">{spec.label}</dt>
                      <dd className="font-mono text-[var(--text-primary)] tabular-nums text-right">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {/* Customer Ratings & Reviews Section */}
                <section aria-labelledby="quick-view-reviews-heading" className="mt-6">
                  <div className="flex items-center justify-between gap-4">
                    <h3
                      id="quick-view-reviews-heading"
                      className="font-display text-sm font-semibold text-[var(--text-primary)]"
                    >
                      Customer Ratings &amp; Reviews
                    </h3>
                    <span className="font-mono text-xs text-cyan-700 dark:text-cyan-300 tabular-nums">
                      {product.rating.toFixed(1)} / 5.0 · {product.reviewCount} reviews
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {product.reviewSummary}
                  </p>

                  <ul className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                    {product.reviews.map((review) => (
                      <li key={review.id} className="py-3.5 first:pt-3.5 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-medium text-[var(--text-primary)]">
                              {review.author}
                            </span>
                            <span className="text-[var(--text-muted)]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[var(--text-secondary)]">{review.role}</span>
                          </div>
                          <StarRating rating={review.rating} size="sm" />
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                          &ldquo;{review.comment}&rdquo;
                        </p>

                        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                          <span>Verified finish: {review.verifiedVariant}</span>
                          <span aria-hidden="true">·</span>
                          <span>{review.date}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* Persistent Estimated Battery Life Mini-Widget */}
              <BatteryLifeWidget
                product={product}
                selectedVariant={
                  selectedVariant ||
                  product.defaultFinish ||
                  product.finishes?.[0] ||
                  'Standard'
                }
              />

              {/* Anchored Quantity, Wishlist & Add to Cart Footer */}
              <div className="shrink-0 flex items-center gap-3 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-6 py-4 sm:px-8">
                <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-10 w-9 items-center justify-center rounded-l-lg text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono text-sm text-[var(--text-primary)] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="flex h-10 w-9 items-center justify-center rounded-r-lg text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product, selectedVariant)}
                  aria-pressed={isWishlisted}
                  aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer ${
                    isWishlisted
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:border-rose-400/50 dark:bg-rose-500/15 dark:text-rose-400'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, selectedVariant, quantity);
                    onClose();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>Add to Cart</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">${product.price * quantity}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
