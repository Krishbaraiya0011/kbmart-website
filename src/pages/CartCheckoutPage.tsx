import { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, type Order } from '../shared/types.ts';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export function CartCheckoutPage() {
  const {
    cart,
    cartSubtotal,
    cartSavings,
    cartTotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    navigate,
    addSavedOrderRef,
    showToast,
    settings,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Gujarat');
  const [pincode, setPincode] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (cart.length === 0) {
      setError('Your cart is empty. Please add a product first.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryAddress,
          city,
          state,
          pincode,
          notes,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not place order.');

      const order: Order = data.order;
      setPlacedOrder(order);
      if (data.lookupToken) {
        addSavedOrderRef({
          orderNumber: order.orderNumber,
          lookupToken: data.lookupToken,
          createdAt: order.createdAt,
        });
      }
      clearCart();

      if (order.whatsappUrl) {
        const anchor = document.createElement('a');
        anchor.href = order.whatsappUrl;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      }

      showToast('Order saved! Complete confirmation in WhatsApp.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!placedOrder?.whatsappMessage) return;
    try {
      await navigator.clipboard.writeText(placedOrder.whatsappMessage);
      showToast('Order message copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy automatically. Please open WhatsApp directly.', 'error');
    }
  };

  const inputCls =
    'w-full h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3.5 text-sm text-[#0A0A0B] dark:text-white placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20';

  if (placedOrder) {
    return (
      <main className="mx-auto max-w-2xl px-4 sm:px-6 py-12 sm:py-16 animate-kb-fade">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 sm:p-8 text-center">
          <CheckCircle2 className="h-12 w-12 text-[#2563EB] dark:text-[#60A5FA] mx-auto mb-4 stroke-[1.75]" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0A0B] dark:text-white mb-2">
            Order Ready on WhatsApp
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-6">
            Order{' '}
            <span className="font-semibold text-[#0A0A0B] dark:text-white tabular-nums">
              {placedOrder.orderNumber}
            </span>{' '}
            has been saved. Click below if WhatsApp didn&apos;t open automatically to message{' '}
            <span className="font-medium text-[#0A0A0B] dark:text-white tabular-nums">
              {settings.whatsappDisplay}
            </span>
            .
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8">
            {placedOrder.whatsappUrl && (
              <a
                href={placedOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Order on WhatsApp</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-5 text-sm font-semibold text-[#0A0A0B] dark:text-white hover:border-[#0A0A0B] transition-colors"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>Copy Message</span>
            </button>
          </div>

          <div className="text-left rounded-lg border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B1220] p-5 mb-6">
            <h2 className="text-sm font-semibold text-[#0A0A0B] dark:text-white mb-3">
              Order Summary
            </h2>
            <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] text-sm mb-3">
              {placedOrder.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-2">
                  <span>
                    {item.productName}{' '}
                    <span className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      × {item.quantity}
                    </span>
                  </span>
                  <span className="font-medium tabular-nums shrink-0">
                    {formatINR(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex justify-between pt-2 border-t border-[#E2E8F0] dark:border-[#1F2937] text-base font-bold">
              <span>Total Amount</span>
              <span className="tabular-nums">{formatINR(placedOrder.totalAmount)}</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-3">
              Delivering to: {placedOrder.customerName} · {placedOrder.customerPhone} ·{' '}
              {placedOrder.deliveryAddress}, {placedOrder.city}, {placedOrder.state} -{' '}
              {placedOrder.pincode}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4 text-sm font-semibold">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
            >
              View My Orders
            </button>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-[#0A0A0B] dark:text-white hover:text-[#2563EB]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-kb-fade">
      <div className="mb-6">
        <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-1">Checkout</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-white">
          Shopping Cart & Order Details
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          No online payment required. Place your order directly on WhatsApp.
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-6 py-16 text-center">
          <ShoppingBag className="h-10 w-10 text-[#94A3B8] mx-auto mb-3 stroke-[1.5]" />
          <h2 className="font-display text-xl font-semibold text-[#0A0A0B] dark:text-white mb-2">
            Your shopping cart is empty
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto mb-6">
            Add products to your cart to proceed with WhatsApp ordering.
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="h-11 rounded-lg bg-[#2563EB] px-6 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
          >
            Explore Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0A0A0B] dark:text-white">
                  Cart Items ({cart.reduce((s, i) => s + i.quantity, 0)})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                >
                  Add more items
                </button>
              </div>

              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
                {cart.map((item) => (
                  <li key={item.productId} className="p-5 flex gap-4 sm:gap-5">
                    <a
                      href={`/products/${item.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/products/${item.slug}`);
                      }}
                      className="h-24 w-24 shrink-0 rounded-lg border border-[#E2E8F0] dark:border-[#1F2937] overflow-hidden bg-[#F8FAFC] dark:bg-[#1E293B]"
                    >
                      <ImageWithFallback src={item.imageUrl} alt={item.name} />
                    </a>

                    <div className="flex flex-1 flex-col min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-0.5">
                            {item.categoryName || 'General'}
                          </p>
                          <a
                            href={`/products/${item.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/products/${item.slug}`);
                            }}
                            className="font-display text-base font-semibold text-[#0A0A0B] dark:text-white hover:text-[#2563EB] dark:hover:text-[#60A5FA]"
                          >
                            {item.name}
                          </a>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          className="p-2 text-[#64748B] dark:text-[#94A3B8] hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-1 flex items-center gap-2 text-xs tabular-nums">
                        <span className="font-semibold text-[#0A0A0B] dark:text-white">
                          {formatINR(item.finalPrice)} each
                        </span>
                        {item.discountPercent > 0 && (
                          <>
                            <span className="text-[#64748B] dark:text-[#94A3B8] line-through">
                              {formatINR(item.price)}
                            </span>
                            <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-semibold">
                              {item.discountPercent}% off
                            </span>
                          </>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-lg border border-[#CBD5E1] dark:border-[#334155]">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                            className="h-9 w-9 flex items-center justify-center hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-9 text-center text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                            disabled={item.quantity >= item.stock}
                            className="h-9 w-9 flex items-center justify-center hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="font-display text-base font-bold text-[#0A0A0B] dark:text-white tabular-nums">
                          {formatINR(item.finalPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <form
            onSubmit={handlePlaceOrder}
            className="lg:col-span-5 lg:sticky lg:top-28 rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6"
          >
            <h2 className="font-display text-lg font-bold text-[#0A0A0B] dark:text-white mb-1">
              Delivery Information
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-5">
              Included in your formatted WhatsApp order message.
            </p>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-semibold mb-1">
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Rahul Patel"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-semibold mb-1">
                  Mobile Number (WhatsApp) *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="checkout-address" className="block text-xs font-semibold mb-1">
                  Full Delivery Address *
                </label>
                <textarea
                  id="checkout-address"
                  rows={2}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House / Flat no., Building, Street, Landmark"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#0A0A0B] dark:text-white placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="checkout-city" className="block text-xs font-semibold mb-1">
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ahmedabad"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="checkout-pincode" className="block text-xs font-semibold mb-1">
                    PIN Code *
                  </label>
                  <input
                    id="checkout-pincode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="380001"
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="checkout-state" className="block text-xs font-semibold mb-1">
                  State *
                </label>
                <select
                  id="checkout-state"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className={inputCls}
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="checkout-notes" className="block text-xs font-semibold mb-1">
                  Delivery Note (optional)
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred time or special instructions"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#1F2937] space-y-2 text-sm">
              <div className="flex justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {cartSavings > 0 && (
                <div className="flex justify-between text-[#1D4ED8] dark:text-[#60A5FA] font-medium">
                  <span>Discount Savings</span>
                  <span className="tabular-nums">-{formatINR(cartSavings)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span>Payment Mode</span>
                <span className="font-medium text-[#0A0A0B] dark:text-white">No online payment</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E2E8F0] dark:border-[#1F2937] text-lg font-bold">
                <span>Total Amount</span>
                <span className="tabular-nums">{formatINR(cartTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full h-12 inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Preparing Order...' : 'Order on WhatsApp'}</span>
            </button>

            <p className="mt-3 text-center text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Opens WhatsApp to <span className="tabular-nums">{settings.whatsappDisplay}</span> with all items in one message.
            </p>
          </form>
        </div>
      )}
    </main>
  );
}
