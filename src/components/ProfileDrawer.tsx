import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  Check,
  Heart,
  LogIn,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { AuthUser, OrderConfirmation, ReferralRecord, UserProfile } from '../types';
import { formatMoney } from '../utils/pricing';
import AccountActivityTab from './AccountActivityTab';
import ReferralCard from './ReferralCard';

interface ProfileDrawerProps {
  isOpen: boolean;
  authUser: AuthUser | null;
  profile: UserProfile;
  wishlistCount: number;
  cartCount: number;
  orders: OrderConfirmation[];
  referralCode: string;
  referrals: ReferralRecord[];
  onClose: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenAdmin: () => void;
  onUpdateProfile: (next: UserProfile) => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onRegenerateReferralCode: () => void;
  onCopyReferralLink: () => void;
  onSendReferralInvite: (email: string) => void;
  onCompleteReferralSignup: (referralId: string) => void;
  onSimulateReferralSignup: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ProfileDrawer({
  isOpen,
  authUser,
  profile,
  wishlistCount,
  cartCount,
  orders,
  referralCode,
  referrals,
  onClose,
  onOpenAuth,
  onLogout,
  onOpenAdmin,
  onUpdateProfile,
  onOpenWishlist,
  onOpenCart,
  onRegenerateReferralCode,
  onCopyReferralLink,
  onSendReferralInvite,
  onCompleteReferralSignup,
  onSimulateReferralSignup,
}: ProfileDrawerProps) {
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<'overview' | 'activity'>('overview');
  const [nameInput, setNameInput] = useState(profile.name);
  const [emailInput, setEmailInput] = useState(profile.email);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNameInput(profile.name);
      setEmailInput(profile.email);
      setFormError(null);
      setSavedBanner(false);
    }
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    const trimmedEmail = emailInput.trim();

