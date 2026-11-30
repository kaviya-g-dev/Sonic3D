import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { GitCompareArrows, Headphones, ShoppingBag, X } from 'lucide-react';
import { VARIANT_SWATCH_HEX } from '../data/catalog';
import { Product } from '../types';
import StarRating from './StarRating';

interface ComparisonModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRemoveProduct: (productId: string) => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
}

export default function ComparisonModal({
  isOpen,
  products,
  onClose,
  onRemoveProduct,
  onAddToCart,
}: ComparisonModalProps) {
  const reducedMotion = useReducedMotion();
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const getActiveVariant = (product: Product) =>
    selectedVariants[product.id] ||
    product.defaultFinish ||
    product.finishes?.[0] ||
    'Standard';

  return (
    <AnimatePresence>
      {isOpen && products.length >= 2 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="comparison-modal-title"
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
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl glass-panel glass-panel-blur"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4 sm:px-8">
              <div className="flex items-center gap-2.5">
                <GitCompareArrows
                  className="h-4 w-4 text-cyan-600 dark:text-cyan-400"
                  aria-hidden="true"
                />
                <h2
                  id="comparison-modal-title"
                  className="font-display text-lg font-semibold text-[var(--text-primary)] sm:text-xl"
                >
                  Side-by-Side Hardware Comparison
                </h2>
                <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                  ({products.length})
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close product comparison"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Side-by-Side Columns */}
            <div className="flex-1 overflow-auto p-6 sm:p-8">
              <div
                className={`grid gap-5 min-w-[620px] ${
                  products.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                {products.map((product) => {
                  const activeVariant = getActiveVariant(product);
                  const isLimited = product.availability === 'Limited';

                  return (
                    <div
                      key={product.id}
                      className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] overflow-hidden"
                    >
                      <div>
                        {/* Preview Image */}
                        <div className="relative aspect-[4/3] w-full bg-[var(--surface-card-media)]">
                          {!imgErrors[product.id] ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setImgErrors((prev) => ({ ...prev, [product.id]: true }))
                              }
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                              <Headphones className="h-10 w-10" aria-hidden="true" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemoveProduct(product.id)}
                            aria-label={`Remove ${product.name} from comparison`}
                            className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-zinc-950/80 text-zinc-100 transition-colors hover:border-white/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Core Info */}
                        <div className="p-5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-[var(--text-secondary)] uppercase tracking-wider">
                              {product.edition}
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                isLimited
                                  ? 'border-amber-600/25 bg-amber-500/10 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300'
                                  : 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300'
                              }`}
                            >
                              {product.availability}
                            </span>
                          </div>

                          <h3 className="mt-2 font-display text-base font-semibold text-[var(--text-primary)]">
                            {product.name}
                          </h3>

                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums">
                              ${product.price}
                            </span>
                            <div className="flex items-center gap-1.5 text-xs">
                              <StarRating rating={product.rating} size="sm" />
                              <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                                {product.rating.toFixed(1)}
                              </span>
                            </div>
                          </div>

                          {/* Color / Edition Selector */}
                          {product.finishes && product.finishes.length > 0 && (
                            <div className="mt-4 border-t border-[var(--border-subtle)] pt-3.5">
                              <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                                Color / Edition:{' '}
                                <span className="text-[var(--text-primary)]">{activeVariant}</span>
                              </div>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {product.finishes.map((variant) => {
                                  const selected = activeVariant === variant;
                                  const swatchHex = VARIANT_SWATCH_HEX[variant];
                                  return (
                                    <button
                                      key={variant}
                                      type="button"
                                      onClick={() =>
                                        setSelectedVariants((prev) => ({
                                          ...prev,
                                          [product.id]: variant,
                                        }))
                                      }
                                      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer ${
                                        selected
                                          ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                                          : 'border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                                      }`}
                                    >
                                      {swatchHex && (
                                        <span
                                          className="inline-block h-2 w-2 rounded-full ring-1 ring-black/25 dark:ring-white/25"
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

                          {/* Key Specs */}
                          <dl className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                            {product.specs.map((spec) => (
                              <div key={spec.label} className="py-2 text-xs">
                                <dt className="text-[11px] text-[var(--text-muted)]">
                                  {spec.label}
                                </dt>
                                <dd className="mt-0.5 font-mono text-[var(--text-primary)] tabular-nums">
                                  {spec.value}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      </div>

                      {/* Add to Cart Footer */}
                      <div className="border-t border-[var(--border-subtle)] p-4">
                        <button
                          type="button"
                          onClick={() => onAddToCart(product, activeVariant, 1)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add to Cart · ${product.price}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
