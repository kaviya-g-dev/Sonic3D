import { PRODUCTS } from '../data/catalog';
import {
  isSupabaseConfigured,
  mapOrderRow,
  mapProductRow,
  sanitizeImageUrl,
  supabase,
  SupabaseOrderRow,
  SupabaseProductRow,
  SupabaseProfileRow,
} from '../lib/supabase';
import {
  AuthUser,
  OrderConfirmation,
  OrderStatus,
  Product,
  ProductCategory,
  ProductEdition,
} from '../types';

export interface AdminAuthStatus {
  supabaseEnabled: boolean;
  adminClaimed: boolean;
  envAdminConfigured: boolean;
  ownerEmail: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
  requiresEmailConfirmation?: boolean;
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

async function resolveSupabaseAuthUser(
  userId: string,
  fallbackEmail: string,
  fallbackName?: string
): Promise<AuthUser> {
  if (!supabase) {
    throw new Error('Supabase client is not initialized.');
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (profile) {
    const row = profile as SupabaseProfileRow;
    return {
      id: row.id,
      name: row.full_name || fallbackName || 'Valence Listener',
      email: row.email || fallbackEmail,
      role: row.role === 'admin' ? 'admin' : 'customer',
    };
  }

  // Ensure a profile row exists if the user signed up before the trigger ran
  const safeName = (fallbackName || fallbackEmail.split('@')[0] || 'Listener').slice(0, 80);
  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        email: fallbackEmail.toLowerCase(),
        full_name: safeName,
        role: 'customer',
      },
      { onConflict: 'id' }
    )
    .select('id, email, full_name, role')
    .single();

  if (insertError) {
    return {
      id: userId,
      name: safeName,
      email: fallbackEmail,
      role: 'customer',
    };
  }

  const insertedRow = inserted as SupabaseProfileRow;
  return {
    id: insertedRow.id,
    name: insertedRow.full_name || safeName,
    email: insertedRow.email || fallbackEmail,
    role: insertedRow.role === 'admin' ? 'admin' : 'customer',
  };
}

export async function fetchSessionUser(): Promise<{ user: AuthUser | null }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      return { user: null };
    }
    const sbUser = data.session.user;
    const metaName =
      typeof sbUser.user_metadata?.full_name === 'string'
        ? sbUser.user_metadata.full_name
        : undefined;
    const resolved = await resolveSupabaseAuthUser(
      sbUser.id,
      sbUser.email || 'listener@valence.audio',
      metaName
    );
    return { user: resolved };
  }

  return apiRequest<{ user: AuthUser | null }>('/api/auth/me');
}

export function subscribeToAuthChanges(
  onAuthChange: (user: AuthUser | null) => void
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!session?.user) {
      onAuthChange(null);
      return;
    }
    const metaName =
      typeof session.user.user_metadata?.full_name === 'string'
        ? session.user.user_metadata.full_name
        : undefined;
    void resolveSupabaseAuthUser(
      session.user.id,
      session.user.email || 'listener@valence.audio',
      metaName
    )
      .then((user) => onAuthChange(user))
      .catch(() => {});
  });

  return () => {
    subscription.unsubscribe();
  };
}

