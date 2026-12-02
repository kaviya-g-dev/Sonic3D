import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import Navbar from './components/Navbar';
import ScrollProgressBar from './components/ScrollProgressBar';
import HeroShowcase from './components/HeroShowcase';
import EngineeringStrip from './components/EngineeringStrip';
import ProductGrid from './components/ProductGrid';
import CompareSection from './components/CompareSection';
import RecentlyViewedSection from './components/RecentlyViewedSection';
import Footer from './components/Footer';
import QuickViewModal from './components/QuickViewModal';
import CartDrawer, { DrawerTab } from './components/CartDrawer';
import OrderConfirmationModal from './components/OrderConfirmationModal';
import ProfileDrawer from './components/ProfileDrawer';
import ComparisonBar from './components/ComparisonBar';
import ComparisonModal from './components/ComparisonModal';
import MobileQuickBuy from './components/MobileQuickBuy';
import ProductShareModal, { ShareTarget } from './components/ProductShareModal';
import AuthModal from './components/AuthModal';
import AdminDashboardModal from './components/AdminDashboardModal';
import { HEADPHONE_FINISHES, PRODUCTS, VARIANT_SWATCH_HEX } from './data/catalog';
import {
  AudioEnvironmentMode,
  AuthUser,
  CartItem,
  FinishId,
  OrderConfirmation,
  OrderStatus,
  Product,
  ProductCategory,
  ProductEdition,
  ReferralRecord,
  ThemeMode,
  UserProfile,
  WishlistItem,
} from './types';
import { calculateCartTotals } from './utils/pricing';
import { soundscapeEngine } from './utils/soundscape';
import { generateReferralCode, REFERRAL_BONUS_POINTS } from './utils/referral';
import {
  createStoreProduct,
  deleteStoreProduct,
  fetchAdminOrders,
  fetchCatalogProducts,
  fetchMyOrders,
  fetchSessionUser,
  logoutSession,
  submitOrder,
  subscribeToAuthChanges,
  subscribeToRealtimeUpdates,
  updateAccountProfile,
  updateAdminOrderStatus,
  updateStoreProduct,
} from './utils/api';

