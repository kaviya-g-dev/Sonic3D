import { useState } from 'react';
import { Eye, Headphones, History, Plus, Trash2 } from 'lucide-react';
import { Product } from '../types';

interface RecentlyViewedSectionProps {
  products: Product[];
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onClearHistory: () => void;
}

function RecentlyViewedCard({
  product,
  onQuickView,
  onQuickAdd,
}: {
  product: Product;
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <article
      tabIndex={0}
      onClick={() => onQuickView(product)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onQuickView(product);
        }
      }}
      aria-label={`${product.name}, $${product.price}. Press Enter or Space for quick view.`}
      className="group snap-start flex w-[256px] sm:w-[268px] shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] transition-colors duration-200 hover:border-[var(--border-strong)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-card-media)]">
        {!imgError ? (
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--text-muted)]">
            <Headphones className="h-7 w-7" aria-hidden="true" />
            <span className="text-[11px]">{product.name}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
            <span className="truncate uppercase tracking-wider font-medium">
              {product.category}
            </span>
            <span className="shrink-0 text-[var(--text-muted)]">
              {product.edition}
            </span>
          </div>

          <h3 className="mt-1.5 truncate font-display text-base font-semibold text-[var(--text-primary)] group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
          <span className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums">
            ${product.price}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              aria-label={`Quick view ${product.name}`}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>View</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product);
              }}
              aria-label={`Add ${product.name} to cart`}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--cta-bg)] px-2.5 text-[11px] font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function RecentlyViewedSection({
  products,
  onQuickView,
  onQuickAdd,
  onClearHistory,
}: RecentlyViewedSectionProps) {
  return (
    <section
      id="recently-viewed"
      aria-labelledby="recently-viewed-heading"
      className="border-t border-[var(--border-subtle)] bg-[var(--surface-page)] transition-colors duration-200"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              <History className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Browsing History</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">
                {products.length}/5
              </span>
            </div>
            <h2
              id="recently-viewed-heading"
              className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl"
            >
              Recently Viewed
            </h2>
          </div>

          {products.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {products.length === 0 ? (
          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No recently viewed products yet
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Click any model&apos;s Details or Quick View button above to keep your last 5 inspected items handy here.
              </p>
            </div>
            <a
              href="#collection"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap"
            >
              Browse Collection
            </a>
          </div>
        ) : (
          <div
            role="region"
            aria-label="Recently viewed products horizontal list"
            className="mt-8 flex flex-nowrap gap-4 overflow-x-auto pb-3 snap-x snap-mandatory"
          >
            {products.map((product) => (
              <RecentlyViewedCard
                key={product.id}
                product={product}
                onQuickView={onQuickView}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
