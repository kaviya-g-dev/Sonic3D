import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, PackageCheck, X } from 'lucide-react';
import { OrderConfirmation } from '../types';

interface OrderConfirmationModalProps {
  order: OrderConfirmation | null;
  onClose: () => void;
}

function formatMoney(value: number): string {
  return Number.isInteger(value) ? `$${value}` : `$${value.toFixed(2)}`;
}

export default function OrderConfirmationModal({
  order,
  onClose,
}: OrderConfirmationModalProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  return (
    <AnimatePresence>
      {order && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-confirmation-title"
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
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl glass-panel glass-panel-blur p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close order confirmation"
              className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/12 border border-cyan-600/25 dark:bg-cyan-400/15 dark:border-cyan-400/30 text-cyan-600 dark:text-cyan-400">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="font-mono text-xs text-cyan-700 dark:text-cyan-400 tabular-nums">
                  Order ID · {order.orderId}
                </div>
                <h2
                  id="order-confirmation-title"
                  className="font-display text-2xl font-semibold text-[var(--text-primary)]"
                >
                  Order Confirmed
                </h2>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              Your acoustic hardware order is queued for acoustic calibration and dispatch.
              Placed at {order.placedAt}.
            </p>

            {/* Itemized Receipt */}
            <div className="mt-6 max-h-56 overflow-y-auto border-y border-[var(--border-subtle)] py-3">
              <ul className="divide-y divide-[var(--border-subtle)]">
                {order.items.map((item) => (
                  <li
                    key={item.key}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--text-primary)]">
                        {item.name}{' '}
                        <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                          × {item.quantity}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        {item.swatchHex && (
                          <span
                            className="inline-block h-2 w-2 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                            style={{ backgroundColor: item.swatchHex }}
                            aria-hidden="true"
                          />
                        )}
                        <span>{item.variant}</span>
                      </div>
                    </div>
                    <span className="font-mono text-[var(--text-primary)] tabular-nums shrink-0">
                      {formatMoney(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Totals Breakdown */}
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <dt>Subtotal</dt>
                <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                  {formatMoney(order.subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <dt>Estimated Tax (8%)</dt>
                <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                  {formatMoney(order.tax)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <dt>Express Shipping</dt>
                <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                  {order.shipping === 0 ? 'Complimentary' : formatMoney(order.shipping)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-sm font-semibold text-[var(--text-primary)]">
                <dt>Total Paid</dt>
                <dd className="font-mono tabular-nums">{formatMoney(order.total)}</dd>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <dt>Valence Loyalty Points Earned</dt>
                <dd className="font-mono font-medium text-cyan-700 dark:text-cyan-300 tabular-nums">
                  +{order.loyaltyPoints.toLocaleString()} pts
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <PackageCheck
                  className="h-4 w-4 text-[var(--text-primary)]"
                  aria-hidden="true"
                />
                <span>Estimated dispatch in 24 hours</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[var(--cta-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
