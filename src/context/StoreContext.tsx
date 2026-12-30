import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_STORE_SETTINGS,
  type CartItem,
  type Category,
  type Product,
  type StoreSettings,
} from '../shared/types.ts';

const CART_STORAGE_KEY = 'kb_mart_cart_v1';
const ORDER_REFS_KEY = 'kb_mart_order_refs_v1';
const THEME_STORAGE_KEY = 'kb_mart_theme_v1';

export type ThemeMode = 'light' | 'dark';

export interface SavedOrderRef {
  orderNumber: string;
  lookupToken: string;
  createdAt: string;
}

interface ToastMessage {
  id: number;
  text: string;
  type: 'info' | 'success' | 'error';
}

interface StoreContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  pathname: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  settings: StoreSettings;
  categories: Category[];
  refreshPublicMeta: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartTotal: number;
  cartSavings: number;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  savedOrderRefs: SavedOrderRef[];
  addSavedOrderRef: (ref: SavedOrderRef) => void;
  showToast: (text: string, type?: 'info' | 'success' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readCartFromStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readOrderRefsFromStorage(): SavedOrderRef[] {
  try {
    const raw = localStorage.getItem(ORDER_REFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
  } catch {
    // Ignore storage error
  }
  return 'light';
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => readInitialTheme());
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => readCartFromStorage());
  const [savedOrderRefs, setSavedOrderRefs] = useState<SavedOrderRef[]>(() =>
    readOrderRefsFromStorage(),
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const showToast = useCallback(
    (text: string, type: 'info' | 'success' | 'error' = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    [],
  );

  const navigate = useCallback((to: string) => {
    const targetUrl = new URL(to, window.location.origin);
    window.history.pushState({}, '', `${targetUrl.pathname}${targetUrl.search}`);
    setLocationState({
      pathname: targetUrl.pathname,
      search: targetUrl.search,
    });
    setIsCartOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshPublicMeta = useCallback(async () => {
    try {
      const [settingsRes, categoriesRes] = await Promise.all([
        fetch('/api/store/settings'),
        fetch('/api/categories'),
      ]);
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        if (data.settings) setSettings(data.settings);
      }
      if (categoriesRes.ok) {
        const data = await categoriesRes.json();
        if (Array.isArray(data.categories)) setCategories(data.categories);
      }
    } catch (err) {
      console.error('Failed to load store info:', err);
    }
  }, []);

  useEffect(() => {
    refreshPublicMeta();
  }, [refreshPublicMeta]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDER_REFS_KEY, JSON.stringify(savedOrderRefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedOrderRefs]);

  const addToCart = useCallback(
    (product: Product, quantity = 1, openDrawer = false) => {
      if (product.stock <= 0) {
        showToast('This product is currently out of stock.', 'error');
        return;
      }

      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((i) =>
            i.productId === product.id
              ? {
                  ...i,
                  quantity: nextQty,
                  price: product.price,
                  discountPercent: product.discountPercent,
                  finalPrice: product.finalPrice,
                  stock: product.stock,
                  imageUrl: product.images[0] ?? i.imageUrl,
                  name: product.name,
                }
              : i,
          );
        }

        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            discountPercent: product.discountPercent,
            finalPrice: product.finalPrice,
            stock: product.stock,
            quantity: Math.min(product.stock, Math.max(1, quantity)),
            imageUrl: product.images[0] ?? '',
            categoryName: product.categoryName,
          },
        ];
      });

      if (openDrawer) {
        setIsCartOpen(true);
      } else {
        showToast(`Added "${product.name}" to your cart.`, 'success');
      }
    },
    [showToast],
  );

  const updateCartQty = useCallback((productId: number, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, quantity: Math.min(Math.max(1, quantity), i.stock || 99) }
          : i,
      ),
    );
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const addSavedOrderRef = useCallback((ref: SavedOrderRef) => {
    setSavedOrderRefs((prev) => {
      const filtered = prev.filter((r) => r.orderNumber !== ref.orderNumber);
      return [ref, ...filtered].slice(0, 20);
    });
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );
  const cartSubtotal = useMemo(
    () => Math.round(cart.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100,
    [cart],
  );
  const cartTotal = useMemo(
    () =>
      Math.round(cart.reduce((sum, item) => sum + item.finalPrice * item.quantity, 0) * 100) / 100,
    [cart],
  );
  const cartSavings = Math.max(0, Math.round((cartSubtotal - cartTotal) * 100) / 100);
  const searchParams = useMemo(
    () => new URLSearchParams(locationState.search),
    [locationState.search],
  );

  return (
    <StoreContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        pathname: locationState.pathname,
        searchParams,
        navigate,
        settings,
        categories,
        refreshPublicMeta,
        cart,
        cartCount,
        cartSubtotal,
        cartTotal,
        cartSavings,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        savedOrderRefs,
        addSavedOrderRef,
        showToast,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`animate-kb-fade px-4 py-3 text-sm font-medium rounded-lg shadow-lg border ${
                toast.type === 'error'
                  ? 'bg-[#0A0A0B] text-white border-red-500/50 dark:bg-red-950 dark:border-red-500/50'
                  : toast.type === 'success'
                    ? 'bg-[#0A0A0B] text-white border-[#3B82F6]/60 dark:bg-[#1E293B] dark:border-[#3B82F6]/60'
                    : 'bg-white text-[#0A0A0B] border-[#E2E8F0] dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:border-[#334155]'
              }`}
            >
              {toast.text}
            </div>
          ))}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
