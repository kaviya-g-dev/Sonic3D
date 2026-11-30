import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { GitCompareArrows, X } from 'lucide-react';
import { Product } from '../types';

interface ComparisonBarProps {
  products: Product[];
  onRemove: (productId: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export default function ComparisonBar({
  products,
  onRemove,
  onClear,
  onOpenCompare,
}: ComparisonBarProps) {
  const reducedMotion = useReducedMotion();
  const visible = products.length >= 2;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          role="region"
          aria-label="Product comparison tray"
          className="fixed bottom-4 left-1/2 z-40 w-[min(780px,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl glass-panel glass-panel-blur px-4 py-3 shadow-2xl"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
                <GitCompareArrows
                  className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400"
                  aria-hidden="true"
                />
                <span className="font-mono tabular-nums text-[var(--text-primary)]">
                  {products.length}/3
                </span>
              </span>

              {products.map((product) => (
                <div
                  key={product.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] pl-1.5 pr-2 py-1 text-xs text-[var(--text-primary)]"
                >
                  <img
                    src={product.image}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded object-cover bg-[var(--surface-card-media)]"
                  />
                  <span className="max-w-[120px] truncate font-medium">{product.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemove(product.id)}
                    aria-label={`Remove ${product.name} from comparison`}
                    className="rounded p-0.5 text-[var(--text-secondary)] transition-colors hover:bg-zinc-950/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onClear}
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onOpenCompare}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
              >
                <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compare ({products.length})</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
