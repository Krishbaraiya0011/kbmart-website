import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { ImageWithFallback } from '../../components/ImageWithFallback.tsx';
import { Logo } from '../../components/Logo.tsx';
import { ThemeToggle } from '../../components/ThemeToggle.tsx';
import { useStore } from '../../context/StoreContext.tsx';
import { signInWithGoogle } from '../../lib/firebase.ts';
import {
  DEFAULT_STORE_SETTINGS,
  ORDER_STATUSES,
  buildWhatsAppUrl,
  formatDateIN,
  formatINR,
  type AdminStats,
  type AdminUser,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
  type StoreSettings,
} from '../../shared/types.ts';
import { ProductFormModal } from './ProductFormModal.tsx';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'settings';

export function AdminApp() {
  const { navigate, refreshPublicMeta, showToast } = useStore();

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  const [authName, setAuthName] = useState('Store Admin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loadingData, setLoadingData] = useState(false);

  const [productSearch, setProductSearch] = useState('');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<number | null>(null);

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);

  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<number | null>(null);

  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setNeedsSetup(Boolean(data.needsSetup));
      })
      .catch(() => {
        if (!active) return;
        setNeedsSetup(false);
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (authToken) headers.set('Authorization', `Bearer ${authToken}`);
      if (typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(input, { ...init, headers });
      if (res.status === 401) {
        setAuthToken(null);
        setAdminUser(null);
      }
      return res;
    },
    [authToken],
  );

  const loadDashboardData = useCallback(async () => {
    if (!authToken) return;
    setLoadingData(true);
    try {
      const [statsRes, prodRes, catRes, ordRes, setRes] = await Promise.all([
        authFetch('/api/admin/stats'),
        authFetch('/api/admin/products'),
        authFetch('/api/admin/categories'),
        authFetch('/api/admin/orders'),
        authFetch('/api/admin/settings'),
      ]);

      if (statsRes.ok) setStats((await statsRes.json()).stats);
      if (prodRes.ok) {
        const d = await prodRes.json();
        setProducts(Array.isArray(d.products) ? d.products : []);
      }
      if (catRes.ok) {
        const d = await catRes.json();
        setCategories(Array.isArray(d.categories) ? d.categories : []);
      }
      if (ordRes.ok) {
        const d = await ordRes.json();
        setOrders(Array.isArray(d.orders) ? d.orders : []);
      }
      if (setRes.ok) {
        const d = await setRes.json();
        if (d.settings) setSettings(d.settings);
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
      showToast('Could not load dashboard data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [authToken, authFetch, showToast]);

  useEffect(() => {
    if (authToken) loadDashboardData();
  }, [authToken, loadDashboardData]);

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const body = needsSetup
        ? { name: authName.trim(), email: authEmail.trim(), password: authPassword }
        : { email: authEmail.trim(), password: authPassword };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');

      setAuthToken(data.token);
      setAdminUser(data.admin);
      setNeedsSetup(false);
      setAuthPassword('');
      showToast('Signed in to KB MART Admin.', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const cred = await signInWithGoogle();
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/admin/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Google sign-in denied.');
      setAuthToken(data.token);
      setAdminUser(data.admin);
      setNeedsSetup(false);
      showToast('Signed in with Google.', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in could not be completed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (authToken) await authFetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // Ignore error
    }
    setAuthToken(null);
    setAdminUser(null);
    setProducts([]);
    setOrders([]);
    setStats(null);
  };

  const handleToggleProduct = async (product: Product, field: 'isPublished' | 'isFeatured') => {
    const res = await authFetch(`/api/admin/products/${product.id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ field, value: !product[field] }),
    });
    if (res.ok) {
      showToast(
        field === 'isPublished'
          ? !product.isPublished
            ? 'Product published to store.'
            : 'Product hidden from store.'
          : !product.isFeatured
            ? 'Added to Featured section.'
            : 'Removed from Featured section.',
        'success',
      );
      await loadDashboardData();
      await refreshPublicMeta();
    } else {
      showToast('Could not update product status.', 'error');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    const res = await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setConfirmDeleteProductId(null);
      showToast('Product deleted.', 'success');
      await loadDashboardData();
      await refreshPublicMeta();
    } else {
      showToast('Could not delete product.', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const endpoint = editingCatId ? `/api/admin/categories/${editingCatId}` : '/api/admin/categories';
    const method = editingCatId ? 'PUT' : 'POST';
    const res = await authFetch(endpoint, {
      method,
      body: JSON.stringify({ name: catName.trim(), description: catDesc.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not save category.', 'error');
      return;
    }
    setCatName('');
    setCatDesc('');
    setEditingCatId(null);
    showToast(editingCatId ? 'Category updated.' : 'Category created.', 'success');
    await loadDashboardData();
    await refreshPublicMeta();
  };

  const handleDeleteCategory = async (id: number) => {
    const res = await authFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Category deleted.', 'success');
      await loadDashboardData();
      await refreshPublicMeta();
    } else {
      showToast('Could not delete category.', 'error');
    }
  };

  const handleOrderStatusChange = async (orderId: number, status: OrderStatus) => {
    const res = await authFetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Order marked as ${status}.`, 'success');
      await loadDashboardData();
    } else {
      showToast('Could not update order status.', 'error');
    }
  };

  const handleDeleteOrder = async (orderId: number) => {
    const res = await authFetch(`/api/admin/orders/${orderId}`, { method: 'DELETE' });
    if (res.ok) {
      setConfirmDeleteOrderId(null);
      showToast('Order removed.', 'success');
      await loadDashboardData();
    } else {
      showToast('Could not remove order.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings.');
      setSettings(data.settings);
      await refreshPublicMeta();
      showToast('Store settings saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const inputCls =
    'w-full h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3.5 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20';

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] dark:bg-[#090D16] flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!authToken || !adminUser) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] dark:bg-[#090D16] flex flex-col items-center justify-center px-4 py-12 relative">
        <div className="absolute top-4 right-4">
          <ThemeToggle variant="surface" showLabel />
        </div>
        <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-7 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <Logo size="sm" />
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin</span>
            </span>
          </div>

          <h1 className="font-display text-2xl font-bold text-[#0A0A0B] dark:text-white mb-1">
            {needsSetup ? 'Create Owner Account' : 'Admin Sign In'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-6">
            {needsSetup
              ? 'First-time setup: create your private email and password to lock and manage KB MART.'
              : 'Sign in to manage products, categories, pricing, and customer orders.'}
          </p>

          {authError && (
            <div className="mb-4 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <form onSubmit={handlePasswordAuth} className="space-y-4">
            {needsSetup && (
              <div>
                <label htmlFor="admin-name" className="block text-xs font-semibold mb-1">
                  Your Name
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className={inputCls}
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold mb-1">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold mb-1">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={needsSetup ? 8 : 1}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter your password'}
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full h-11 rounded-lg bg-[#0A0A0B] dark:bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
            >
              {authSubmitting
                ? 'Please wait...'
                : needsSetup
                  ? 'Create Admin Account'
                  : 'Sign In'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-[#94A3B8]">
            <span className="h-px flex-1 bg-[#E2E8F0] dark:bg-[#1F2937]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#E2E8F0] dark:bg-[#1F2937]" />
          </div>

          <button
            type="button"
            disabled={authSubmitting}
            onClick={handleGoogleLogin}
            className="w-full h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-sm font-semibold text-[#0A0A0B] dark:text-white hover:border-[#2563EB] transition-colors disabled:opacity-60"
          >
            Continue with Google
          </button>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#1F2937] text-center">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0A0A0B] dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.categoryName ?? '').toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q)
    );
  });

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F1F5F9] dark:bg-[#090D16] text-[#0A0A0B] dark:text-[#F1F5F9] flex flex-col lg:flex-row">
      <aside className="bg-[#0A0A0B] dark:bg-[#050810] text-white lg:w-64 lg:min-h-screen flex flex-col shrink-0 border-r border-white/10">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <Logo variant="light" size="sm" />
          <span className="text-[11px] font-medium text-[#94A3B8]">Admin</span>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto px-3 py-3 lg:flex-1 no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 h-10 px-3 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block px-4 py-4 border-t border-white/10 space-y-2">
          <div className="px-2 pb-2">
            <p className="text-xs font-semibold text-white truncate">{adminUser.name}</p>
            <p className="text-[11px] text-[#94A3B8] truncate">{adminUser.email}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2 h-9 px-2.5 rounded-lg text-xs font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Live Store</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 h-9 px-2.5 rounded-lg text-xs font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white dark:bg-[#111827] border-b border-[#E2E8F0] dark:border-[#1F2937] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <h1 className="font-display text-xl font-bold capitalize">{activeTab}</h1>
          <div className="flex items-center gap-2">
            <ThemeToggle variant="surface" />
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Product</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="lg:hidden inline-flex h-10 items-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 text-xs font-semibold"
            >
              Sign Out
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-8 flex-1">
          {loadingData && !stats ? (
            <div className="py-12 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
              Loading dashboard...
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5">
                      <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Published Products
                      </p>
                      <p className="font-display text-3xl font-bold tabular-nums">
                        {stats?.publishedProducts ?? 0}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
                        {stats?.totalProducts ?? 0} total · {stats?.outOfStockProducts ?? 0} out of stock
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5">
                      <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Categories
                      </p>
                      <p className="font-display text-3xl font-bold tabular-nums">
                        {stats?.totalCategories ?? 0}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                        Active product groups
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5">
                      <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Total Orders
                      </p>
                      <p className="font-display text-3xl font-bold tabular-nums">
                        {stats?.totalOrders ?? 0}
                      </p>
                      <p className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] font-medium mt-1 tabular-nums">
                        {stats?.pendingOrders ?? 0} pending confirmation
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5">
                      <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Order Value
                      </p>
                      <p className="font-display text-3xl font-bold tabular-nums">
                        {formatINR(stats?.totalRevenue ?? 0)}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                        Excluding cancelled orders
                      </p>
                    </div>
                  </div>

                  {products.length === 0 && (
                    <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-lg font-bold mb-1">
                          Add your first product to launch KB MART
                        </h2>
                        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                          Any product you add and publish appears on the customer website immediately.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(null);
                          setProductModalOpen(true);
                        }}
                        className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add First Product</span>
                      </button>
                    </div>
                  )}

                  <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between">
                      <h2 className="font-display text-base font-bold">Recent Orders</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                      >
                        View all orders
                      </button>
                    </div>
                    {orders.length === 0 ? (
                      <div className="px-5 py-10 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
                        No customer orders yet. Orders placed via WhatsApp checkout will appear here automatically.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-left text-xs text-[#64748B] dark:text-[#94A3B8]">
                            <tr>
                              <th className="px-5 py-3 font-medium">Order ID</th>
                              <th className="px-5 py-3 font-medium">Customer</th>
                              <th className="px-5 py-3 font-medium">Amount</th>
                              <th className="px-5 py-3 font-medium">Status</th>
                              <th className="px-5 py-3 font-medium">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
                            {orders.slice(0, 5).map((o) => (
                              <tr key={o.id}>
                                <td className="px-5 py-3 font-semibold tabular-nums">
                                  {o.orderNumber}
                                </td>
                                <td className="px-5 py-3 text-[#475569] dark:text-[#CBD5E1]">
                                  {o.customerName} · {o.customerPhone}
                                </td>
                                <td className="px-5 py-3 font-semibold tabular-nums">
                                  {formatINR(o.totalAmount)}
                                </td>
                                <td className="px-5 py-3 font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                                  {o.status}
                                </td>
                                <td className="px-5 py-3 text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                                  {formatDateIN(o.createdAt)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'products' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <div className="relative w-full sm:max-w-sm">
                      <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Search products..."
                        className="w-full h-10 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#111827] pl-10 pr-3 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {filteredProducts.length} product(s)
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
                    {filteredProducts.length === 0 ? (
                      <div className="px-6 py-16 text-center">
                        <Package className="h-9 w-9 text-[#94A3B8] mx-auto mb-3 stroke-[1.5]" />
                        <p className="font-display text-base font-semibold mb-1">No products yet</p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          Click &ldquo;Add Product&rdquo; to upload photos, set INR pricing, and publish to your store.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-left text-xs text-[#64748B] dark:text-[#94A3B8]">
                            <tr>
                              <th className="px-5 py-3 font-medium">Product</th>
                              <th className="px-5 py-3 font-medium">Category</th>
                              <th className="px-5 py-3 font-medium">Price</th>
                              <th className="px-5 py-3 font-medium">Stock</th>
                              <th className="px-5 py-3 font-medium">Status</th>
                              <th className="px-5 py-3 font-medium text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
                            {filteredProducts.map((product) => (
                              <tr key={product.id} className="hover:bg-[#F8FAFC]/60 dark:hover:bg-[#1E293B]/40">
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 rounded-lg border border-[#E2E8F0] dark:border-[#334155] overflow-hidden shrink-0">
                                      <ImageWithFallback src={product.images[0]} alt={product.name} />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-semibold truncate max-w-[220px]">
                                        {product.name}
                                      </p>
                                      {product.sku && (
                                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                                          SKU: {product.sku}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="px-5 py-3 text-[#475569] dark:text-[#CBD5E1] whitespace-nowrap">
                                  {product.categoryName || 'Uncategorized'}
                                </td>
                                <td className="px-5 py-3 tabular-nums whitespace-nowrap">
                                  <span className="font-semibold">{formatINR(product.finalPrice)}</span>
                                  {product.discountPercent > 0 && (
                                    <span className="block text-[11px] text-[#1D4ED8] dark:text-[#60A5FA]">
                                      {product.discountPercent}% off ({formatINR(product.price)})
                                    </span>
                                  )}
                                </td>
                                <td className="px-5 py-3 tabular-nums whitespace-nowrap">
                                  <span className={product.stock <= 0 ? 'text-red-600 dark:text-red-400 font-semibold' : ''}>
                                    {product.stock}
                                  </span>
                                </td>
                                <td className="px-5 py-3 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleProduct(product, 'isPublished')}
                                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                      product.isPublished
                                        ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                                        : 'text-[#64748B] dark:text-[#94A3B8]'
                                    }`}
                                  >
                                    {product.isPublished ? (
                                      <>
                                        <Eye className="h-3.5 w-3.5" />
                                        <span>Published</span>
                                      </>
                                    ) : (
                                      <>
                                        <EyeOff className="h-3.5 w-3.5" />
                                        <span>Hidden</span>
                                      </>
                                    )}
                                  </button>
                                </td>
                                <td className="px-5 py-3 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingProduct(product);
                                        setProductModalOpen(true);
                                      }}
                                      className="h-8 px-2.5 rounded-lg text-xs font-medium hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B] inline-flex items-center gap-1"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                      <span>Edit</span>
                                    </button>
                                    {confirmDeleteProductId === product.id ? (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteProduct(product.id)}
                                          className="h-8 px-2.5 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteProductId(null)}
                                          className="h-8 px-2 rounded-lg text-xs text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteProductId(product.id)}
                                        className="h-8 px-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                                        aria-label={`Delete ${product.name}`}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'categories' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSaveCategory}
                    className="lg:col-span-5 rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 space-y-4"
                  >
                    <h2 className="font-display text-base font-bold">
                      {editingCatId ? 'Edit Category' : 'Add Category'}
                    </h2>
                    <div>
                      <label htmlFor="cat-name" className="block text-xs font-semibold mb-1">
                        Category Name *
                      </label>
                      <input
                        id="cat-name"
                        type="text"
                        required
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        placeholder="e.g., Electronics, Home Decor, Apparel"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="cat-desc" className="block text-xs font-semibold mb-1">
                        Short Description (optional)
                      </label>
                      <textarea
                        id="cat-desc"
                        rows={2}
                        value={catDesc}
                        onChange={(e) => setCatDesc(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3.5 py-2 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="h-10 px-5 rounded-lg bg-[#2563EB] text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        {editingCatId ? 'Update Category' : 'Create Category'}
                      </button>
                      {editingCatId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(null);
                            setCatName('');
                            setCatDesc('');
                          }}
                          className="h-10 px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1F2937]">
                      <h2 className="font-display text-base font-bold">
                        All Categories ({categories.length})
                      </h2>
                    </div>
                    {categories.length === 0 ? (
                      <div className="px-5 py-12 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
                        No categories created yet.
                      </div>
                    ) : (
                      <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
                        {categories.map((cat) => (
                          <li key={cat.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold">{cat.name}</p>
                              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                                {cat.productCount ?? 0} product(s)
                                {cat.description ? ` · ${cat.description}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCatId(cat.id);
                                  setCatName(cat.name);
                                  setCatDesc(cat.description);
                                }}
                                className="h-8 px-2.5 rounded-lg text-xs font-medium hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat.id)}
                                className="h-8 px-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                                aria-label={`Delete ${cat.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'orders' && (
                <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
                  {orders.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                      <ShoppingCart className="h-9 w-9 text-[#94A3B8] mx-auto mb-3 stroke-[1.5]" />
                      <p className="font-display text-base font-semibold mb-1">No orders yet</p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        When customers click &ldquo;Order on WhatsApp&rdquo;, their order is saved here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
                      {orders.map((order) => {
                        const isExpanded = expandedOrderId === order.id;
                        const customerWaUrl = buildWhatsAppUrl(
                          `91${order.customerPhone.replace(/\D/g, '').slice(-10)}`,
                          `Hello ${order.customerName}, regarding your KB MART order ${order.orderNumber} (Total ${formatINR(order.totalAmount)}): your order status is currently *${order.status}*.`,
                        );

                        return (
                          <div key={order.id} className="p-5">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                                  <span className="font-bold text-[#0A0A0B] dark:text-white tabular-nums">
                                    {order.orderNumber}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{formatDateIN(order.createdAt)}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {order.items.reduce((s, i) => s + i.quantity, 0)} item(s)
                                  </span>
                                </div>
                                <p className="text-sm font-semibold">
                                  {order.customerName}{' '}
                                  <span className="font-normal text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                                    ({order.customerPhone})
                                  </span>
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-3">
                                <span className="font-display text-lg font-bold tabular-nums">
                                  {formatINR(order.totalAmount)}
                                </span>

                                <select
                                  value={order.status}
                                  onChange={(e) =>
                                    handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                                  }
                                  aria-label={`Status for order ${order.orderNumber}`}
                                  className="h-9 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-2.5 text-xs font-semibold focus:border-[#2563EB] focus:outline-none"
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>

                                <a
                                  href={customerWaUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 text-xs font-semibold hover:border-[#2563EB] hover:text-[#2563EB] dark:hover:text-[#60A5FA]"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  <span>Message</span>
                                </a>

                                <button
                                  type="button"
                                  onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] px-3 text-xs font-semibold"
                                >
                                  <span>Details</span>
                                  {isExpanded ? (
                                    <ChevronUp className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-[#1F2937] grid grid-cols-1 md:grid-cols-12 gap-5 text-sm">
                                <div className="md:col-span-5 space-y-1 text-[#475569] dark:text-[#CBD5E1]">
                                  <p className="text-xs font-semibold text-[#0A0A0B] dark:text-white mb-1">
                                    Delivery Address
                                  </p>
                                  <p>{order.deliveryAddress}</p>
                                  <p>
                                    {order.city}, {order.state} -{' '}
                                    <span className="tabular-nums">{order.pincode}</span>
                                  </p>
                                  {order.notes && (
                                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] pt-1">
                                      Note: {order.notes}
                                    </p>
                                  )}
                                  <div className="pt-3">
                                    {confirmDeleteOrderId === order.id ? (
                                      <div className="inline-flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteOrder(order.id)}
                                          className="h-8 px-3 rounded-lg bg-red-600 text-xs font-semibold text-white"
                                        >
                                          Delete Order
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteOrderId(null)}
                                          className="h-8 px-2 text-xs text-[#64748B]"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteOrderId(order.id)}
                                        className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                                      >
                                        Remove order record
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div className="md:col-span-7">
                                  <p className="text-xs font-semibold text-[#0A0A0B] dark:text-white mb-2">
                                    Ordered Products
                                  </p>
                                  <ul className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
                                    {order.items.map((item) => (
                                      <li key={item.id} className="flex justify-between py-2">
                                        <span>
                                          {item.productName}{' '}
                                          <span className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                                            × {item.quantity} ({formatINR(item.finalUnitPrice)})
                                          </span>
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                          {formatINR(item.lineTotal)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <form
                  onSubmit={handleSaveSettings}
                  className="max-w-2xl rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 space-y-5"
                >
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      Store & WhatsApp Configuration
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Update the WhatsApp number and contact info shown across KB MART.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="set-wa-num" className="block text-xs font-semibold mb-1">
                        WhatsApp Number (digits with country code)
                      </label>
                      <input
                        id="set-wa-num"
                        type="text"
                        value={settings.whatsappNumber}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            whatsappNumber: e.target.value.replace(/\D/g, ''),
                          }))
                        }
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="set-wa-disp" className="block text-xs font-semibold mb-1">
                        Display WhatsApp Number
                      </label>
                      <input
                        id="set-wa-disp"
                        type="text"
                        value={settings.whatsappDisplay}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, whatsappDisplay: e.target.value }))
                        }
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="set-email" className="block text-xs font-semibold mb-1">
                        Support Email
                      </label>
                      <input
                        id="set-email"
                        type="email"
                        value={settings.storeEmail}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, storeEmail: e.target.value }))
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="set-threshold" className="block text-xs font-semibold mb-1">
                        Free Delivery Threshold (₹)
                      </label>
                      <input
                        id="set-threshold"
                        type="number"
                        min="0"
                        value={settings.freeDeliveryThreshold}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            freeDeliveryThreshold: Number(e.target.value) || 0,
                          }))
                        }
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="set-address" className="block text-xs font-semibold mb-1">
                      Store Address / Region
                    </label>
                    <input
                      id="set-address"
                      type="text"
                      value={settings.storeAddress}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, storeAddress: e.target.value }))
                      }
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label htmlFor="set-hours" className="block text-xs font-semibold mb-1">
                      Business Hours
                    </label>
                    <input
                      id="set-hours"
                      type="text"
                      value={settings.businessHours}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, businessHours: e.target.value }))
                      }
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label htmlFor="set-note" className="block text-xs font-semibold mb-1">
                      Checkout Delivery Note
                    </label>
                    <textarea
                      id="set-note"
                      rows={2}
                      value={settings.deliveryNote}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, deliveryNote: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3.5 py-2 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="h-11 px-6 rounded-lg bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    {savingSettings ? 'Saving...' : 'Save Store Settings'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {productModalOpen && (
        <ProductFormModal
          product={editingProduct}
          categories={categories}
          authToken={authToken}
          onClose={() => {
            setProductModalOpen(false);
            setEditingProduct(null);
          }}
          onCategoryCreated={(newCat) => {
            setCategories((prev) => [...prev, newCat]);
            refreshPublicMeta();
          }}
          onSaved={async () => {
            setProductModalOpen(false);
            setEditingProduct(null);
            showToast(editingProduct ? 'Product updated.' : 'Product added.', 'success');
            await loadDashboardData();
            await refreshPublicMeta();
          }}
        />
      )}
    </div>
  );
}
