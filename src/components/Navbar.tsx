import {
  Award,
  Heart,
  LogIn,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
} from 'lucide-react';
import { AuthUser, ThemeMode } from '../types';

interface NavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  authUser: AuthUser | null;
  cartCount: number;
  wishlistCount: number;
  loyaltyPoints: number;
  orderCount: number;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenProfile: () => void;
}

export default function Navbar({
  theme,
  onToggleTheme,
  authUser,
  cartCount,
  wishlistCount,
  loyaltyPoints,
  orderCount,
  onOpenAuth,
  onOpenAdmin,
  onOpenCart,
  onOpenWishlist,
  onOpenProfile,
}: NavbarProps) {
  const isDark = theme === 'dark';

  return (
    <header className="fixed top-0 inset-x-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-nav)] glass-panel-blur transition-colors duration-200">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 sm:gap-8 px-4 sm:px-6 py-3.5 lg:px-10">
        {/* Zone 1: Single-element wordmark */}
        <a
          href="#showcase"
          className="font-display text-base sm:text-lg font-bold tracking-[0.2em] text-[var(--text-primary)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-sm"
        >
          VALENCE
        </a>

        {/* Zone 2: Clean text navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
        >
          <a
            href="#showcase"
            className="hover:text-[var(--text-primary)] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--border-strong)]"
          >
            Showcase
          </a>
          <a
            href="#engineering"
            className="hover:text-[var(--text-primary)] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--border-strong)]"
          >
            Engineering
          </a>
          <a
            href="#collection"
            className="hover:text-[var(--text-primary)] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--border-strong)]"
          >
            Collection
          </a>
          <a
            href="#compare"
            className="hover:text-[var(--text-primary)] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--border-strong)]"
          >
            Compare
          </a>
        </nav>

        {/* Zone 3: Theme Toggle, Loyalty Points Readout, Auth/Admin, Profile, Wishlist & Cart */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Estimated loyalty points from current cart: ${loyaltyPoints.toLocaleString()} points. Open cart`}
            title="Estimated loyalty points for current cart"
            className="hidden xl:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Award
              className={`h-3.5 w-3.5 ${
                loyaltyPoints > 0
                  ? 'text-cyan-600 dark:text-cyan-400'
                  : 'text-zinc-400 dark:text-zinc-500'
              }`}
              aria-hidden="true"
            />
            <span className="font-mono tabular-nums text-[var(--text-primary)]">
              {loyaltyPoints > 0 ? `+${loyaltyPoints.toLocaleString()}` : '0'}
            </span>
            <span className="text-[var(--text-secondary)]">pts</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={!isDark}
            aria-label={isDark ? 'Switch to Studio White light theme' : 'Switch to Dark Studio theme'}
            title={isDark ? 'Switch to Studio White theme' : 'Switch to Dark theme'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-2 sm:px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span className="hidden lg:inline">Studio White</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
                <span className="hidden lg:inline">Dark Mode</span>
              </>
            )}
          </button>

          {!authUser && (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label="Sign in or create account"
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-600/30 bg-cyan-600/10 px-2.5 sm:px-3 py-2 text-xs font-medium text-cyan-800 transition-colors duration-150 hover:bg-cyan-600/20 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200 dark:hover:bg-cyan-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}

          {authUser?.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label="Open owner admin dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-600/35 bg-cyan-600/15 px-2.5 sm:px-3 py-2 text-xs font-semibold text-cyan-900 transition-colors duration-150 hover:bg-cyan-600/25 dark:border-cyan-400/40 dark:bg-cyan-400/15 dark:text-cyan-200 dark:hover:bg-cyan-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={`Open user profile and orders, ${orderCount} orders`}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-2.5 sm:px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            <span className="hidden sm:inline">
              {authUser ? authUser.name.split(' ')[0] : 'Profile'}
            </span>
            {orderCount > 0 && (
              <span className="font-mono tabular-nums text-cyan-700 dark:text-cyan-300">
                ({orderCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenWishlist}
            aria-label={`Open saved wishlist, ${wishlistCount} items`}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-3 sm:px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                wishlistCount > 0
                  ? 'fill-rose-500 text-rose-500 dark:fill-rose-400 dark:text-rose-400'
                  : 'text-[var(--text-secondary)]'
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Wishlist</span>
            <span className="font-mono tabular-nums text-[var(--text-secondary)]">
              ({wishlistCount})
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart, ${cartCount} items`}
            className="inline-flex items-center gap-2.5 rounded-lg bg-[var(--cta-bg)] px-3.5 sm:px-4 py-2 text-xs font-semibold text-[var(--cta-text)] transition-colors duration-150 hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cart</span>
            <span className="font-mono tabular-nums text-[var(--cta-muted-text)]">
              ({cartCount})
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