export async function fetchAuthStatus(): Promise<AdminAuthStatus> {
  if (isSupabaseConfigured) {
    return {
      supabaseEnabled: true,
      adminClaimed: true,
      envAdminConfigured: false,
      ownerEmail: 'owner@valence.audio',
    };
  }

  const res = await apiRequest<Omit<AdminAuthStatus, 'supabaseEnabled'>>(
    '/api/auth/status'
  );
  return {
    ...res,
    supabaseEnabled: false,
  };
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

export async function signupCustomer(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  if (isSupabaseConfigured && supabase) {
    const trimmedName = input.name.trim();
    const trimmedEmail = input.email.trim().toLowerCase();
    if (!trimmedName) throw new Error('Please enter your full name.');
    if (!trimmedEmail) throw new Error('Please enter a valid email address.');
    if (input.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password: input.password,
      options: {
        data: { full_name: trimmedName },
      },
    });

    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Unable to create Supabase user account.');

    if (!data.session) {
      return {
        token: '',
        requiresEmailConfirmation: true,
        user: {
          id: data.user.id,
          name: trimmedName,
          email: trimmedEmail,
          role: 'customer',
        },
      };
    }

    const authUser = await resolveSupabaseAuthUser(
      data.user.id,
      trimmedEmail,
      trimmedName
    );
    return {
      token: data.session.access_token,
      user: authUser,
    };
  }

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

export async function loginWithPassword(input: {
  email: string;
  password: string;
  role: 'customer' | 'admin';
}): Promise<AuthResponse> {
  if (isSupabaseConfigured && supabase) {
    const trimmedEmail = input.email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password: input.password,
    });

    if (error) throw new Error(error.message);
    if (!data.user || !data.session) {
      throw new Error('Sign-in failed. Please verify your credentials.');
    }

    const metaName =
      typeof data.user.user_metadata?.full_name === 'string'
        ? data.user.user_metadata.full_name
        : undefined;
    const authUser = await resolveSupabaseAuthUser(
      data.user.id,
      data.user.email || trimmedEmail,
      metaName
    );

    if (input.role === 'admin' && authUser.role !== 'admin') {
      await supabase.auth.signOut();
      throw new Error(
        'This account has customer access. Promote its role to admin in your Supabase profiles table to enter the Owner Dashboard.'
      );
    }

    return {
      token: data.session.access_token,
      user: authUser,
    };
  }

  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateAccountProfile(
  token: string | null,
  input: { name: string; email: string }
): Promise<{ user: AuthUser }> {
  if (isSupabaseConfigured && supabase) {
    const {
      data: { user },
      error: sessionErr,
    } = await supabase.auth.getUser();
    if (sessionErr || !user) {
      throw new Error('Please sign in to update your profile.');
    }

    const cleanName = input.name.trim().slice(0, 80);
    const cleanEmail = input.email.trim().toLowerCase();

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: cleanName,
        email: cleanEmail,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select('id, email, full_name, role')
      .single();

    if (error) throw new Error(error.message);

    const row = data as SupabaseProfileRow;
    return {
      user: {
        id: row.id,
        name: row.full_name,
        email: row.email,
        role: row.role === 'admin' ? 'admin' : 'customer',
      },
    };
  }

  return apiRequest<{ user: AuthUser }>(
    '/api/auth/profile',
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
    token
  );
}

export async function logoutSession(token: string | null): Promise<{ ok: boolean }> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return { ok: true };
  }

  return apiRequest<{ ok: boolean }>(
    '/api/auth/logout',
    { method: 'POST' },
    token
  );
}

export async function fetchCatalogProducts(): Promise<{ products: Product[] }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        return { products: PRODUCTS };
      }

      const rows = (data ?? []) as SupabaseProductRow[];
      if (rows.length === 0) {
        return { products: PRODUCTS };
      }
      return { products: rows.map(mapProductRow) };
    } catch {
      return { products: PRODUCTS };
    }
  }

  return apiRequest<{ products: Product[] }>('/api/products');
}

