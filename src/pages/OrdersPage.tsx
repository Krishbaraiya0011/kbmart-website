import { useEffect, useState } from 'react';
import { ExternalLink, MessageCircle, Package, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatDateIN, formatINR, type Order } from '../shared/types.ts';

const TRACK_STEPS = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

export function OrdersPage() {
  const { savedOrderRefs, navigate } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [lookupOrderNo, setLookupOrderNo] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let active = true;
    if (savedOrderRefs.length === 0) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch('/api/orders/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        references: savedOrderRefs.map((r) => ({
          orderNumber: r.orderNumber,
          lookupToken: r.lookupToken,
        })),
      }),
    })
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data) => {
        if (!active) return;
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      })
      .catch(() => {
        if (!active) return;
        setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [savedOrderRefs]);

  const handleManualLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    if (!lookupOrderNo.trim() || lookupPhone.replace(/\D/g, '').length < 10) {
      setLookupError('Enter your Order ID and 10-digit mobile number.');
      return;
    }
    setSearching(true);
    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: lookupOrderNo.trim(),
          customerPhone: lookupPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lookup failed.');
      const found: Order[] = Array.isArray(data.orders) ? data.orders : [];
      if (found.length === 0) {
        setLookupError('No order matched that Order ID and mobile number.');
      } else {
        setOrders((prev) => {
          const existingIds = new Set(prev.map((o) => o.id));
          return [...found.filter((o) => !existingIds.has(o.id)), ...prev];
        });
        setLookupOrderNo('');
        setLookupPhone('');
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to find order.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-kb-fade">
      <div className="mb-6">
        <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-1">
          Order Tracking
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-white">
          My Orders
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          View your recent orders placed from this device or track any order with your Order ID and mobile number.
        </p>
      </div>

      <form
        onSubmit={handleManualLookup}
        className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 mb-8"
      >
        <h2 className="text-sm font-semibold text-[#0A0A0B] dark:text-white mb-3">
          Find an Order
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={lookupOrderNo}
            onChange={(e) => setLookupOrderNo(e.target.value)}
            placeholder="Order ID (e.g., KBM-2026-12345)"
            aria-label="Order ID"
            className="sm:col-span-5 h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] px-3.5 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none"
          />
          <input
            type="tel"
            value={lookupPhone}
            onChange={(e) => setLookupPhone(e.target.value)}
            placeholder="10-digit mobile number"
            aria-label="Mobile number"
            className="sm:col-span-4 h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] px-3.5 text-sm tabular-nums text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="sm:col-span-3 h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A0A0B] dark:bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{searching ? 'Checking...' : 'Track Order'}</span>
          </button>
        </div>
        {lookupError && (
          <p className="mt-2.5 text-xs font-medium text-red-600 dark:text-red-400">
            {lookupError}
          </p>
        )}
      </form>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] animate-pulse"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-6 py-16 text-center">
          <Package className="h-10 w-10 text-[#94A3B8] mx-auto mb-3 stroke-[1.5]" />
          <h2 className="font-display text-lg font-semibold text-[#0A0A0B] dark:text-white mb-1">
            No orders found on this device
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto mb-6">
            Orders you place on KB MART appear here automatically, or use the lookup form above with your Order ID.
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
        <div className="space-y-5">
          {orders.map((order) => {
            const stepIndex = TRACK_STEPS.indexOf(order.status);
            const isCancelled = order.status === 'Cancelled';

            return (
              <article
                key={order.id}
                className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 sm:p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-[#1F2937]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                      <span className="font-semibold text-[#0A0A0B] dark:text-white tabular-nums">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateIN(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          isCancelled
                            ? 'text-red-600 dark:text-red-400'
                            : order.status === 'Delivered'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-[#1D4ED8] dark:text-[#60A5FA]'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
                      {order.customerName} · {order.city}, {order.state} - {order.pincode}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-display text-xl font-bold text-[#0A0A0B] dark:text-white tabular-nums">
                      {formatINR(order.totalAmount)}
                    </span>
                    {order.whatsappUrl && (
                      <a
                        href={order.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 text-xs font-semibold text-[#0A0A0B] dark:text-white hover:border-[#2563EB] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>WhatsApp</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {!isCancelled && (
                  <div className="py-5 border-b border-[#E2E8F0] dark:border-[#1F2937]">
                    <div className="grid grid-cols-5 gap-2">
                      {TRACK_STEPS.map((label, idx) => {
                        const completed = stepIndex >= idx;
                        return (
                          <div key={label} className="flex flex-col items-start">
                            <div
                              className={`h-1.5 w-full rounded-full mb-2 ${
                                completed ? 'bg-[#2563EB]' : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                              }`}
                            />
                            <span
                              className={`text-[11px] sm:text-xs font-medium ${
                                completed
                                  ? 'text-[#0A0A0B] dark:text-white'
                                  : 'text-[#94A3B8] dark:text-[#64748B]'
                              }`}
                            >
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <ul className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937] pt-2 text-sm">
                  {order.items.map((item) => (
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
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
