import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Gift,
  RefreshCw,
  Send,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { ReferralRecord } from '../types';
import {
  buildReferralUrl,
  copyTextToClipboard,
  REFERRAL_BONUS_POINTS,
} from '../utils/referral';

interface ReferralCardProps {
  referralCode: string;
  referrals: ReferralRecord[];
  onRegenerateCode: () => void;
  onCopyLink: () => void;
  onSendInvite: (friendEmail: string) => void;
  onCompleteSignup: (referralId: string) => void;
  onQuickSimulateSignup: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ReferralCard({
  referralCode,
  referrals,
  onRegenerateCode,
  onCopyLink,
  onSendInvite,
  onCompleteSignup,
  onQuickSimulateSignup,
}: ReferralCardProps) {
  const [copied, setCopied] = useState(false);
  const [friendEmail, setFriendEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);

  const referralUrl = buildReferralUrl(referralCode);
  const joinedReferrals = referrals.filter((r) => r.status === 'joined');
  const totalBonusEarned = joinedReferrals.reduce(
    (sum, r) => sum + r.bonusPoints,
    0
  );

  const handleCopy = async () => {
    await copyTextToClipboard(referralUrl);
    setCopied(true);
    onCopyLink();
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleInviteSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = friendEmail.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setInviteError('Enter a valid friend email address.');
      return;
    }
    setInviteError(null);
    onSendInvite(trimmed);
    setFriendEmail('');
  };

  return (
    <section
      aria-labelledby="referral-program-heading"
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-600/25 bg-cyan-600/10 text-cyan-700 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-300">
            <Gift className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="referral-program-heading"
              className="font-display text-sm font-semibold text-[var(--text-primary)]"
            >
              Refer &amp; Earn Loyalty Points
            </h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Earn{' '}
              <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                +{REFERRAL_BONUS_POINTS} pts
              </span>{' '}
              for every friend signup via your link.
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
            +{totalBonusEarned.toLocaleString()}
          </span>
          <p className="text-[10px] text-[var(--text-muted)] tabular-nums">
            {joinedReferrals.length}{' '}
            {joinedReferrals.length === 1 ? 'friend' : 'friends'} joined
          </p>
        </div>
      </div>

      {/* Unique Referral Link Field */}
      <div className="mt-3.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="referral-link-input"
            className="text-[11px] font-medium text-[var(--text-secondary)]"
          >
            Your Unique Referral Link
          </label>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            Code: {referralCode}
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-1.5">
          <input
            id="referral-link-input"
            type="text"
            readOnly
            value={referralUrl}
            onClick={(e) => (e.currentTarget as HTMLInputElement).select()}
            aria-label="Your unique referral link"
            className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-2.5 font-mono text-[11px] text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          />

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy unique referral link"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRegenerateCode}
            aria-label="Generate new unique referral code"
            title="Regenerate unique referral link"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Invite a Friend Form */}
      <form
        noValidate
        onSubmit={handleInviteSubmit}
        className="mt-3 flex items-center gap-1.5"
      >
        <label htmlFor="referral-friend-email" className="sr-only">
          Friend email address
        </label>
        <input
          id="referral-friend-email"
          type="email"
          value={friendEmail}
          onChange={(e) => {
            setFriendEmail(e.target.value);
            if (inviteError) setInviteError(null);
          }}
          placeholder="Invite friend by email (e.g. alex@studio.com)"
          className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
        />
        <button
          type="submit"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
        >
          <Send className="h-3 w-3" aria-hidden="true" />
          <span>Invite</span>
        </button>
      </form>

      {inviteError && (
        <p
          role="alert"
          className="mt-2 flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{inviteError}</span>
        </p>
      )}

      {/* Quick Demo Signup Action + Referral Tracker */}
      <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            Referral Activity
          </span>
          <button
            type="button"
            onClick={onQuickSimulateSignup}
            className="inline-flex items-center gap-1 rounded-md border border-cyan-600/25 bg-cyan-600/10 px-2 py-1 text-[10px] font-semibold text-cyan-800 transition-colors hover:bg-cyan-600/20 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200 dark:hover:bg-cyan-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="h-3 w-3" aria-hidden="true" />
            <span>Demo Friend Signup (+{REFERRAL_BONUS_POINTS} pts)</span>
          </button>
        </div>

        {referrals.length === 0 ? (
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            Share your unique link or invite a friend above to start earning +{REFERRAL_BONUS_POINTS} bonus points per signup.
          </p>
        ) : (
          <ul className="mt-2.5 space-y-2">
            {referrals.map((ref) => (
              <li
                key={ref.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-2.5 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {ref.friendLabel}
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {ref.status === 'joined'
                      ? `Signed up · ${ref.createdAt}`
                      : `Invite sent · ${ref.createdAt}`}
                  </p>
                </div>

                {ref.status === 'joined' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    <UserCheck className="h-3 w-3" aria-hidden="true" />
                    +{ref.bonusPoints} pts
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCompleteSignup(ref.id)}
                    className="shrink-0 rounded-md bg-[var(--cta-bg)] px-2 py-1 text-[10px] font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                  >
                    Confirm Signup (+{REFERRAL_BONUS_POINTS})
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