export async function createStoreProduct(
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
  if (isSupabaseConfigured && supabase) {
    const slugBase = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    const randomSuffix = Math.random().toString(16).slice(2, 6);
    const id = `${slugBase || 'valence-item'}-${randomSuffix}`;
    const safePrice = Math.round(Number(input.price) * 100) / 100;
    const safeStock = Math.max(0, Math.floor(Number(input.stock)));

    const payload = {
      id,
      name: input.name.trim().slice(0, 80),
      category: input.category,
      edition: input.edition,
      availability: safeStock === 0 ? 'Limited' : input.availability,
      stock: safeStock,
      tags: [
        input.category.toLowerCase(),
        input.edition.toLowerCase(),
        ...input.name.toLowerCase().split(/\s+/).slice(0, 4),
      ],
      tagline: input.tagline.trim() || `${input.edition} · Precision Valence Engineering`,
      price: safePrice,
      image: sanitizeImageUrl(input.image),
      badge: input.edition,
      description:
        input.description.trim() ||
        'Precision-engineered Valence audio instrument tuned for reference studio clarity.',
      default_finish: 'Matte Black',
      finishes: ['Matte Black', 'Titanium Silver'],
      linked_3d_finish_id: null,
      rating: 4.9,
      review_count: 1,
      review_summary: 'Newly added Valence studio hardware release.',
      specs: [
        { label: 'Series', value: input.edition },
        { label: 'Category', value: input.category },
        { label: 'Stock Allocation', value: `${safeStock} units` },
        { label: 'Warranty', value: '2-Year Studio Coverage' },
      ],
      reviews: [
        {
          id: `rev-${id}-1`,
          author: 'Valence Acoustic Lab',
          role: 'QA Calibration',
          rating: 5,
          date: 'Nov 2026',
          verifiedVariant: 'Matte Black',
          comment: 'Passed reference anechoic chamber tolerance inspection.',
        },
      ],
    };

    const { data, error } = await supabase
      .from('products')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return { product: mapProductRow(data as SupabaseProductRow) };
  }

  return apiRequest<{ product: Product }>(
    '/api/products',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token
  );
}

