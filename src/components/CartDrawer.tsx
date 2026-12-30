import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR } from '../shared/types.ts';

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    cartCount,
    cartSubtotal,
    cartSavings,
    cartTotal,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  if (!isCartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={() => setIsCartOpen(false)}
      />

      <aside className="animate-kb-drawer relative z-10 flex h-full w-full max-w-md flex-col bg-white dark:bg-[#0F172A] text-[#0A0A0B] dark:text-[#F1F5F9] shadow-2xl border-l border-[#E2E8F0] dark:border-[#1E293B]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-semibold">Shopping Cart</h2>
            <span className="text-sm text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              ({cartCount})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] hover:text-[#0A0A0B] dark:hover:text-white"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-10 w-10 text-[#94A3B8] mb-3 stroke-[1.5]" />
              <p className="font-display text-base font-semibold mb-1">
                Your cart is empty
              </p>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-xs mb-6">
                Browse KB MART products and add your favorites to place an order on WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="h-10 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {cart.map((item) => (
                <li key={item.productId} className="flex gap-4 py-4">
                  <a
                    href={`/products/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/products/${item.slug}`);
                    }}
                    className="h-20 w-20 shrink-0 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden bg-[#F8FAFC] dark:bg-[#1E293B]"
                  >
                    <ImageWithFallback src={item.imageUrl} alt={item.name} />
                  </a>

                  <div className="flex flex-1 flex-col min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={`/products/${item.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/products/${item.slug}`);
                        }}
                        className="text-sm font-semibold hover:text-[#2563EB] dark:hover:text-[#60A5FA] line-clamp-2"
                      >
                        {item.name}
                      </a>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        className="p-1.5 text-[#64748B] dark:text-[#94A3B8] hover:text-red-600 dark:hover:text-red-400 rounded"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-1 flex items-center gap-2 text-xs tabular-nums">
                      <span className="font-semibold">{formatINR(item.finalPrice)}</span>
                      {item.discountPercent > 0 && (
                        <span className="text-[#64748B] dark:text-[#94A3B8] line-through">
                          {formatINR(item.price)}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-[#E2E8F0] dark:border-[#334155]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                          className="h-8 w-8 flex items-center justify-center hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          className="h-8 w-8 flex items-center justify-center hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold tabular-nums">
                        {formatINR(item.finalPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] px-5 py-4 bg-[#F8FAFC] dark:bg-[#0B1220]">
            <div className="space-y-1.5 text-sm mb-4">
              <div className="flex justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {cartSavings > 0 && (
                <div className="flex justify-between text-[#1D4ED8] dark:text-[#60A5FA] font-medium">
                  <span>Discount savings</span>
                  <span className="tabular-nums">-{formatINR(cartSavings)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] text-base font-bold">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(cartTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="w-full h-11 rounded-lg bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Proceed to WhatsApp Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
