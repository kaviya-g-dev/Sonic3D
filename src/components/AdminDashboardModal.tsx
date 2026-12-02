import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Boxes,
  Check,
  DollarSign,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  OrderConfirmation,
  OrderStatus,
  Product,
  ProductCategory,
  ProductEdition,
} from '../types';
import { formatMoney } from '../utils/pricing';

interface AdminDashboardModalProps {
  isOpen: boolean;
  ownerEmail: string;
  orders: OrderConfirmation[];
  products: Product[];
  onClose: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onUpdateProduct: (
    productId: string,
    updates: {
      price: number;
      stock: number;
      availability: 'In Stock' | 'Limited';
    }
  ) => Promise<void>;
  onCreateProduct: (input: {
    name: string;
    category: Exclude<ProductCategory, 'All'>;
    edition: Exclude<ProductEdition, 'All'>;
    tagline: string;
    price: number;
    stock: number;
    availability: 'In Stock' | 'Limited';
    description: string;
    image: string;
  }) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
];

const IMAGE_PRESETS = [
  {
    label: 'Valence One Studio',
    url: '/src/assets/images/product_valence_one_1795964345714.jpg',
  },
  {
    label: 'Studio Pro Planar',
    url: '/src/assets/images/product_valence_studio_1795964346682.jpg',
  },
  {
    label: 'Air ANC Earbuds',
    url: '/src/assets/images/product_valence_buds_1795964346535.jpg',
  },
  {
    label: 'Portable DAC Amp',
    url: '/src/assets/images/product_valence_dac_1795964347766.jpg',
  },
  {
    label: 'CNC Desk Stand',
    url: '/src/assets/images/product_valence_stand_1795964347020.jpg',
  },
];

