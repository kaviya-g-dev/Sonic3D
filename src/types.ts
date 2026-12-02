export type FinishId =
  | 'matte-black'
  | 'neon-cyan'
  | 'crimson-red'
  | 'titanium-silver';

export type LightingMood = 'studio-light' | 'neon-night';

export type ThemeMode = 'dark' | 'light';

export type AudioEnvironmentMode =
  | 'studio-silence'
  | 'coffee-shop'
  | 'rainy-day';

export type UserRole = 'customer' | 'admin';

export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface HeadphoneFinish {
  id: FinishId;
  name: string;
  swatchHex: string;
  shellColor: string;
  yokeColor: string;
  cushionColor: string;
  accentColor: string;
  rimLightColor: string;
  rimIntensity: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  anisotropy: number;
  price: number;
  sku: string;
  finishNote: string;
}

export interface HotspotSpec {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  metric: string;
  description: string;
  assembledPos: [number, number, number];
  explodedPos: [number, number, number];
}

export type ProductCategory =
  | 'All'
  | 'Headphones'
  | 'Earbuds'
  | 'Amplification'
  | 'Accessories';

export type ProductEdition = 'All' | 'Pro Series' | 'Sport Edition' | 'Limited';

export type SortOption = 'featured' | 'price-asc' | 'price-desc';

export interface ProductReview {
  id: string;
  author: string;
  role: string;
  rating: number;
  date: string;
  verifiedVariant: string;
  comment: string;
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'All'>;
  edition: Exclude<ProductEdition, 'All'>;
  tagline: string;
  price: number;
  image: string;
  badge?: string;
  description: string;
  specs: { label: string; value: string }[];
  defaultFinish?: string;
  finishes?: string[];
  linked3DFinishId?: FinishId;
  availability: 'In Stock' | 'Limited';
  stock?: number;
  tags: string[];
  rating: number;
  reviewCount: number;
  reviewSummary: string;
  reviews: ProductReview[];
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  variant: string;
  swatchHex?: string;
  price: number;
  image: string;
  quantity: number;
}

export interface WishlistItem {
  productId: string;
  name: string;
  variant: string;
  swatchHex?: string;
  price: number;
  image: string;
  edition: Exclude<ProductEdition, 'All'>;
}

export interface OrderConfirmation {
  orderId: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  loyaltyPoints: number;
  placedAt: string;
  status: OrderStatus | string;
  selectedFinish?: string;
  customerName?: string;
  customerEmail?: string;
  userId?: string;
}

export interface UserProfile {
  name: string;
  email: string;
}

export interface BatteryEstimate {
  status: 'battery' | 'wired' | 'bus-powered' | 'passive';
  hours: number | null;
  maxHours: number;
  ancOffHours?: number;
  fastCharge: string;
  summary: string;
}

export interface ReferralRecord {
  id: string;
  friendLabel: string;
  status: 'joined' | 'pending';
  bonusPoints: number;
  createdAt: string;
}
