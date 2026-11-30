import { Product } from '../types';

export function buildProductShareUrl(productId: string, variant?: string): string {
  const base =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://valence.audio';

  const params = new URLSearchParams();
  params.set('product', productId);
  if (variant) {
    params.set('variant', variant);
  }
  return `${base}/?${params.toString()}`;
}

export function buildProductShareData(product: Product, variant?: string) {
  const resolvedVariant = variant || product.defaultFinish;
  const url = buildProductShareUrl(product.id, resolvedVariant);
  const title = `${product.name}${resolvedVariant ? ` (${resolvedVariant})` : ''} — Valence Audio`;
  const text = `${product.name}${resolvedVariant ? ` · ${resolvedVariant}` : ''} ($${product.price}) — ${product.tagline}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;

  return {
    url,
    title,
    text,
    whatsappHref,
    xHref,
  };
}

export function supportsNativeWebShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}