export async function updateStoreProduct(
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
  if (isSupabaseConfigured && supabase) {
    const patch: Record<string, unknown> = {};
    if (updates.price !== undefined) {
      patch.price = Math.round(Number(updates.price) * 100) / 100;
    }
    if (updates.stock !== undefined) {
      patch.stock = Math.max(0, Math.floor(Number(updates.stock)));
    }
    if (updates.availability) {
      patch.availability = updates.availability;
    }
    if (updates.name) {
      patch.name = updates.name.trim().slice(0, 80);
    }
    if (updates.tagline) {
      patch.tagline = updates.tagline.trim().slice(0, 140);
    }

    const { data, error } = await supabase
      .from('products')
      .update(patch)
      .eq('id', productId)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (data) {
      return { product: mapProductRow(data as SupabaseProductRow) };
    }

    // Seed fallback row if product wasn't inserted into Supabase table yet
    const seedMatch = PRODUCTS.find((p) => p.id === productId);
    if (!seedMatch) {
      throw new Error('Product not found in Supabase.');
    }

    const upsertPayload = {
      id: seedMatch.id,
      name: updates.name?.trim().slice(0, 80) || seedMatch.name,
      category: seedMatch.category,
      edition: seedMatch.edition,
      availability: updates.availability || seedMatch.availability,
      stock: updates.stock !== undefined ? Math.max(0, Math.floor(Number(updates.stock))) : (seedMatch.stock ?? 20),
      tags: seedMatch.tags,
      tagline: updates.tagline?.trim().slice(0, 140) || seedMatch.tagline,
      price: updates.price !== undefined ? Math.round(Number(updates.price) * 100) / 100 : seedMatch.price,
      image: sanitizeImageUrl(seedMatch.image),
      badge: seedMatch.badge || seedMatch.edition,
      description: seedMatch.description,
      default_finish: seedMatch.defaultFinish || 'Matte Black',
      finishes: seedMatch.finishes || ['Matte Black', 'Titanium Silver'],
      linked_3d_finish_id: seedMatch.linked3DFinishId || null,
      rating: seedMatch.rating,
      review_count: seedMatch.reviewCount,
      review_summary: seedMatch.reviewSummary,
      specs: seedMatch.specs,
      reviews: seedMatch.reviews,
    };

    const { data: upserted, error: upsertErr } = await supabase
      .from('products')
      .upsert(upsertPayload, { onConflict: 'id' })
      .select('*')
      .single();

    if (upsertErr) throw new Error(upsertErr.message);
    return { product: mapProductRow(upserted as SupabaseProductRow) };
  }

  return apiRequest<{ product: Product }>(
    `/api/products/${encodeURIComponent(productId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    },
    token
  );
}

export async function deleteStoreProduct(
  token: string | null,
  productId: string
): Promise<{ ok: boolean; id: string }> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) throw new Error(error.message);
    return { ok: true, id: productId };
  }

  return apiRequest<{ ok: boolean; id: string }>(
    `/api/products/${encodeURIComponent(productId)}`,
    { method: 'DELETE' },
    token
  );
}

export async function fetchMyOrders(
  token: string | null
): Promise<{ orders: OrderConfirmation[] }> {
  if (isSupabaseConfigured && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { orders: [] };

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return { orders: ((data ?? []) as SupabaseOrderRow[]).map(mapOrderRow) };
  }

  return apiRequest<{ orders: OrderConfirmation[] }>('/api/orders', {}, token);
}

export async function submitOrder(
  token: string | null,
  input: {
    items: OrderConfirmation['items'];
    subtotal: number;
    tax: number;
    shipping: number;
    total: number;
    loyaltyPoints: number;
    selectedFinish?: string;
    customerName: string;
    customerEmail: string;
  }
): Promise<{ order: OrderConfirmation }> {
  if (isSupabaseConfigured && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const orderCode = `VL-${Math.floor(100000 + Math.random() * 900000)}`;
    const insertPayload = {
      order_code: orderCode,
      user_id: user?.id ?? null,
      customer_name: input.customerName.trim().slice(0, 80) || 'Guest Listener',
      customer_email:
        input.customerEmail.trim().toLowerCase().slice(0, 120) ||
        'guest@valence.audio',
      selected_finish:
        input.selectedFinish?.trim().slice(0, 64) ||
        input.items[0]?.variant ||
        'Matte Black',
      items: input.items,
      subtotal: Math.round(input.subtotal * 100) / 100,
      tax: Math.round(input.tax * 100) / 100,
      shipping: Math.round(input.shipping * 100) / 100,
      total: Math.round(input.total * 100) / 100,
      loyalty_points: Math.round(input.loyaltyPoints),
      status: 'Pending' as const,
    };

    const { error } = await supabase.from('orders').insert(insertPayload);
    if (error) throw new Error(error.message);

    return {
      order: {
        orderId: orderCode,
        userId: user?.id,
        customerName: insertPayload.customer_name,
        customerEmail: insertPayload.customer_email,
        selectedFinish: insertPayload.selected_finish,
        items: input.items,
        subtotal: insertPayload.subtotal,
        tax: insertPayload.tax,
        shipping: insertPayload.shipping,
        total: insertPayload.total,
        loyaltyPoints: insertPayload.loyalty_points,
        placedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        status: 'Pending',
      },
    };
  }

  return apiRequest<{ order: OrderConfirmation }>(
    '/api/orders',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token
  );
}

export async function fetchAdminOrders(
  token: string | null
): Promise<{ orders: OrderConfirmation[] }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return { orders: ((data ?? []) as SupabaseOrderRow[]).map(mapOrderRow) };
  }

  return apiRequest<{ orders: OrderConfirmation[] }>('/api/admin/orders', {}, token);
}

export async function updateAdminOrderStatus(
  token: string | null,
  orderId: string,
  status: OrderStatus
): Promise<{ order: OrderConfirmation }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('order_code', orderId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return { order: mapOrderRow(data as SupabaseOrderRow) };
  }

  return apiRequest<{ order: OrderConfirmation }>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    token
  );
}

export function subscribeToRealtimeUpdates(callbacks: {
  onProductsChanged: () => void;
  onOrdersChanged: () => void;
}): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const client = supabase;
  const channel = client
    .channel('valence-store-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'products' },
      () => callbacks.onProductsChanged()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'orders' },
      () => callbacks.onOrdersChanged()
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
