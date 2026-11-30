export const REFERRAL_BONUS_POINTS = 250;

export function generateReferralCode(seedName: string, salt?: number): string {
  const cleaned = seedName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 5) || 'AUDIO';

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let hash = 5381;
  const source = `${seedName}-${salt ?? 'valence'}`;
  for (let i = 0; i < source.length; i++) {
    hash = (hash * 33) ^ source.charCodeAt(i);
  }

  let suffix = '';
  let val = Math.abs(hash);
  for (let i = 0; i < 4; i++) {
    suffix += chars[val % chars.length];
    val = Math.floor(val / chars.length) + i * 7 + 13;
  }

  return `VAL-${cleaned}-${suffix}`;
}

export function buildReferralUrl(code: string): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/?ref=${encodeURIComponent(code)}`;
  }
  return `https://valence.audio/?ref=${encodeURIComponent(code)}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for iframe permission restrictions
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}
