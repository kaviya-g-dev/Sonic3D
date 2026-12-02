import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AuthUser } from '../types';
import {
  AdminAuthStatus,
  claimAdminAccount,
  fetchAuthStatus,
  loginDemoCustomer,
  loginWithPassword,
  signupCustomer,
} from '../utils/api';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const reducedMotion = !!useReducedMotion();
  const [roleTab, setRoleTab] = useState<'customer' | 'admin'>('customer');
  const [customerMode, setCustomerMode] = useState<'login' | 'signup'>('login');
  const [adminMode, setAdminMode] = useState<'login' | 'signup'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [adminStatus, setAdminStatus] = useState<AdminAuthStatus>({
    supabaseEnabled: false,
    adminClaimed: false,
    envAdminConfigured: false,
    ownerEmail: 'owner@valence.audio',
  });
  const [adminName, setAdminName] = useState('Store Owner');
  const [adminEmail, setAdminEmail] = useState('owner@valence.audio');
  const [adminPassword, setAdminPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setInfoNotice(null);
    setPassword('');
    setAdminPassword('');
    void fetchAuthStatus()
      .then((status) => {
        setAdminStatus(status);
        setAdminEmail(status.ownerEmail || 'owner@valence.audio');
      })
      .catch(() => {
        // Keep defaults if offline
      });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleCustomerSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);
    setLoading(true);
    try {
      const res =
        customerMode === 'signup'
          ? await signupCustomer({ name, email, password })
          : await loginWithPassword({ email, password, role: 'customer' });
      if (res.requiresEmailConfirmation) {
        setInfoNotice(
          `Account created for ${res.user.email}. Check your inbox to confirm your email, then sign in.`
        );
        setCustomerMode('login');
        return;
      }
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoCustomer = async () => {
    setError(null);
    setInfoNotice(null);
    setLoading(true);
    try {
      const res = await loginDemoCustomer();
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in demo customer.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);
    setLoading(true);
    try {
      if (adminStatus.supabaseEnabled && adminMode === 'signup') {
        const res = await signupCustomer({
          name: adminName || 'Store Owner',
          email: adminEmail,
          password: adminPassword,
        });
        setInfoNotice(
          `Account created for ${res.user.email}. To grant Store Owner access, run "update public.profiles set role = 'admin' where email = '${res.user.email}';" in Supabase SQL Editor, then sign in.`
        );
        setAdminMode('login');
        return;
      }

      const needsClaim =
        !adminStatus.supabaseEnabled &&
        !adminStatus.adminClaimed &&
        !adminStatus.envAdminConfigured;
      const res = needsClaim
        ? await claimAdminAccount({
            name: adminName,
            email: adminEmail,
            password: adminPassword,
          })
        : await loginWithPassword({
            email: adminEmail,
            password: adminPassword,
            role: 'admin',
          });
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Owner authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const needsOwnerClaim =
    !adminStatus.supabaseEnabled &&
    !adminStatus.adminClaimed &&
    !adminStatus.envAdminConfigured;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl glass-panel glass-panel-blur p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="auth-modal-title"
                  className="font-display text-lg font-semibold text-[var(--text-primary)]"
                >
                  Valence Account Access
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Sync persistent orders or manage the storefront as owner
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign-in dialog"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Role Switcher: Customer vs Owner / Admin */}
            <div
              role="tablist"
              aria-label="Account type"
              className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={roleTab === 'customer'}
                onClick={() => {
                  setRoleTab('customer');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                  roleTab === 'customer'
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Customer</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={roleTab === 'admin'}
                onClick={() => {
                  setRoleTab('admin');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                  roleTab === 'admin'
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Owner / Admin</span>
              </button>
            </div>

            {roleTab === 'customer' ? (
              <div className="mt-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode('login');
                        setError(null);
                      }}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        customerMode === 'login'
                          ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode('signup');
                        setError(null);
                      }}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        customerMode === 'signup'
                          ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  {!adminStatus.supabaseEnabled && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleDemoCustomer}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-600/25 bg-cyan-600/10 px-3 py-1.5 text-xs font-medium text-cyan-800 transition-colors hover:bg-cyan-600/20 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200 dark:hover:bg-cyan-400/20 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Demo Customer</span>
                    </button>
                  )}
                </div>

                <form noValidate onSubmit={handleCustomerSubmit} className="mt-4 space-y-3">
                  {customerMode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-cust-name"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Full Name
                      </label>
                      <input
                        id="auth-cust-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Marcus Halvorsen"
                        required
                        className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-cust-email"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Email Address
                    </label>
                    <input
                      id="auth-cust-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@studio.com"
                      required
                      className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-cust-password"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Password
                    </label>
                    <input
                      id="auth-cust-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      required
                      className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    />
                  </div>

                  {infoNotice && (
                    <p
                      role="status"
                      className="flex items-start gap-1.5 rounded-lg border border-emerald-600/25 bg-emerald-600/10 p-2.5 text-xs text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{infoNotice}</span>
                    </p>
                  )}

                  {error && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{error}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer disabled:opacity-50"
                  >
                    {customerMode === 'signup' ? (
                      <>
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{loading ? 'Creating Account...' : 'Create Customer Account'}</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{loading ? 'Signing In...' : 'Sign In as Customer'}</span>
                      </>
                    )}
                  </button>
                </form>

                {!adminStatus.supabaseEnabled && (
                  <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                    Testing tip: Click <span className="font-medium text-[var(--text-primary)]">Demo Customer</span> above to sign in as{' '}
                    <span className="font-mono">customer@valence.audio</span> with an existing persistent order.
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-5">
                {adminStatus.supabaseEnabled && (
                  <div className="mb-3 inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAdminMode('login');
                        setError(null);
                      }}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        adminMode === 'login'
                          ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Owner Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminMode('signup');
                        setError(null);
                      }}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        adminMode === 'signup'
                          ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Register Owner
                    </button>
                  </div>
                )}

                <div className="rounded-xl border border-cyan-600/25 bg-cyan-600/10 p-3 text-xs text-cyan-900 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200">
                  {adminStatus.supabaseEnabled ? (
                    adminMode === 'signup' ? (
                      <p>
                        <span className="font-semibold">Owner Registration:</span> Create your account in Supabase Auth, then set{' '}
                        <span className="font-mono">role = &apos;admin&apos;</span> in your <span className="font-mono">profiles</span> table.
                      </p>
                    ) : (
                      <p>
                        <span className="font-semibold">Store Owner Access:</span> Sign in with an account whose role is set to{' '}
                        <span className="font-mono">admin</span> in your <span className="font-mono">profiles</span> table.
                      </p>
                    )
                  ) : needsOwnerClaim ? (
                    <p>
                      <span className="font-semibold">First-Run Owner Setup:</span> Choose an admin password below to claim the Store Owner account and unlock the Admin Dashboard.
                    </p>
                  ) : (
                    <p>
                      <span className="font-semibold">Store Owner Access:</span> Sign in with your claimed owner email ({adminStatus.ownerEmail}) and password.
                    </p>
                  )}
                </div>

                <form noValidate onSubmit={handleAdminSubmit} className="mt-4 space-y-3">
                  {(needsOwnerClaim || (adminStatus.supabaseEnabled && adminMode === 'signup')) && (
                    <div>
                      <label
                        htmlFor="auth-admin-name"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Owner Display Name
                      </label>
                      <input
                        id="auth-admin-name"
                        type="text"
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        required
                        className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-admin-email"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Owner Email
                    </label>
                    <input
                      id="auth-admin-email"
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      required
                      className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-admin-password"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {needsOwnerClaim ? 'Set Owner Password' : 'Owner Password'}
                    </label>
                    <input
                      id="auth-admin-password"
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      required
                      className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    />
                  </div>

                  {infoNotice && (
                    <p
                      role="status"
                      className="flex items-start gap-1.5 rounded-lg border border-emerald-600/25 bg-emerald-600/10 p-2.5 text-xs text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{infoNotice}</span>
                    </p>
                  )}

                  {error && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{error}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer disabled:opacity-50"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {loading
                        ? 'Verifying...'
                        : adminStatus.supabaseEnabled && adminMode === 'signup'
                          ? 'Create Owner Account'
                          : needsOwnerClaim
                            ? 'Claim Owner Account & Enter Dashboard'
                            : 'Sign In as Store Owner'}
                    </span>
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