    if (!trimmedName) {
      setFormError('Please enter a display name.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setFormError(null);
    onUpdateProfile({ name: trimmedName, email: trimmedEmail });
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2400);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="User Profile and Session Orders"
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
            {/* Header & Profile Tab Switcher */}
            <div className="border-b border-[var(--border-subtle)] px-6 pt-5 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] text-cyan-600 dark:text-cyan-400">
                    <User className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-semibold text-[var(--text-primary)]">
                      {profile.name}
                    </h2>
                    <p className="truncate text-xs text-[var(--text-secondary)]">
                      {profile.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close profile drawer"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                role="tablist"
                aria-label="Profile views"
                className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] p-1"
              >
                <button
                  id="profile-tab-overview"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'overview'}
                  aria-controls="profile-tabpanel"
                  onClick={() => setActiveTab('overview')}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer ${
                    activeTab === 'overview'
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Overview</span>
                </button>

                <button
                  id="profile-tab-activity"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'activity'}
                  aria-controls="profile-tabpanel"
                  onClick={() => setActiveTab('activity')}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer ${
                    activeTab === 'activity'
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Account Activity</span>
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div
              id="profile-tabpanel"
              role="tabpanel"
              aria-labelledby={
                activeTab === 'overview' ? 'profile-tab-overview' : 'profile-tab-activity'
              }
              className="flex-1 overflow-y-auto px-6 py-5 space-y-6"
            >
              {activeTab === 'activity' ? (
                <AccountActivityTab orders={orders} referrals={referrals} />
              ) : (
                <>
              {/* Account Session Banner */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5">
                {authUser ? (
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {authUser.role === 'admin' ? 'Store Owner · Admin' : 'Verified Customer'}
                        </span>
                      </span>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                        Orders &amp; profile synced persistently
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {authUser.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAdmin();
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] cursor-pointer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Dashboard</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onLogout}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Guest Session
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        Sign in or create an account to persist orders or access Admin
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth();
                      }}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] cursor-pointer"
                    >
                      <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign In</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Activity Counts */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWishlist();
                  }}
                  className="flex flex-col items-start rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <Heart
                      className="h-3 w-3 text-rose-500 dark:text-rose-400"
                      aria-hidden="true"
                    />
                    Wishlist
                  </span>
                  <span className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                    {wishlistCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCart();
                  }}
                  className="flex flex-col items-start rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <ShoppingBag
                      className="h-3 w-3 text-cyan-600 dark:text-cyan-400"
                      aria-hidden="true"
                    />
                    Cart
                  </span>
                  <span className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                    {cartCount}
                  </span>
                </button>

                <div className="flex flex-col items-start rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
                  <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <Package
                      className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    Orders
                  </span>
                  <span className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                    {orders.length}
                  </span>
                </div>
              </div>

              {/* Referral Link & Bonus Loyalty Points System */}
              <ReferralCard
                referralCode={referralCode}
                referrals={referrals}
                onRegenerateCode={onRegenerateReferralCode}
                onCopyLink={onCopyReferralLink}
                onSendInvite={onSendReferralInvite}
                onCompleteSignup={onCompleteReferralSignup}
                onQuickSimulateSignup={onSimulateReferralSignup}
              />

              {/* Editable Demo / Guest Profile Details */}
              <section
                aria-labelledby="profile-details-heading"
                className="border-t border-[var(--border-subtle)] pt-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3
                    id="profile-details-heading"
                    className="font-display text-sm font-semibold text-[var(--text-primary)]"
                  >
                    {authUser ? 'Account Profile' : 'Guest Profile'}
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {authUser ? 'Saved to Account' : 'Demo Session'}
                  </span>
                </div>

                <form noValidate onSubmit={handleSave} className="mt-3.5 space-y-3">
                  <div>
                    <label
                      htmlFor="profile-name-input"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Display Name
                    </label>
                    <input
                      id="profile-name-input"
                      type="text"
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="Your name"
                      className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-email-input"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Email Address
                    </label>
                    <input
                      id="profile-email-input"
                      type="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="you@studio.com"
                      className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    />
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{formError}</span>
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-1">
                    {savedBanner ? (
                      <span
                        role="status"
                        className="inline-flex items-center gap-1.5 text-xs text-cyan-700 dark:text-cyan-300"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Profile saved</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {authUser ? 'Synced to your Valence account' : 'Stored locally for this browser'}
                      </span>
                    )}
                    <button
                      type="submit"
                      className="rounded-lg bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Save Profile
                    </button>
                  </div>
                </form>
              </section>

              {/* My Orders List (Current Session) */}
              <section
                aria-labelledby="my-orders-heading"
                className="border-t border-[var(--border-subtle)] pt-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3
                    id="my-orders-heading"
                    className="font-display text-sm font-semibold text-[var(--text-primary)]"
                  >
                    My Orders
                  </h3>
                  <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                  </span>
                </div>

                {orders.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 text-center">
                    <Package className="mx-auto h-7 w-7 text-[var(--text-muted)]" aria-hidden="true" />
                    <p className="mt-2.5 text-xs font-medium text-[var(--text-primary)]">
                      No orders placed in this session yet
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      Orders completed from the shopping bag will appear here immediately.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-3.5 space-y-3">
                    {orders.map((order) => {
                      const statusColor =
                        order.status === 'Delivered'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : order.status === 'Shipped'
                            ? 'text-indigo-700 dark:text-indigo-300'
                            : order.status === 'Processing'
                              ? 'text-cyan-700 dark:text-cyan-300'
                              : 'text-amber-700 dark:text-amber-300';

                      return (
                        <li
                          key={order.orderId}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                              {order.orderId}
                            </span>
                            <span className={`text-[11px] font-semibold ${statusColor}`}>
                              {order.status}
                            </span>
                          </div>

                          <ul className="mt-2.5 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] py-1">
                            {order.items.map((item) => (
                              <li
                                key={item.key}
                                className="flex items-center justify-between gap-3 py-1.5 text-xs"
                              >
                                <div className="min-w-0 truncate text-zinc-700 dark:text-zinc-300">
                                  {item.name}{' '}
                                  <span className="text-[var(--text-muted)]">({item.variant})</span>{' '}
                                  <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                                    ×{item.quantity}
                                  </span>
                                </div>
                                <span className="font-mono text-[var(--text-primary)] tabular-nums shrink-0">
                                  {formatMoney(item.price * item.quantity)}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                            <span className="truncate text-[var(--text-muted)]">
                              Placed at {order.placedAt}
                              {order.selectedFinish ? ` · ${order.selectedFinish}` : ''} · +{order.loyaltyPoints.toLocaleString()} pts
                            </span>
                            <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                              {formatMoney(order.total)}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
                </>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
