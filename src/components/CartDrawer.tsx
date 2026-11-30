import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Award, Bookmark, Heart, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartItem, WishlistItem } from '../types';
import {
  calculateCartTotals,
  formatMoney,
  FREE_SHIPPING_THRESHOLD,
  getLoyaltyTierInfo,
  POINTS_PER_DOLLAR,
} from '../utils/pricing';

export type DrawerTab = 'cart' | 'wishlist';

interface CartDrawerProps {
  isOpen: boolean;
  activeTab: DrawerTab;
  onChangeTab: (tab: DrawerTab) => void;
  items: CartItem[];
  wishlistItems: WishlistItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onSaveForLater: (item: CartItem) => void;
  onMoveWishlistToCart: (item: WishlistItem) => void;
  onRemoveFromWishlist: (productId: string) => void;
  onPlaceOrder: (summary: {
    subtotal: number;
    tax: number;
    shipping: number;
    total: number;
    loyaltyPoints: number;
  }) => void;
}

export default function CartDrawer({
  isOpen,
  activeTab,
  onChangeTab,
  items,
  wishlistItems,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onSaveForLater,
  onMoveWishlistToCart,
  onRemoveFromWishlist,
  onPlaceOrder,
}: CartDrawerProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const {
    subtotal,
    totalCount,
    qualifiesFreeShipping,
    shipping,
    tax,
    total,
    loyaltyPoints,
  } = calculateCartTotals(items);
  const tierInfo = getLoyaltyTierInfo(loyaltyPoints);
  const shippingProgress = Math.min((subtotal / FREE_SHIPPING_THRESHOLD) * 100, 100);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart and Wishlist"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Slide-Out Panel */}
          <motion.aside
            initial={reducedMotion ? { opacity: 0 } : { x: '100%' }}
            animate={{ x: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--surface-elevated)] glass-panel-blur shadow-2xl"
          >
            {/* Header & Drawer Tab Switcher */}
            <div className="border-b border-[var(--border-subtle)] px-6 pt-5 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {activeTab === 'cart' ? (
                    <ShoppingBag
                      className="h-4 w-4 text-[var(--text-secondary)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Heart
                      className="h-4 w-4 text-rose-600 dark:text-rose-400"
                      aria-hidden="true"
                    />
                  )}
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    {activeTab === 'cart' ? 'Shopping Bag' : 'Saved Wishlist'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Cart | Wishlist Segmented Tabs */}
              <div
                role="tablist"
                aria-label="Drawer sections"
                className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'cart'}
                  onClick={() => onChangeTab('cart')}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === 'cart'
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cart</span>
                  <span className="font-mono tabular-nums">({totalCount})</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'wishlist'}
                  onClick={() => onChangeTab('wishlist')}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === 'wishlist'
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Wishlist</span>
                  <span className="font-mono tabular-nums">
                    ({wishlistItems.length})
                  </span>
                </button>
              </div>
            </div>

            {activeTab === 'cart' ? (
              <>
                {/* Free Shipping Progress */}
                {items.length > 0 && (
                  <div className="border-b border-[var(--border-subtle)] px-6 py-3.5 bg-zinc-950/[0.02] dark:bg-white/[0.02]">
                    <div className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300">
                      {qualifiesFreeShipping ? (
                        <span>Complimentary express studio shipping unlocked</span>
                      ) : (
                        <span>
                          Add{' '}
                          <span className="font-mono text-[var(--text-primary)] tabular-nums">
                            ${FREE_SHIPPING_THRESHOLD - subtotal}
                          </span>{' '}
                          for complimentary express shipping
                        </span>
                      )}
                      <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                        {Math.round(shippingProgress)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className="h-full bg-cyan-600 dark:bg-cyan-400 transition-all duration-300"
                        style={{ width: `${shippingProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Cart Body */}
                <div className="flex-1 overflow-y-auto px-6 py-5">
                  {items.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center py-12">
                      <ShoppingBag className="h-10 w-10 text-[var(--text-muted)]" aria-hidden="true" />
                      <h3 className="mt-4 font-display text-lg font-medium text-[var(--text-primary)]">
                        Your bag is empty
                      </h3>
                      <p className="mt-1.5 max-w-xs text-sm text-[var(--text-secondary)]">
                        Configure Valence One in 3D or select hardware from the collection below.
                      </p>
                      <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                        <Award
                          className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400/80"
                          aria-hidden="true"
                        />
                        <span>Earn {POINTS_PER_DOLLAR} Valence loyalty points per $1 spent</span>
                      </p>
                      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={onClose}
                          className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                        >
                          Browse Hardware
                        </button>
                        {wishlistItems.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onChangeTab('wishlist')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-bg-hover)] transition-colors cursor-pointer"
                          >
                            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>View Wishlist ({wishlistItems.length})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[var(--border-subtle)]">
                      {items.map((item) => (
                        <li key={item.key} className="flex gap-4 py-4 first:pt-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-20 w-24 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover bg-[var(--surface-card-media)]"
                          />
                          <div className="flex flex-1 flex-col justify-between min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                  {item.name}
                                </h3>
                                <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                                  {item.swatchHex && (
                                    <span
                                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                                      style={{ backgroundColor: item.swatchHex }}
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="truncate">{item.variant}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onSaveForLater(item)}
                                  aria-label={`Save ${item.name} for later`}
                                  title="Save for later"
                                  className="rounded-md p-1 text-[var(--text-muted)] hover:bg-zinc-950/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                                >
                                  <Bookmark className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(item.key)}
                                  aria-label={`Remove ${item.name} from bag`}
                                  className="rounded-md p-1 text-[var(--text-muted)] hover:bg-zinc-950/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                              <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)]">
                                <button
                                  type="button"
                                  aria-label={`Decrease quantity of ${item.name}`}
                                  onClick={() => onUpdateQty(item.key, -1)}
                                  className="flex h-7 w-7 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-7 text-center font-mono text-xs text-[var(--text-primary)] tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase quantity of ${item.name}`}
                                  onClick={() => onUpdateQty(item.key, 1)}
                                  className="flex h-7 w-7 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>

                              <span className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums">
                                {formatMoney(item.price * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Footer Totals & Place Order */}
                {items.length > 0 && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-6 py-5">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between text-[var(--text-secondary)]">
                        <span>Subtotal</span>
                        <span className="font-mono text-[var(--text-primary)] tabular-nums">
                          {formatMoney(subtotal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[var(--text-secondary)]">
                        <span>Estimated Tax (8%)</span>
                        <span className="font-mono text-[var(--text-primary)] tabular-nums">
                          {formatMoney(tax)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[var(--text-secondary)]">
                        <span>Express Shipping</span>
                        <span className="font-mono text-[var(--text-primary)] tabular-nums">
                          {shipping === 0 ? 'Complimentary' : formatMoney(shipping)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-semibold text-[var(--text-primary)]">
                        <span>Total</span>
                        <span className="font-mono tabular-nums">{formatMoney(total)}</span>
                      </div>
                    </div>

                    {/* Loyalty Points Visualizer */}
                    <div
                      aria-label="Loyalty points reward estimate"
                      className="mt-3.5 border-t border-[var(--border-subtle)] pt-3.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                          <Award
                            className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400"
                            aria-hidden="true"
                          />
                          <span>Valence Loyalty Points</span>
                        </span>
                        <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                          +{loyaltyPoints.toLocaleString()} pts
                        </span>
                      </div>

                      <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(tierInfo.overallProgressPercent)}
                        aria-label="Loyalty tier progress"
                        className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
                      >
                        <div
                          className="h-full bg-gradient-to-r from-cyan-600 to-cyan-500 dark:from-cyan-500 dark:to-cyan-300 transition-all duration-300"
                          style={{ width: `${tierInfo.overallProgressPercent}%` }}
                        />
                        <span
                          className="pointer-events-none absolute top-0 bottom-0 left-[25%] w-px bg-white/80 dark:bg-zinc-950/80"
                          aria-hidden="true"
                        />
                        <span
                          className="pointer-events-none absolute top-0 bottom-0 left-[50%] w-px bg-white/80 dark:bg-zinc-950/80"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                        <span className="truncate">
                          {tierInfo.nextTier ? (
                            <>
                              <span className="text-[var(--text-primary)]">{tierInfo.currentTier}</span>
                              {' · '}
                              <span className="font-mono tabular-nums">
                                {tierInfo.pointsToNext.toLocaleString()}
                              </span>{' '}
                              pts to {tierInfo.nextTier}
                            </>
                          ) : (
                            <span className="text-[var(--text-primary)]">
                              {tierInfo.currentTier} unlocked
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums shrink-0 text-[var(--text-muted)]">
                          {POINTS_PER_DOLLAR} pts / $1
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onPlaceOrder({ subtotal, tax, shipping, total, loyaltyPoints })
                      }
                      className="mt-4 w-full rounded-lg bg-[var(--cta-bg)] py-3 text-sm font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                    >
                      Place Order · {formatMoney(total)}
                    </button>
                  </div>
                )}
              </>
            ) : (
              /* Dedicated Slide-Out Wishlist Panel */
              <div className="flex-1 overflow-y-auto px-6 py-5">
                {wishlistItems.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center py-12">
                    <Heart className="h-10 w-10 text-[var(--text-muted)]" aria-hidden="true" />
                    <h3 className="mt-4 font-display text-lg font-medium text-[var(--text-primary)]">
                      No saved items yet
                    </h3>
                    <p className="mt-1.5 max-w-xs text-sm text-[var(--text-secondary)]">
                      Tap the heart icon on any product card or quick-view modal to save hardware for later.
                    </p>
                    <button
                      type="button"
                      onClick={onClose}
                      className="mt-6 rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                    >
                      Explore Collection
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {wishlistItems.map((item) => (
                      <li key={item.productId} className="flex gap-4 py-4 first:pt-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-20 w-24 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover bg-[var(--surface-card-media)]"
                        />
                        <div className="flex flex-1 flex-col justify-between min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                {item.name}
                              </h3>
                              <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                                {item.swatchHex && (
                                  <span
                                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                                    style={{ backgroundColor: item.swatchHex }}
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="truncate">{item.variant}</span>
                              </div>
                            </div>

                            <span className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                              ${item.price}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onRemoveFromWishlist(item.productId)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveWishlistToCart(item)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Move to Cart</span>
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
