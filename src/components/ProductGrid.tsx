import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpDown, Heart, Search, X } from 'lucide-react';
import { Product, ProductEdition, SortOption } from '../types';
import TiltProductCard from './TiltProductCard';

interface ProductGridProps {
  products: Product[];
  wishlistIds: string[];
  compareIds: string[];
  onToggleWishlist: (product: Product) => void;
  onToggleCompare: (product: Product) => void;
  onOpenWishlist: () => void;
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onShare: (product: Product) => void;
}

const EDITIONS: ProductEdition[] = [
  'All',
  'Pro Series',
  'Sport Edition',
  'Limited',
];

export default function ProductGrid({
  products,
  wishlistIds,
  compareIds,
  onToggleWishlist,
  onToggleCompare,
  onOpenWishlist,
  onQuickView,
  onQuickAdd,
  onShare,
}: ProductGridProps) {
  const [selectedEdition, setSelectedEdition] = useState<ProductEdition>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const gridRef = useRef<HTMLDivElement>(null);

  const visibleProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      if (selectedEdition !== 'All' && product.edition !== selectedEdition) {
        return false;
      }
      if (!query) return true;

      const haystack = [
        product.name,
        product.tagline,
        product.category,
        product.edition,
        product.availability,
        product.badge ?? '',
        ...(product.finishes ?? []),
        ...product.tags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });

    if (sortBy === 'price-asc') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      filtered.sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [products, selectedEdition, sortBy, searchQuery]);

  const hasActiveFilters = selectedEdition !== 'All' || searchQuery.trim().length > 0;

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % EDITIONS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + EDITIONS.length) % EDITIONS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = EDITIONS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      setSelectedEdition(EDITIONS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>, productId: string) => {
    const currentIndex = visibleProducts.findIndex((p) => p.id === productId);
    if (currentIndex === -1 || !gridRef.current) return;

    const cols = Math.max(
      1,
      window.getComputedStyle(gridRef.current).gridTemplateColumns.split(' ').length
    );

    let targetIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      targetIndex = (currentIndex + 1) % visibleProducts.length;
    } else if (e.key === 'ArrowLeft') {
      targetIndex = (currentIndex - 1 + visibleProducts.length) % visibleProducts.length;
    } else if (e.key === 'ArrowDown') {
      targetIndex = Math.min(visibleProducts.length - 1, currentIndex + cols);
    } else if (e.key === 'ArrowUp') {
      targetIndex = Math.max(0, currentIndex - cols);
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = visibleProducts.length - 1;
    }

    if (targetIndex !== null) {
      e.preventDefault();
      const targetId = visibleProducts[targetIndex]?.id;
      if (targetId) {
        const el = gridRef.current.querySelector<HTMLElement>(
          `[data-product-card="${targetId}"]`
        );
        el?.focus();
      }
    }
  };

  return (
    <section id="collection" className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10 lg:py-24">
      <div className="flex flex-col gap-6 border-b border-[var(--border-subtle)] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            <span>Studio Collection</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[var(--text-muted)]">
              {visibleProducts.length} {visibleProducts.length === 1 ? 'Model' : 'Models'}
            </span>
          </div>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl text-balance">
            Precision Acoustic Hardware
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Every listening instrument and anodized companion engineered to matching acoustic tolerances.
          </p>
        </div>

        {/* Search Input, Edition Filter Controls, Price Sort & Saved Wishlist Trigger */}
        <div className="flex flex-col gap-3 sm:items-end">
          <div className="flex flex-wrap items-center gap-3 w-full lg:justify-end">
            <div className="relative flex-1 min-w-[220px] sm:flex-initial sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <label htmlFor="product-search" className="sr-only">
                Search products by name or tag
              </label>
              <input
                id="product-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search models or tags..."
                className="h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control)] pl-8 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear product search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <ArrowUpDown
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <label htmlFor="product-sort" className="sr-only">
                Sort products by price
              </label>
              <select
                id="product-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-9 appearance-none rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control)] pl-8 pr-8 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 text-[10px] text-[var(--text-secondary)]"
              >
                ▾
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenWishlist}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  wishlistIds.length > 0
                    ? 'fill-rose-500 text-rose-500 dark:fill-rose-400 dark:text-rose-400'
                    : 'text-[var(--text-secondary)]'
                }`}
                aria-hidden="true"
              />
              <span>Wishlist</span>
              <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                ({wishlistIds.length})
              </span>
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Filter products by edition"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control)] p-1"
          >
            {EDITIONS.map((edition, index) => {
              const active = selectedEdition === edition;
              return (
                <button
                  key={edition}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setSelectedEdition(edition)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {edition}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3-Column Product Grid */}
      {visibleProducts.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-6 py-16 text-center">
          <Search className="h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
          <h3 className="mt-4 font-display text-lg font-medium text-[var(--text-primary)]">
            No matching hardware found
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-[var(--text-secondary)]">
            No models match &ldquo;{searchQuery.trim() || selectedEdition}&rdquo;. Try another keyword such as wireless, planar, DAC, or ANC.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedEdition('All');
              }}
              className="mt-5 rounded-lg bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div
          ref={gridRef}
          className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8"
        >
          {visibleProducts.map((product) => (
            <TiltProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              isCompared={compareIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onToggleCompare={onToggleCompare}
              onQuickView={onQuickView}
              onQuickAdd={onQuickAdd}
              onShare={onShare}
              onCardKeyDown={handleCardKeyDown}
            />
          ))}
        </div>
      )}
    </section>
  );
}
