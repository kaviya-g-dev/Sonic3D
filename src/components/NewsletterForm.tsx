import { FormEvent, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Mail } from 'lucide-react';

interface NewsletterFormProps {
  onSubscribeSuccess?: (email: string) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function NewsletterForm({ onSubscribeSuccess }: NewsletterFormProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setSubscribedEmail(null);
      setError('Please enter your email address.');
      return;
    }

    if (!EMAIL_PATTERN.test(trimmed)) {
      setSubscribedEmail(null);
      setError('Please enter a valid email address (e.g. name@domain.com).');
      return;
    }

    setError(null);
    setSubscribedEmail(trimmed);
    setEmail('');
    onSubscribeSuccess?.(trimmed);
  };

  return (
    <div className="w-full max-w-md">
      <div className="flex items-center gap-2">
        <Mail className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
        <h3 className="font-display text-sm font-semibold tracking-wide text-[var(--text-primary)]">
          Newsletter
        </h3>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
        Receive studio acoustic dispatches, DSP firmware updates, and limited-edition release notices.
      </p>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
            if (subscribedEmail) setSubscribedEmail(null);
          }}
          placeholder="you@studio.com"
          autoComplete="email"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error || subscribedEmail ? 'newsletter-feedback' : undefined
          }
          className={`h-10 w-full flex-1 rounded-lg border bg-[var(--surface-control)] px-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
            error
              ? 'border-rose-500/70 dark:border-rose-400/70'
              : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus-visible:border-cyan-500/60'
          }`}
        />
        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] transition-colors duration-150 hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Subscribe</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>

      {error && (
        <p
          id="newsletter-feedback"
          role="alert"
          className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {subscribedEmail && !error && (
        <div
          id="newsletter-feedback"
          role="status"
          aria-live="polite"
          className="mt-2.5 flex items-center gap-2 rounded-lg border border-cyan-600/25 dark:border-cyan-400/30 bg-cyan-600/10 dark:bg-cyan-400/10 px-3 py-2 text-xs text-cyan-800 dark:text-cyan-200"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
          <span>
            You&apos;re subscribed with{' '}
            <span className="font-mono text-[var(--text-primary)]">{subscribedEmail}</span>.
          </span>
        </div>
      )}
    </div>
  );
}
