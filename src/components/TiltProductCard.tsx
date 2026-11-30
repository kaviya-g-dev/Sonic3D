import React, { useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { Eye, GitCompareArrows, Headphones, Heart, Plus, Share2 } from 'lucide-react';
import { Product } from '../types';
import StarRating from './StarRating';

interface TiltProductCardProps {
  product: Product;
  isWishlisted: boolean;
  isCompared: boolean;
  onToggleWishlist: (product: Product) => void;
  onToggleCompare: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onShare: (product: Product) => void;
  onCardKeyDown?: (e: React.KeyboardEvent<HTMLElement>, productId: string) => void;
}

export default function TiltProductCard({
  product,
  isWishlisted,
  isCompared,
  onToggleWishlist,
  onToggleCompare,
  onQuickView,
  onQuickAdd,
  onShare,
  onCardKeyDown,
}: TiltProductCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [imgError, setImgError] = useState(false);
  const reducedMotion = useReducedMotion();

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const springConfig = { stiffness: 260, damping: 24, mass: 0.6 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(smoothY, [0, 1], [6, -6]);
  const rotateY = useTransform(smoothX, [0, 1], [-6, 6]);
  const glareX = useTransform(smoothX, [0, 1], [15, 85]);
  const glareY = useTransform(smoothY, [0, 1], [15, 85]);
  const glareBackground = useMotionTemplate`radial-gradient(circle 280px at ${glareX}% ${glareY}%, rgba(255,255,255,0.07), transparent 70%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width);
    mouseY.set((e.clientY - rect.top) / rect.height);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  const isLimited = product.availability === 'Limited';

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onQuickView(product);
      return;
    }
    onCardKeyDown?.(e, product.id);
  };

  return (
    <motion.article
      ref={cardRef}
      data-product-card={product.id}
      tabIndex={0}
      aria-label={`${product.name}, $${product.price}, ${product.availability}. Press Enter or Space for details.`}
      onClick={() => onQuickView(product)}
      onKeyDown={handleCardKeyDown}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        reducedMotion
          ? undefined
          : {
              perspective: 1000,
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
      }
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-sm dark:shadow-none transition-colors duration-200 hover:border-[var(--border-strong)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
    >
      {/* Dynamic subtle specular sheen following cursor */}
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glareBackground }}
        />
      )}

      {/* 4:3 Studio Image Container */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          onQuickView(product);
        }}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-card-media)] cursor-pointer"
      >
        {!imgError ? (
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-100 dark:bg-gradient-to-br dark:from-zinc-900 dark:to-zinc-950 p-6 text-zinc-500">
            <Headphones className="h-10 w-10" aria-hidden="true" />
            <span className="text-xs font-medium">{product.name}</span>
          </div>
        )}

        {/* Compare Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleCompare(product);
          }}
          aria-pressed={isCompared}
          aria-label={isCompared ? `Remove ${product.name} from comparison` : `Select ${product.name} to compare`}
          className={`absolute top-3 left-3 z-20 inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer ${
            isCompared
              ? 'border-cyan-500/60 bg-cyan-950/90 text-cyan-200 dark:border-cyan-400/60 dark:bg-cyan-400/15 dark:text-cyan-300'
              : 'border-white/20 bg-zinc-950/75 text-zinc-100 hover:border-white/40 hover:text-white'
          }`}
        >
          <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isCompared ? 'Compared' : 'Compare'}</span>
        </button>

        {/* Share Action Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onShare(product);
          }}
          aria-label={`Share ${product.name}`}
          title={`Share ${product.name}`}
          className="absolute top-3 right-[3.25rem] z-20 flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-zinc-950/75 text-zinc-100 transition-colors duration-150 hover:border-white/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product);
          }}
          aria-pressed={isWishlisted}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer ${
            isWishlisted
              ? 'border-rose-400/50 bg-zinc-950/90 text-rose-400'
              : 'border-white/20 bg-zinc-950/75 text-zinc-100 hover:border-white/40 hover:text-white'
          }`}
        >
          <Heart
            className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`}
            aria-hidden="true"
          />
        </button>

        {/* Quick View subtle hover action */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Quick View
          </span>
          <span className="text-xs font-medium text-zinc-300">
            {product.edition}
          </span>
        </div>
      </div>

      {/* Card Body with strict clean metadata hierarchy */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <div className="flex items-center gap-1.5 truncate">
              <span className="uppercase tracking-wider font-medium">{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--text-muted)]">{product.edition}</span>
            </div>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                isLimited
                  ? 'border-amber-600/25 bg-amber-500/10 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300'
                  : 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300'
              }`}
            >
              {product.availability}
            </span>
          </div>

          <h3 className="mt-2 font-display text-lg font-semibold text-[var(--text-primary)]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              className="rounded-sm text-left transition-colors hover:text-cyan-700 dark:hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          <p className="mt-1 text-sm text-[var(--text-secondary)] line-clamp-2">
            {product.tagline}
          </p>

          {/* Customer Rating & Feedback Summary */}
          <div className="mt-4 border-t border-[var(--border-subtle)] pt-3.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              className="group/rating inline-flex items-center gap-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-sm cursor-pointer"
            >
              <StarRating rating={product.rating} size="sm" />
              <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                {product.rating.toFixed(1)}
              </span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--text-secondary)] tabular-nums transition-colors group-hover/rating:text-cyan-700 dark:group-hover/rating:text-cyan-300">
                {product.reviewCount} reviews
              </span>
            </button>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
              {product.reviewSummary}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
          <span className="font-mono text-base font-medium text-[var(--text-primary)] tabular-nums">
            ${product.price}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Details
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
