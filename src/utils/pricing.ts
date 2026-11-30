import { CartItem } from '../types';

export const FREE_SHIPPING_THRESHOLD = 300;
export const TAX_RATE = 0.08;
export const SHIPPING_FEE = 18;
export const POINTS_PER_DOLLAR = 10;
export const MAX_REWARD_MILESTONE = 10000;

export interface CartTotals {
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  totalCount: number;
  qualifiesFreeShipping: boolean;
  loyaltyPoints: number;
}

export interface LoyaltyTierInfo {
  currentTier: string;
  nextTier: string | null;
  nextThreshold: number;
  pointsToNext: number;
  overallProgressPercent: number;
}

export const LOYALTY_TIERS = [
  { name: 'Acoustic Club', min: 0 },
  { name: 'Priority Calibration', min: 2500 },
  { name: 'Studio Collector', min: 5000 },
  { name: 'Reference Member', min: 10000 },
] as const;

export function calculateCartTotals(items: CartItem[]): CartTotals {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const qualifiesFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0;
  const shipping = qualifiesFreeShipping ? 0 : SHIPPING_FEE;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  const total = Math.round((subtotal + tax + shipping) * 100) / 100;
  const loyaltyPoints = total > 0 ? Math.round(total * POINTS_PER_DOLLAR) : 0;

  return {
    subtotal,
    shipping,
    tax,
    total,
    totalCount,
    qualifiesFreeShipping,
    loyaltyPoints,
  };
}

export function getLoyaltyTierInfo(points: number): LoyaltyTierInfo {
  let currentIndex = 0;
  for (let i = 0; i < LOYALTY_TIERS.length; i++) {
    if (points >= LOYALTY_TIERS[i].min) {
      currentIndex = i;
    }
  }

  const currentTier = LOYALTY_TIERS[currentIndex];
  const nextTier = LOYALTY_TIERS[currentIndex + 1] ?? null;
  const overallProgressPercent = Math.min(
    100,
    Math.max(0, (points / MAX_REWARD_MILESTONE) * 100)
  );

  if (!nextTier) {
    return {
      currentTier: currentTier.name,
      nextTier: null,
      nextThreshold: currentTier.min,
      pointsToNext: 0,
      overallProgressPercent: 100,
    };
  }

  return {
    currentTier: currentTier.name,
    nextTier: nextTier.name,
    nextThreshold: nextTier.min,
    pointsToNext: Math.max(0, nextTier.min - points),
    overallProgressPercent,
  };
}

export function formatMoney(value: number): string {
  return Number.isInteger(value) ? `$${value}` : `$${value.toFixed(2)}`;
}
