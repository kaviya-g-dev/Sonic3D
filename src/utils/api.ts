import {
  AuthUser,
  OrderConfirmation,
  OrderStatus,
  Product,
  ProductCategory,
  ProductEdition,
} from '../types';

export interface AdminAuthStatus {
  adminClaimed: boolean;
  envAdminConfigured: boolean;
  ownerEmail: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof payload?.error === 'string'
        ? payload.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return payload as T;
}

export function fetchSessionUser(): Promise<{ user: AuthUser | null }> {
  return apiRequest<{ user: AuthUser | null }>('/api/auth/me');
}

export function fetchAuthStatus(): Promise<AdminAuthStatus> {
  return apiRequest<AdminAuthStatus>('/api/auth/status');
}

export function claimAdminAccount(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/claim-admin', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function signupCustomer(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function loginDemoCustomer(): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/demo-customer', {
    method: 'POST',
  });
}

export function loginWithPassword(input: {
  email: string;
  password: string;
  role: 'customer' | 'admin';
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAccountProfile(
  token: string | null,
  input: { name: string; email: string }
): Promise<{ user: AuthUser }> {
  return apiRequest<{ user: AuthUser }>(
    '/api/auth/profile',
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
    token
  );
}

export function logoutSession(token: string | null): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(
    '/api/auth/logout',
    { method: 'POST' },
    token
  );
}

export function fetchCatalogProducts(): Promise<{ products: Product[] }> {
  return apiRequest<{ products: Product[] }>('/api/products');
}

export function createStoreProduct(
  token: string | null,
  input: {
    name: string;
    category: Exclude<ProductCategory, 'All'>;
    edition: Exclude<ProductEdition, 'All'>;
    tagline: string;
    price: number;
    stock: number;
    availability: 'In Stock' | 'Limited';
    description: string;
    image: string;
  }
): Promise<{ product: Product }> {
  return apiRequest<{ product: Product }>(
    '/api/products',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token
  );
}

export function updateStoreProduct(
  token: string | null,
  productId: string,
  updates: {
    price?: number;
    stock?: number;
    availability?: 'In Stock' | 'Limited';
    name?: string;
    tagline?: string;
  }
): Promise<{ product: Product }> {
  return apiRequest<{ product: Product }>(
    `/api/products/${encodeURIComponent(productId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    },
    token
  );
}

export function fetchMyOrders(token: string | null): Promise<{ orders: OrderConfirmation[] }> {
  return apiRequest<{ orders: OrderConfirmation[] }>('/api/orders', {}, token);
}

export function submitOrder(
  token: string | null,
  input: {
    items: OrderConfirmation['items'];
    subtotal: number;
    tax: number;
    shipping: number;
    total: number;
    loyaltyPoints: number;
    customerName: string;
    customerEmail: string;
  }
): Promise<{ order: OrderConfirmation }> {
  return apiRequest<{ order: OrderConfirmation }>(
    '/api/orders',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token
  );
}

export function fetchAdminOrders(token: string | null): Promise<{ orders: OrderConfirmation[] }> {
  return apiRequest<{ orders: OrderConfirmation[] }>('/api/admin/orders', {}, token);
}

export function updateAdminOrderStatus(
  token: string | null,
  orderId: string,
  status: OrderStatus
): Promise<{ order: OrderConfirmation }> {
  return apiRequest<{ order: OrderConfirmation }>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    token
  );
}
