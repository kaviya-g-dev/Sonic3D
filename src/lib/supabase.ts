import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  CartItem,
  FinishId,
  OrderConfirmation,
  OrderStatus,
  Product,
  ProductCategory,
  ProductEdition,
  ProductReview,
} from '../types';

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function isValidSupabaseUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('MY_')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidAnonKey(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return Boolean(trimmed) && !trimmed.startsWith('MY_');
}

export const isSupabaseConfigured =
  isValidSupabaseUrl(rawUrl) && isValidAnonKey(rawAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl.trim(), rawAnonKey.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface SupabaseProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: 'customer' | 'admin';
}

export interface SupabaseProductRow {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'All'>;
  edition: Exclude<ProductEdition, 'All'>;
  availability: 'In Stock' | 'Limited';
  stock: number;
  tags: string[];
  tagline: string;
  price: number;
  image: string;
  badge: string | null;
  description: string;
  default_finish: string | null;
  finishes: string[] | null;
  linked_3d_finish_id: FinishId | null;
  rating: number;
  review_count: number;
  review_summary: string;
  specs: { label: string; value: string }[] | null;
  reviews: ProductReview[] | null;
  created_at?: string;
}

export interface SupabaseOrderRow {
  id: string;
  order_code: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  selected_finish: string | null;
  items: CartItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  loyalty_points: number;
  status: OrderStatus;
  created_at: string;
}

export function sanitizeImageUrl(raw: unknown): string {
  const fallback = '/src/assets/images/product_valence_one_1795964345714.jpg';
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // Fallback below
  }
  return fallback;
}

export function mapProductRow(row: SupabaseProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    edition: row.edition,
    availability: row.availability === 'Limited' ? 'Limited' : 'In Stock',
    stock: Number.isFinite(Number(row.stock)) ? Number(row.stock) : 20,
    tags: Array.isArray(row.tags) ? row.tags : [],
    tagline: row.tagline || '',
    price: Number(row.price),
    image: sanitizeImageUrl(row.image),
    badge: row.badge || row.edition,
    description: row.description || '',
    defaultFinish: row.default_finish || 'Matte Black',
    finishes:
      Array.isArray(row.finishes) && row.finishes.length > 0
        ? row.finishes
        : ['Matte Black', 'Titanium Silver'],
    linked3DFinishId: row.linked_3d_finish_id || undefined,
    rating: Number(row.rating) || 4.9,
    reviewCount: Number(row.review_count) || 0,
    reviewSummary: row.review_summary || '',
    specs: Array.isArray(row.specs) ? row.specs : [],
    reviews: Array.isArray(row.reviews) ? row.reviews : [],
  };
}

export function mapOrderRow(row: SupabaseOrderRow): OrderConfirmation {
  const dateObj = new Date(row.created_at);
  const placedAt = Number.isNaN(dateObj.getTime())
    ? 'Just now'
    : dateObj.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  return {
    orderId: row.order_code,
    userId: row.user_id ?? undefined,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    selectedFinish: row.selected_finish ?? undefined,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal),
    tax: Number(row.tax),
    shipping: Number(row.shipping),
    total: Number(row.total),
    loyaltyPoints: Number(row.loyalty_points),
    placedAt,
    status: row.status,
  };
}