export default function AdminDashboardModal({
  isOpen,
  ownerEmail,
  orders,
  products,
  onClose,
  onUpdateOrderStatus,
  onUpdateProduct,
  onCreateProduct,
  onDeleteProduct,
}: AdminDashboardModalProps) {
  const reducedMotion = !!useReducedMotion();
  const [activeTab, setActiveTab] = useState<'orders' | 'products'>('orders');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Per-product inline edit drafts
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        price: string;
        stock: string;
        availability: 'In Stock' | 'Limited';
      }
    >
  >({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);
  const [savedProductId, setSavedProductId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  // Add Product Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] =
    useState<Exclude<ProductCategory, 'All'>>('Headphones');
  const [newEdition, setNewEdition] =
    useState<Exclude<ProductEdition, 'All'>>('Pro Series');
  const [newTagline, setNewTagline] = useState('');
  const [newPrice, setNewPrice] = useState('299');
  const [newStock, setNewStock] = useState('18');
  const [newAvailability, setNewAvailability] =
    useState<'In Stock' | 'Limited'>('In Stock');
  const [newDescription, setNewDescription] = useState('');
  const [newImage, setNewImage] = useState(IMAGE_PRESETS[0].url);
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const nextDrafts: Record<
      string,
      { price: string; stock: string; availability: 'In Stock' | 'Limited' }
    > = {};
    for (const p of products) {
      nextDrafts[p.id] = {
        price: String(p.price),
        stock: String(typeof p.stock === 'number' ? p.stock : p.availability === 'Limited' ? 6 : 25),
        availability: p.availability,
      };
    }
    setDrafts(nextDrafts);
  }, [isOpen, products]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const metrics = useMemo(() => {
    const revenue = orders.reduce((sum, o) => sum + o.total, 0);
    const activeCount = orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Processing'
    ).length;
    const lowStockCount = products.filter(
      (p) => (typeof p.stock === 'number' ? p.stock : 20) <= 10
    ).length;
    return { revenue, activeCount, lowStockCount };
  }, [orders, products]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'All') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const handleOrderStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyOrderId(orderId);
    setActionError(null);
    try {
      await onUpdateOrderStatus(orderId, nextStatus);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update order status.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSaveProduct = async (productId: string) => {
    const draft = drafts[productId];
    if (!draft) return;
    const parsedPrice = Number(draft.price);
    const parsedStock = Number(draft.stock);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setActionError('Price must be greater than $0.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setActionError('Stock must be a whole number (0 or higher).');
      return;
    }

    setActionError(null);
    setSavingProductId(productId);
    try {
      await onUpdateProduct(productId, {
        price: parsedPrice,
        stock: parsedStock,
        availability: draft.availability,
      });
      setSavedProductId(productId);
      window.setTimeout(() => {
        setSavedProductId((curr) => (curr === productId ? null : curr));
      }, 1800);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSavingProductId(null);
    }
  };

  const handleConfirmDelete = async (productId: string) => {
    setActionError(null);
    setDeletingProductId(productId);
    try {
      await onDeleteProduct(productId);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete product.');
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const parsedPrice = Number(newPrice);
    const parsedStock = Number(newStock);

    if (!newName.trim()) {
      setFormError('Product name is required.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Enter a valid positive price.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setFormError('Stock must be a whole number (0 or higher).');
      return;
    }

    setCreating(true);
    try {
      await onCreateProduct({
        name: newName.trim(),
        category: newCategory,
        edition: newEdition,
        tagline: newTagline.trim(),
        price: parsedPrice,
        stock: parsedStock,
        availability: newAvailability,
        description: newDescription.trim(),
        image: newImage,
      });
      setNewName('');
      setNewTagline('');
      setNewDescription('');
      setNewPrice('299');
      setNewStock('18');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create product.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-dashboard-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl glass-panel glass-panel-blur shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-600/25 bg-cyan-600/10 text-cyan-700 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-300">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="admin-dashboard-title"
                    className="font-display text-lg font-semibold text-[var(--text-primary)]"
                  >
                    Owner Operations Dashboard
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Signed in as <span className="font-mono">{ownerEmail}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div
                  role="tablist"
                  aria-label="Admin sections"
                  className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'orders'}
                    onClick={() => setActiveTab('orders')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === 'orders'
                        ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Package className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Orders ({orders.length})</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'products'}
                    onClick={() => setActiveTab('products')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === 'products'
                        ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Products ({products.length})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close admin dashboard"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-6 py-4 sm:grid-cols-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
                <span className="text-[11px] text-[var(--text-secondary)]">Total Orders</span>
                <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                  {orders.length}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
                <span className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                  <DollarSign className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Gross Revenue
                </span>
                <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatMoney(metrics.revenue)}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
                <span className="text-[11px] text-[var(--text-secondary)]">Awaiting Dispatch</span>
                <p className="mt-1 font-mono text-lg font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                  {metrics.activeCount}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
                <span className="text-[11px] text-[var(--text-secondary)]">Low Stock SKUs</span>
                <p className="mt-1 font-mono text-lg font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                  {metrics.lowStockCount}
                </p>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {actionError && (
                <div
                  role="alert"
                  className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300"
                >
                  <span className="flex items-center gap-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{actionError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActionError(null)}
                    aria-label="Dismiss error"
                    className="cursor-pointer opacity-80 hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {activeTab === 'orders' ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      All Customer Orders
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(['All', ...ORDER_STATUSES] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            statusFilter === status
                              ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                              : 'border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-8 text-center text-xs text-[var(--text-secondary)]">
                      No orders matching &ldquo;{statusFilter}&rdquo;.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {filteredOrders.map((order) => (
                        <div
                          key={order.orderId}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                                  {order.orderId}
                                </span>
                                <span className="text-[var(--text-muted)]" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-medium text-[var(--text-primary)]">
                                  {order.customerName || 'Customer'}
                                </span>
                                <span className="text-[var(--text-secondary)]">
                                  ({order.customerEmail || 'guest@valence.audio'})
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                                {order.items
                                  .map((i) => `${i.name} (${i.variant}) ×${i.quantity}`)
                                  .join(', ')}
                              </p>
                              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                                Placed {order.placedAt}
                                {order.selectedFinish ? ` · 3D Finish: ${order.selectedFinish}` : ''} · Total{' '}
                                <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                                  {formatMoney(order.total)}
                                </span>
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <label
                                htmlFor={`order-status-${order.orderId}`}
                                className="text-[11px] font-medium text-[var(--text-secondary)]"
                              >
                                Status
                              </label>
                              <select
                                id={`order-status-${order.orderId}`}
                                value={
                                  ORDER_STATUSES.includes(order.status as OrderStatus)
                                    ? order.status
                                    : 'Pending'
                                }
                                disabled={busyOrderId === order.orderId}
                                onChange={(e) =>
                                  void handleOrderStatusChange(
                                    order.orderId,
                                    e.target.value as OrderStatus
                                  )
                                }
                                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer disabled:opacity-50"
                              >
                                {ORDER_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        Catalog &amp; Inventory Management
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Updates sync immediately with the live storefront grid
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddForm((prev) => !prev)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3.5 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{showAddForm ? 'Cancel New Product' : 'Add New Product'}</span>
                    </button>
                  </div>

                  {showAddForm && (
                    <form
                      noValidate
                      onSubmit={handleCreateSubmit}
                      className="mt-4 rounded-xl border border-cyan-600/30 bg-[var(--surface-card)] p-4 space-y-3"
                    >
                      <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                        New Hardware Release
                      </h4>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label
                            htmlFor="new-prod-name"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Product Name
                          </label>
                          <input
                            id="new-prod-name"
                            type="text"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="Valence Reference Cable"
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="new-prod-cat"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Category
                          </label>
                          <select
                            id="new-prod-cat"
                            value={newCategory}
                            onChange={(e) =>
                              setNewCategory(e.target.value as Exclude<ProductCategory, 'All'>)
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                          >
                            <option value="Headphones">Headphones</option>
                            <option value="Earbuds">Earbuds</option>
                            <option value="Amplification">Amplification</option>
                            <option value="Accessories">Accessories</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="new-prod-edition"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Edition
                          </label>
                          <select
                            id="new-prod-edition"
                            value={newEdition}
                            onChange={(e) =>
                              setNewEdition(e.target.value as Exclude<ProductEdition, 'All'>)
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                          >
                            <option value="Pro Series">Pro Series</option>
                            <option value="Sport Edition">Sport Edition</option>
                            <option value="Limited">Limited</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="new-prod-tagline"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Tagline
                          </label>
                          <input
                            id="new-prod-tagline"
                            type="text"
                            value={newTagline}
                            onChange={(e) => setNewTagline(e.target.value)}
                            placeholder="OCC Copper · Balanced 4.4 mm"
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="new-prod-price"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Price ($)
                          </label>
                          <input
                            id="new-prod-price"
                            type="number"
                            min={1}
                            step="1"
                            value={newPrice}
                            onChange={(e) => setNewPrice(e.target.value)}
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 font-mono text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="new-prod-stock"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Stock Units
                          </label>
                          <input
                            id="new-prod-stock"
                            type="number"
                            min={0}
                            step="1"
                            value={newStock}
                            onChange={(e) => setNewStock(e.target.value)}
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 font-mono text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label
                            htmlFor="new-prod-avail"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Availability
                          </label>
                          <select
                            id="new-prod-avail"
                            value={newAvailability}
                            onChange={(e) =>
                              setNewAvailability(e.target.value as 'In Stock' | 'Limited')
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                          >
                            <option value="In Stock">In Stock</option>
                            <option value="Limited">Limited</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="new-prod-image"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Studio Asset Preset
                          </label>
                          <select
                            id="new-prod-image"
                            value={newImage}
                            onChange={(e) => setNewImage(e.target.value)}
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-3 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                          >
                            {IMAGE_PRESETS.map((preset) => (
                              <option key={preset.url} value={preset.url}>
                                {preset.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="new-prod-desc"
                          className="block text-[11px] font-medium text-[var(--text-secondary)]"
                        >
                          Description
                        </label>
                        <textarea
                          id="new-prod-desc"
                          rows={2}
                          value={newDescription}
                          onChange={(e) => setNewDescription(e.target.value)}
                          placeholder="Brief acoustic specification overview..."
                          className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] p-2.5 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                        />
                      </div>

                      {formError && (
                        <p
                          role="alert"
                          className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{formError}</span>
                        </p>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={creating}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{creating ? 'Publishing...' : 'Publish Product'}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="mt-4 space-y-2.5">
                    {products.map((product) => {
                      const draft = drafts[product.id] ?? {
                        price: String(product.price),
                        stock: String(product.stock ?? 20),
                        availability: product.availability,
                      };
                      const isSaving = savingProductId === product.id;
                      const isSaved = savedProductId === product.id;

                      return (
                        <div
                          key={product.id}
                          className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 lg:flex-row lg:items-center lg:justify-between"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={product.image}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-11 w-11 shrink-0 rounded-lg object-cover bg-[var(--surface-card-media)]"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {product.name}
                              </p>
                              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                                {product.category} · {product.edition}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                              <span>Price $</span>
                              <input
                                type="number"
                                min={1}
                                value={draft.price}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [product.id]: {
                                      ...draft,
                                      price: e.target.value,
                                    },
                                  }))
                                }
                                aria-label={`${product.name} price`}
                                className="h-8 w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-2 font-mono text-xs text-[var(--text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                              />
                            </label>

                            <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                              <span>Stock</span>
                              <input
                                type="number"
                                min={0}
                                value={draft.stock}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [product.id]: {
                                      ...draft,
                                      stock: e.target.value,
                                    },
                                  }))
                                }
                                aria-label={`${product.name} stock`}
                                className="h-8 w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-2 font-mono text-xs text-[var(--text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                              />
                            </label>

                            <select
                              value={draft.availability}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [product.id]: {
                                    ...draft,
                                    availability: e.target.value as 'In Stock' | 'Limited',
                                  },
                                }))
                              }
                              aria-label={`${product.name} availability`}
                              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-2.5 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                            >
                              <option value="In Stock">In Stock</option>
                              <option value="Limited">Limited</option>
                            </select>

                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => void handleSaveProduct(product.id)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer disabled:opacity-50"
                            >
                              {isSaved ? (
                                <>
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Saved</span>
                                </>
                              ) : (
                                <span>{isSaving ? 'Saving...' : 'Save'}</span>
                              )}
                            </button>

                            {confirmDeleteId === product.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={deletingProductId === product.id}
                                  onClick={() => void handleConfirmDelete(product.id)}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-rose-500 cursor-pointer disabled:opacity-50"
                                >
                                  {deletingProductId === product.id ? 'Removing...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="inline-flex h-8 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                aria-label={`Delete ${product.name}`}
                                title="Delete product"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control)] text-[var(--text-muted)] transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