const WISHLIST_STORAGE_KEY = 'valence_wishlist_items';
const PROFILE_STORAGE_KEY = 'valence_user_profile';
const THEME_STORAGE_KEY = 'valence_theme';
const REFERRAL_CODE_STORAGE_KEY = 'valence_referral_code';
const REFERRALS_STORAGE_KEY = 'valence_referrals_list';
const RECENTLY_VIEWED_STORAGE_KEY = 'valence_recently_viewed_ids';
const GUEST_ORDERS_STORAGE_KEY = 'valence_guest_orders';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [finishId, setFinishId] = useState<FinishId>('matte-black');
  const [audioEnvironment, setAudioEnvironment] =
    useState<AudioEnvironmentMode>('studio-silence');
  const [audioVolume, setAudioVolume] = useState(0.55);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const fallback: UserProfile = {
      name: 'Guest Listener',
      email: 'guest@valence.audio',
    };
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.name === 'string' && typeof parsed.email === 'string') {
        return { name: parsed.name, email: parsed.email };
      }
      return fallback;
    } catch {
      return fallback;
    }
  });
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(PRODUCTS);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adminDashboardOpen, setAdminDashboardOpen] = useState(false);
  const [accountOrders, setAccountOrders] = useState<OrderConfirmation[]>([]);
  const [adminOrders, setAdminOrders] = useState<OrderConfirmation[]>([]);
  const [guestOrders, setGuestOrders] = useState<OrderConfirmation[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(GUEST_ORDERS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [referralCode, setReferralCode] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem(REFERRAL_CODE_STORAGE_KEY);
        if (saved) return saved;
      } catch {
        // Ignore storage errors
      }
    }
    return generateReferralCode('Guest Listener');
  });
  const [referrals, setReferrals] = useState<ReferralRecord[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(REFERRALS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('cart');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      const validIds = new Set(PRODUCTS.map((p) => p.id));
      return parsed
        .filter((id): id is string => typeof id === 'string' && validIds.has(id))
        .slice(0, 5);
    } catch {
      return [];
    }
  });
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderConfirmation | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    actionLabel?: string;
    actionTab?: DrawerTab;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(userProfile));
    } catch {
      // Ignore storage quota errors
    }
  }, [userProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REFERRAL_CODE_STORAGE_KEY, referralCode);
    } catch {
      // Ignore storage quota errors
    }
  }, [referralCode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REFERRALS_STORAGE_KEY, JSON.stringify(referrals));
    } catch {
      // Ignore storage quota errors
    }
  }, [referrals]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        RECENTLY_VIEWED_STORAGE_KEY,
        JSON.stringify(recentlyViewedIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [recentlyViewedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        GUEST_ORDERS_STORAGE_KEY,
        JSON.stringify(guestOrders)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [guestOrders]);

  useEffect(() => {
    let cancelled = false;
    void fetchCatalogProducts()
      .then((res) => {
        if (!cancelled && Array.isArray(res.products) && res.products.length > 0) {
          setCatalogProducts(res.products);
        }
      })
      .catch(() => {
        // Retain static fallback catalog if server is unavailable
      });

    void fetchSessionUser()
      .then((res) => {
        if (cancelled || !res.user) return;
        const restoredUser = res.user;
        setAuthUser(restoredUser);
        setUserProfile({ name: restoredUser.name, email: restoredUser.email });
        void fetchMyOrders(null)
          .then((orderRes) => {
            if (!cancelled) setAccountOrders(orderRes.orders);
          })
          .catch(() => {});
        if (restoredUser.role === 'admin') {
          void fetchAdminOrders(null)
            .then((adminRes) => {
              if (!cancelled) setAdminOrders(adminRes.orders);
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        // Ignore when running without backend
      });

    const unsubscribeAuth = subscribeToAuthChanges((nextUser) => {
      if (cancelled) return;
      if (!nextUser) {
        setAuthUser(null);
        setAccountOrders([]);
        setAdminOrders([]);
        return;
      }
      setAuthUser(nextUser);
      setUserProfile({ name: nextUser.name, email: nextUser.email });
      void fetchMyOrders(null)
        .then((orderRes) => {
          if (!cancelled) setAccountOrders(orderRes.orders);
        })
        .catch(() => {});
      if (nextUser.role === 'admin') {
        void fetchAdminOrders(null)
          .then((adminRes) => {
            if (!cancelled) setAdminOrders(adminRes.orders);
          })
          .catch(() => {});
      }
    });

    return () => {
      cancelled = true;
      unsubscribeAuth();
    };
  }, []);

  useEffect(() => {
    return subscribeToRealtimeUpdates({
      onProductsChanged: () => {
        void fetchCatalogProducts()
          .then((res) => {
            if (Array.isArray(res.products)) {
              setCatalogProducts(res.products);
            }
          })
          .catch(() => {});
      },
      onOrdersChanged: () => {
        if (authUser) {
          void fetchMyOrders(authToken)
            .then((res) => setAccountOrders(res.orders))
            .catch(() => {});
        }
        if (authUser?.role === 'admin') {
          void fetchAdminOrders(authToken)
            .then((res) => setAdminOrders(res.orders))
            .catch(() => {});
        }
      },
    });
  }, [authToken, authUser]);

  const showToast = useCallback(
    (message: string, actionLabel?: string, actionTab?: DrawerTab) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = Date.now();
      setToast({ id, message, actionLabel, actionTab });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3400);
    },
    []
  );

  const handleOpenQuickView = useCallback((product: Product) => {
    setQuickViewProduct(product);
    setRecentlyViewedIds((prev) => {
      const next = [product.id, ...prev.filter((id) => id !== product.id)];
      return next.slice(0, 5);
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const incomingRef = params.get('ref');
    if (incomingRef && incomingRef.trim().length > 0) {
      showToast(`Invited via referral ${incomingRef.trim()} · +${REFERRAL_BONUS_POINTS} bonus pts ready`);
    }
    const sharedProductId = params.get('product');
    if (sharedProductId) {
      const matched = catalogProducts.find((p) => p.id === sharedProductId);
      if (matched) {
        handleOpenQuickView(matched);
        if (matched.linked3DFinishId) {
          setFinishId(matched.linked3DFinishId);
        }
      }
    }
  }, [catalogProducts, handleOpenQuickView, showToast]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      showToast(next === 'light' ? 'Switched to Studio White theme' : 'Switched to Dark Studio theme');
      return next;
    });
  }, [showToast]);

  useEffect(() => {
    return () => {
      soundscapeEngine.stopAll();
    };
  }, []);

  const handleChangeAudioEnvironment = useCallback(
    (nextMode: AudioEnvironmentMode) => {
      setAudioEnvironment(nextMode);
      soundscapeEngine.setMode(nextMode, audioVolume);
      const labels: Record<AudioEnvironmentMode, string> = {
        'studio-silence': 'Studio Silence',
        'coffee-shop': 'Ambient Coffee Shop',
        'rainy-day': 'Rainy Day',
      };
      showToast(`Audio Environment: ${labels[nextMode]}`);
    },
    [audioVolume, showToast]
  );

  const handleChangeAudioVolume = useCallback((nextVolume: number) => {
    setAudioVolume(nextVolume);
    soundscapeEngine.setVolume(nextVolume);
  }, []);

  const addItemToCart = useCallback(
    (item: Omit<CartItem, 'key'>) => {
      const key = `${item.productId}::${item.variant}`;
      setCartItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: i.quantity + item.quantity } : i
          );
        }
        return [...prev, { ...item, key }];
      });
      showToast(`Added ${item.name} (${item.variant}) to cart`, 'View Cart', 'cart');
    },
    [showToast]
  );

  const handleToggleWishlist = useCallback(
    (product: Product, preferredVariant?: string) => {
      setWishlistItems((prev) => {
        const exists = prev.some((w) => w.productId === product.id);
        if (exists) {
          showToast(`Removed ${product.name} from wishlist`);
          return prev.filter((w) => w.productId !== product.id);
        }
        const variant = preferredVariant || product.defaultFinish || 'Standard';
        let unitPrice = product.price;
        let swatchHex = VARIANT_SWATCH_HEX[variant];
        if (product.id === 'valence-one') {
          const matched = Object.values(HEADPHONE_FINISHES).find(
            (f) => f.name === variant
          );
          if (matched) {
            unitPrice = matched.price;
            swatchHex = matched.swatchHex;
          }
        }
        const entry: WishlistItem = {
          productId: product.id,
          name: product.name,
          variant,
          swatchHex,
          price: unitPrice,
          image: product.image,
          edition: product.edition,
        };
        showToast(`Saved ${product.name} to wishlist`, 'View Wishlist', 'wishlist');
        return [...prev, entry];
      });
    },
    [showToast]
  );

  const handleRemoveFromWishlist = useCallback(
    (productId: string) => {
      setWishlistItems((prev) => {
        const target = prev.find((w) => w.productId === productId);
        if (target) {
          showToast(`Removed ${target.name} from wishlist`);
        }
        return prev.filter((w) => w.productId !== productId);
      });
    },
    [showToast]
  );

  const handleAddFlagship = useCallback(
    (activeFinishId: FinishId) => {
      const finish = HEADPHONE_FINISHES[activeFinishId];
      const flagship =
        catalogProducts.find((p) => p.id === 'valence-one') ?? PRODUCTS[0];
      addItemToCart({
        productId: flagship.id,
        name: flagship.name,
        variant: finish.name,
        swatchHex: finish.swatchHex,
        price: finish.price,
        image: flagship.image,
        quantity: 1,
      });
    },
    [addItemToCart, catalogProducts]
  );

  const handleQuickAddProduct = useCallback(
    (product: Product) => {
      const variant = product.defaultFinish || 'Standard';
      addItemToCart({
        productId: product.id,
        name: product.name,
        variant,
        swatchHex: VARIANT_SWATCH_HEX[variant],
        price: product.price,
        image: product.image,
        quantity: 1,
      });
    },
    [addItemToCart]
  );

  const handleModalAdd = useCallback(
    (product: Product, variant: string, quantity: number) => {
      let unitPrice = product.price;
      let swatchHex = VARIANT_SWATCH_HEX[variant];
      if (product.id === 'valence-one') {
        const matched = Object.values(HEADPHONE_FINISHES).find(
          (f) => f.name === variant
        );
        if (matched) {
          unitPrice = matched.price;
          swatchHex = matched.swatchHex;
        }
      }
      addItemToCart({
        productId: product.id,
        name: product.name,
        variant,
        swatchHex,
        price: unitPrice,
        image: product.image,
        quantity,
      });
    },
    [addItemToCart]
  );

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleSaveForLater = useCallback(
    (item: CartItem) => {
      const matchedProduct = catalogProducts.find((p) => p.id === item.productId);
      setCartItems((prev) => prev.filter((i) => i.key !== item.key));
      setWishlistItems((prev) => {
        if (prev.some((w) => w.productId === item.productId)) return prev;
        return [
          ...prev,
          {
            productId: item.productId,
            name: item.name,
            variant: item.variant,
            swatchHex: item.swatchHex,
            price: item.price,
            image: item.image,
            edition: matchedProduct?.edition || 'Pro Series',
          },
        ];
      });
      showToast(`Saved ${item.name} to wishlist`, 'View Wishlist', 'wishlist');
    },
    [catalogProducts, showToast]
  );

  const handleMoveWishlistToCart = useCallback(
    (item: WishlistItem) => {
      addItemToCart({
        productId: item.productId,
        name: item.name,
        variant: item.variant,
        swatchHex: item.swatchHex,
        price: item.price,
        image: item.image,
        quantity: 1,
      });
      setWishlistItems((prev) => prev.filter((w) => w.productId !== item.productId));
      setDrawerTab('cart');
    },
    [addItemToCart]
  );

  const handleToggleCompare = useCallback(
    (product: Product) => {
      setCompareIds((prev) => {
        if (prev.includes(product.id)) {
          const next = prev.filter((id) => id !== product.id);
          if (next.length < 2) setCompareModalOpen(false);
          showToast(`Removed ${product.name} from comparison`);
          return next;
        }
        if (prev.length >= 3) {
          showToast('You can compare up to 3 products at once');
          return prev;
        }
        const next = [...prev, product.id];
        showToast(
          next.length === 1
            ? `Added ${product.name} — select 1 more to compare`
            : `Added ${product.name} to comparison (${next.length}/3)`
        );
        return next;
      });
    },
    [showToast]
  );

  const handleRemoveFromCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      const next = prev.filter((id) => id !== productId);
      if (next.length < 2) setCompareModalOpen(false);
      return next;
    });
  }, []);

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareModalOpen(false);
  }, []);

  const handleAuthenticated = useCallback(
    (token: string, user: AuthUser) => {
      setAuthToken(token);
      setAuthUser(user);
      setUserProfile({ name: user.name, email: user.email });
      showToast(
        user.role === 'admin'
          ? `Signed in as Store Owner (${user.email})`
          : `Welcome back, ${user.name}`
      );

      void fetchMyOrders(token)
        .then((res) => setAccountOrders(res.orders))
        .catch(() => {});

      if (user.role === 'admin') {
        setAdminDashboardOpen(true);
        void fetchAdminOrders(token)
          .then((res) => setAdminOrders(res.orders))
          .catch(() => {});
      }
    },
    [showToast]
  );

  const handleLogout = useCallback(() => {
    void logoutSession(authToken).catch(() => {});
    setAuthToken(null);
    setAuthUser(null);
    setAccountOrders([]);
    setAdminOrders([]);
    setAdminDashboardOpen(false);
    setUserProfile({ name: 'Guest Listener', email: 'guest@valence.audio' });
    showToast('Signed out of account');
  }, [authToken, showToast]);

  const handleUpdateUserProfile = useCallback(
    (next: UserProfile) => {
      setUserProfile(next);
      if (authUser) {
        void updateAccountProfile(authToken, next)
          .then((res) => {
            setAuthUser(res.user);
            showToast('Account profile saved persistently');
          })
          .catch((err) => {
            showToast(err instanceof Error ? err.message : 'Unable to save profile');
          });
      } else {
        showToast('Profile details updated');
      }
    },
    [authToken, authUser, showToast]
  );

  const handlePlaceOrder = useCallback(
    (summary: {
      subtotal: number;
      tax: number;
      shipping: number;
      total: number;
      loyaltyPoints: number;
    }) => {
      const itemsSnapshot = [...cartItems];
      const fallbackId = `VL-${Math.floor(100000 + Math.random() * 900000)}`;
      const placedAt = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      const selectedFinishName = HEADPHONE_FINISHES[finishId].name;

      const optimisticOrder: OrderConfirmation = {
        orderId: fallbackId,
        userId: authUser?.id,
        customerName: authUser?.name || userProfile.name,
        customerEmail: authUser?.email || userProfile.email,
        selectedFinish: selectedFinishName,
        items: itemsSnapshot,
        subtotal: summary.subtotal,
        tax: summary.tax,
        shipping: summary.shipping,
        total: summary.total,
        loyaltyPoints: summary.loyaltyPoints,
        placedAt,
        status: 'Pending',
      };

      setCartItems([]);
      setCartOpen(false);

      void submitOrder(authToken, {
        items: itemsSnapshot,
        subtotal: summary.subtotal,
        tax: summary.tax,
        shipping: summary.shipping,
        total: summary.total,
        loyaltyPoints: summary.loyaltyPoints,
        selectedFinish: selectedFinishName,
        customerName: authUser?.name || userProfile.name,
        customerEmail: authUser?.email || userProfile.email,
      })
        .then((res) => {
          const savedOrder = res.order;
          setConfirmedOrder(savedOrder);
          if (authUser) {
            setAccountOrders((prev) => [savedOrder, ...prev]);
          } else {
            setGuestOrders((prev) => [savedOrder, ...prev]);
          }
          if (authUser?.role === 'admin') {
            setAdminOrders((prev) => [savedOrder, ...prev]);
          }
          void fetchCatalogProducts()
            .then((prodRes) => {
              if (Array.isArray(prodRes.products) && prodRes.products.length > 0) {
                setCatalogProducts(prodRes.products);
              }
            })
            .catch(() => {});
          showToast(
            `Order ${savedOrder.orderId} confirmed · +${savedOrder.loyaltyPoints.toLocaleString()} pts`
          );
        })
        .catch(() => {
          setConfirmedOrder(optimisticOrder);
          if (authUser) {
            setAccountOrders((prev) => [optimisticOrder, ...prev]);
          } else {
            setGuestOrders((prev) => [optimisticOrder, ...prev]);
          }
          showToast(
            `Order ${optimisticOrder.orderId} confirmed · +${summary.loyaltyPoints.toLocaleString()} pts`
          );
        });
    },
    [authToken, authUser, cartItems, finishId, showToast, userProfile.email, userProfile.name]
  );

  const handleAdminUpdateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (authUser?.role !== 'admin') return;
      const res = await updateAdminOrderStatus(authToken, orderId, status);
      setAdminOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? res.order : o))
      );
      setAccountOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? res.order : o))
      );
      showToast(`Order ${orderId} updated to ${status}`);
    },
    [authToken, authUser, showToast]
  );

  const handleAdminUpdateProduct = useCallback(
    async (
      productId: string,
      updates: { price: number; stock: number; availability: 'In Stock' | 'Limited' }
    ) => {
      if (authUser?.role !== 'admin') return;
      const res = await updateStoreProduct(authToken, productId, updates);
      setCatalogProducts((prev) =>
        prev.map((p) => (p.id === productId ? res.product : p))
      );
      showToast(`Updated ${res.product.name}`);
    },
    [authToken, authUser, showToast]
  );

  const handleAdminCreateProduct = useCallback(
    async (input: {
      name: string;
      category: Exclude<ProductCategory, 'All'>;
      edition: Exclude<ProductEdition, 'All'>;
      tagline: string;
      price: number;
      stock: number;
      availability: 'In Stock' | 'Limited';
      description: string;
      image: string;
    }) => {
      if (authUser?.role !== 'admin') return;
      const res = await createStoreProduct(authToken, input);
      setCatalogProducts((prev) => [res.product, ...prev]);
      showToast(`Published ${res.product.name} to catalog`);
    },
    [authToken, authUser, showToast]
  );

  const handleAdminDeleteProduct = useCallback(
    async (productId: string) => {
      if (authUser?.role !== 'admin') return;
      await deleteStoreProduct(authToken, productId);
      setCatalogProducts((prev) => prev.filter((p) => p.id !== productId));
      setCompareIds((prev) => prev.filter((id) => id !== productId));
      showToast('Removed product from catalog');
    },
    [authToken, authUser, showToast]
  );

  const wishlistIds = useMemo(
    () => wishlistItems.map((w) => w.productId),
    [wishlistItems]
  );

  const comparedProducts = useMemo(
    () =>
      compareIds
        .map((id) => catalogProducts.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [catalogProducts, compareIds]
  );

  const displayedOrders = authUser ? accountOrders : guestOrders;

  const handleRegenerateReferralCode = useCallback(() => {
    const nextCode = generateReferralCode(userProfile.name, Date.now());
    setReferralCode(nextCode);
    showToast(`Generated new referral code: ${nextCode}`);
  }, [showToast, userProfile.name]);

  const handleSendReferralInvite = useCallback(
    (friendEmail: string) => {
      const timestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const entry: ReferralRecord = {
        id: `ref-${Date.now()}`,
        friendLabel: friendEmail,
        status: 'pending',
        bonusPoints: REFERRAL_BONUS_POINTS,
        createdAt: timestamp,
      };
      setReferrals((prev) => [entry, ...prev]);
      showToast(`Referral invite sent to ${friendEmail}`);
    },
    [showToast]
  );

  const handleCompleteReferralSignup = useCallback(
    (referralId: string) => {
      const timestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setReferrals((prev) =>
        prev.map((r) =>
          r.id === referralId ? { ...r, status: 'joined', createdAt: timestamp } : r
        )
      );
      showToast(`Friend signed up! +${REFERRAL_BONUS_POINTS} bonus loyalty points earned`);
    },
    [showToast]
  );

  const handleSimulateReferralSignup = useCallback(() => {
    const sampleNames = [
      'alex.mercer@studio.io',
      'maya.chen@acoustics.fm',
      'noah.lind@soundlab.co',
      'claire.v@mastering.audio',
    ];
    const friendLabel =
      sampleNames[referrals.length % sampleNames.length];
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const entry: ReferralRecord = {
      id: `ref-${Date.now()}`,
      friendLabel,
      status: 'joined',
      bonusPoints: REFERRAL_BONUS_POINTS,
      createdAt: timestamp,
    };
    setReferrals((prev) => [entry, ...prev]);
    showToast(`${friendLabel} joined! +${REFERRAL_BONUS_POINTS} bonus loyalty points earned`);
  }, [referrals.length, showToast]);

  const referralBonusPoints = useMemo(
    () =>
      referrals
        .filter((r) => r.status === 'joined')
        .reduce((sum, r) => sum + r.bonusPoints, 0),
    [referrals]
  );

  const recentlyViewedProducts = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => catalogProducts.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 5),
    [catalogProducts, recentlyViewedIds]
  );

  const handleClearRecentlyViewed = useCallback(() => {
    setRecentlyViewedIds([]);
    showToast('Recently viewed history cleared');
  }, [showToast]);

  const cartTotals = useMemo(() => calculateCartTotals(cartItems), [cartItems]);

  return (
    <div className="min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] transition-colors duration-200">
      <ScrollProgressBar />

      <Navbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        authUser={authUser}
        cartCount={cartTotals.totalCount}
        wishlistCount={wishlistItems.length}
        loyaltyPoints={cartTotals.loyaltyPoints + referralBonusPoints}
        orderCount={displayedOrders.length}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenAdmin={() => {
          if (authUser?.role === 'admin') {
            void fetchAdminOrders(authToken)
              .then((res) => setAdminOrders(res.orders))
              .catch(() => {});
            setAdminDashboardOpen(true);
          } else {
            setAuthModalOpen(true);
          }
        }}
        onOpenCart={() => {
          setDrawerTab('cart');
          setCartOpen(true);
        }}
        onOpenWishlist={() => {
          setDrawerTab('wishlist');
          setCartOpen(true);
        }}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <main>
        <HeroShowcase
          theme={theme}
          finishId={finishId}
          onChangeFinish={setFinishId}
          onAddFlagshipToCart={handleAddFlagship}
          onQuickViewFlagship={handleOpenQuickView}
        />

        <EngineeringStrip />

        <ProductGrid
          products={catalogProducts}
          wishlistIds={wishlistIds}
          compareIds={compareIds}
          onToggleWishlist={(p) => handleToggleWishlist(p)}
          onToggleCompare={handleToggleCompare}
          onOpenWishlist={() => {
            setDrawerTab('wishlist');
            setCartOpen(true);
          }}
          onQuickView={handleOpenQuickView}
          onQuickAdd={handleQuickAddProduct}
          onShare={(product) => setShareTarget({ product })}
        />

        <CompareSection />

        <RecentlyViewedSection
          products={recentlyViewedProducts}
          onQuickView={handleOpenQuickView}
          onQuickAdd={handleQuickAddProduct}
          onClearHistory={handleClearRecentlyViewed}
        />
      </main>

      <Footer
        audioEnvironment={audioEnvironment}
        audioVolume={audioVolume}
        onChangeAudioEnvironment={handleChangeAudioEnvironment}
        onChangeAudioVolume={handleChangeAudioVolume}
        onNewsletterSubscribe={(email) =>
          showToast(`Subscribed ${email} to Valence dispatches`)
        }
      />

      <QuickViewModal
        product={quickViewProduct}
        isWishlisted={quickViewProduct ? wishlistIds.includes(quickViewProduct.id) : false}
        shareSuspended={Boolean(shareTarget)}
        onToggleWishlist={handleToggleWishlist}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleModalAdd}
        onShare={(product, variant) => setShareTarget({ product, variant })}
        onSync3DFinish={setFinishId}
      />

      <CartDrawer
        isOpen={cartOpen}
        activeTab={drawerTab}
        onChangeTab={setDrawerTab}
        items={cartItems}
        wishlistItems={wishlistItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onSaveForLater={handleSaveForLater}
        onMoveWishlistToCart={handleMoveWishlistToCart}
        onRemoveFromWishlist={handleRemoveFromWishlist}
        onPlaceOrder={handlePlaceOrder}
      />

      <ProfileDrawer
        isOpen={profileOpen}
        authUser={authUser}
        profile={userProfile}
        wishlistCount={wishlistItems.length}
        cartCount={cartTotals.totalCount}
        orders={displayedOrders}
        referralCode={referralCode}
        referrals={referrals}
        onClose={() => setProfileOpen(false)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        onOpenAdmin={() => {
          if (authUser?.role === 'admin') {
            void fetchAdminOrders(authToken)
              .then((res) => setAdminOrders(res.orders))
              .catch(() => {});
            setAdminDashboardOpen(true);
          }
        }}
        onUpdateProfile={handleUpdateUserProfile}
        onOpenWishlist={() => {
          setDrawerTab('wishlist');
          setCartOpen(true);
        }}
        onOpenCart={() => {
          setDrawerTab('cart');
          setCartOpen(true);
        }}
        onRegenerateReferralCode={handleRegenerateReferralCode}
        onCopyReferralLink={() => showToast('Unique referral link copied to clipboard')}
        onSendReferralInvite={handleSendReferralInvite}
        onCompleteReferralSignup={handleCompleteReferralSignup}
        onSimulateReferralSignup={handleSimulateReferralSignup}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <AdminDashboardModal
        isOpen={adminDashboardOpen && authUser?.role === 'admin'}
        ownerEmail={authUser?.email || 'owner@valence.audio'}
        orders={adminOrders}
        products={catalogProducts}
        onClose={() => setAdminDashboardOpen(false)}
        onUpdateOrderStatus={handleAdminUpdateOrderStatus}
        onUpdateProduct={handleAdminUpdateProduct}
        onCreateProduct={handleAdminCreateProduct}
        onDeleteProduct={handleAdminDeleteProduct}
      />

      <ComparisonBar
        products={comparedProducts}
        onRemove={handleRemoveFromCompare}
        onClear={handleClearCompare}
        onOpenCompare={() => setCompareModalOpen(true)}
      />

      <ComparisonModal
        isOpen={compareModalOpen}
        products={comparedProducts}
        onClose={() => setCompareModalOpen(false)}
        onRemoveProduct={handleRemoveFromCompare}
        onAddToCart={handleModalAdd}
      />

      <OrderConfirmationModal
        order={confirmedOrder}
        onClose={() => setConfirmedOrder(null)}
      />

      <MobileQuickBuy
        finishId={finishId}
        hasComparisonBar={comparedProducts.length >= 2}
        hidden={
          cartOpen ||
          profileOpen ||
          authModalOpen ||
          adminDashboardOpen ||
          Boolean(quickViewProduct) ||
          Boolean(shareTarget) ||
          compareModalOpen ||
          Boolean(confirmedOrder)
        }
        onQuickBuy={handleAddFlagship}
      />

      <ProductShareModal
        target={shareTarget}
        onClose={() => setShareTarget(null)}
        onCopiedLink={(productName) => showToast(`Copied! Link for ${productName} ready to share`)}
        onSharedNative={(productName) => showToast(`Shared ${productName}`)}
      />

      {/* Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            role="status"
            aria-live="polite"
            className="fixed top-20 right-6 z-[70] flex items-center gap-3 rounded-xl glass-panel px-4 py-3 text-xs font-medium text-[var(--text-primary)] shadow-2xl"
          >
            <Check className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <span>{toast.message}</span>
            {toast.actionLabel && toast.actionTab && (
              <button
                type="button"
                onClick={() => {
                  const targetTab = toast.actionTab!;
                  setToast(null);
                  setDrawerTab(targetTab);
                  setCartOpen(true);
                }}
                className="ml-1 border-l border-[var(--border-subtle)] pl-3 font-semibold text-cyan-700 hover:text-cyan-600 dark:text-cyan-400 dark:hover:text-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
