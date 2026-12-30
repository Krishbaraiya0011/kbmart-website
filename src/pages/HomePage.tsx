import { useEffect, useState } from 'react';
import {
  ArrowRight,
  MessageCircle,
  Package,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, type Product } from '../shared/types.ts';

const HERO_IMAGE = '/src/assets/images/kb_mart_hero_banner_1798565032007.jpg';
const WHATSAPP_IMAGE = '/src/assets/images/kb_mart_whatsapp_care_1798565031696.jpg';

export function HomePage() {
  const { navigate, categories, settings } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/products?sort=newest')
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load products.');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setProducts(Array.isArray(data.products) ? data.products : []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load store catalog.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const featuredProducts = products.filter((p) => p.isFeatured);
  const dealProducts = products
    .filter((p) => p.discountPercent > 0)
    .sort((a, b) => b.discountPercent - a.discountPercent)
    .slice(0, 4);
  const showcaseProducts = (featuredProducts.length > 0 ? featuredProducts : products).slice(0, 8);

  return (
    <main className="pb-6">
      {/* 1. Full-Width Stylish Marketplace Hero Banner */}
      <section className="relative w-full overflow-hidden bg-[#0A0A0B]">
        <div className="absolute inset-0">
          <ImageWithFallback
            src={HERO_IMAGE}
            alt="Curated everyday essentials displayed on black and white plinths"
            loading="eager"
            containerClassName="h-full w-full"
            className="h-full w-full object-cover object-center opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0B]/92 via-[#0A0A0B]/70 to-[#0A0A0B]/20" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#F1F5F9] dark:from-[#090D16] to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-28 sm:pt-20 sm:pb-36">
          <div className="max-w-xl">
            <p className="text-xs sm:text-sm font-semibold text-[#60A5FA] mb-3 tracking-wide">
              KB MART · Everyday Marketplace
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] text-balance mb-4">
              Everything you need, ordered directly on WhatsApp.
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#E2E8F0] max-w-md mb-7">
              Clear INR pricing, live inventory updates, and simple ordering with no online payment required at checkout.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2563EB] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] shadow-md whitespace-nowrap"
              >
                <span>Shop Now</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="inline-flex h-11 items-center rounded-lg border border-white/30 bg-white/10 backdrop-blur-xs px-5 text-sm font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
              >
                Track Orders
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Amazon-Style Overlapping 4-Card Quick Action Grid */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-20 mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-left rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 shadow-sm hover:shadow-md hover:border-[#93C5FD] dark:hover:border-[#2563EB]/70 transition-all"
          >
            <Package className="h-6 w-6 text-[#2563EB] dark:text-[#60A5FA] mb-3" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0A0A0B] dark:text-white mb-1">
              Browse Full Catalog
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-3 tabular-nums">
              {products.length > 0
                ? `${products.length} live product${products.length === 1 ? '' : 's'} ready to order`
                : 'Fresh arrivals coming soon'}
            </p>
            <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] inline-flex items-center gap-1">
              Explore store <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-left rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 shadow-sm hover:shadow-md hover:border-[#93C5FD] dark:hover:border-[#2563EB]/70 transition-all"
          >
            <Tag className="h-6 w-6 text-[#2563EB] dark:text-[#60A5FA] mb-3" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0A0A0B] dark:text-white mb-1">
              Discounts & Offers
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-3 tabular-nums">
              {dealProducts.length > 0
                ? `Up to ${dealProducts[0].discountPercent}% off on live items`
                : 'Best direct INR pricing every day'}
            </p>
            <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] inline-flex items-center gap-1">
              View deals <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="text-left rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 shadow-sm hover:shadow-md hover:border-[#93C5FD] dark:hover:border-[#2563EB]/70 transition-all"
          >
            <MessageCircle className="h-6 w-6 text-[#2563EB] dark:text-[#60A5FA] mb-3" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0A0A0B] dark:text-white mb-1">
              WhatsApp Checkout
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-3 tabular-nums">
              No online payment · {settings.whatsappDisplay}
            </p>
            <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] inline-flex items-center gap-1">
              Chat with us <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 shadow-sm">
            <Truck className="h-6 w-6 text-[#2563EB] dark:text-[#60A5FA] mb-3" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0A0A0B] dark:text-white mb-1">
              Fast Delivery
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-3 tabular-nums">
              {settings.freeDeliveryThreshold > 0
                ? `Free shipping above ${formatINR(settings.freeDeliveryThreshold)}`
                : 'Free delivery available on orders'}
            </p>
            <span className="text-xs font-semibold text-[#0A0A0B] dark:text-[#CBD5E1] inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              Verified store
            </span>
          </div>
        </div>
      </section>

      {/* 3. Live Deals Section (only when discounted products exist) */}
      {dealProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-8">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A0A0B] dark:text-white">
                  Today&apos;s Deals
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Live discounts updated directly by KB MART
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="text-xs sm:text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1"
              >
                See all deals <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {dealProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Featured / All Live Products Marketplace Block */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-8">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0A0A0B] dark:text-white">
                {featuredProducts.length > 0 ? 'Featured Products' : 'Shop Latest Arrivals'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Real-time prices and stock straight from our database
              </p>
            </div>

            {products.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline self-start sm:self-auto"
              >
                <span>View all ({products.length})</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-5 border-b border-[#E2E8F0] dark:border-[#1F2937]">
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="h-8 px-3.5 rounded-lg bg-[#0A0A0B] dark:bg-[#2563EB] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/products?category=${encodeURIComponent(cat.slug)}`)}
                  className="h-8 px-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-[#0A0A0B] dark:text-[#E2E8F0] text-xs font-medium hover:border-[#2563EB] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#F1F5F9] dark:bg-[#1E293B]" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 w-20 bg-[#F1F5F9] dark:bg-[#1E293B] rounded" />
                    <div className="h-5 w-4/5 bg-[#F1F5F9] dark:bg-[#1E293B] rounded" />
                    <div className="h-9 w-full bg-[#F1F5F9] dark:bg-[#1E293B] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-6 py-8 text-center">
              <p className="text-sm font-medium text-red-800 dark:text-red-300">{error}</p>
            </div>
          ) : showcaseProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1220] px-6 py-14 text-center">
              <Package className="h-10 w-10 text-[#94A3B8] mx-auto mb-3 stroke-[1.5]" />
              <h3 className="font-display text-lg font-semibold text-[#0A0A0B] dark:text-white mb-1.5">
                New products are being added
              </h3>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto mb-5">
                Once products are published in the store, they will appear right here automatically.
              </p>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Contact Us on WhatsApp</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {showcaseProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. WhatsApp Ordering Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 min-h-[240px]">
              <ImageWithFallback
                src={WHATSAPP_IMAGE}
                alt="Prepared KB MART gift parcel beside smartphone and order invoice"
                containerClassName="h-full w-full"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
                Simple 3-Step Checkout
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-white text-balance mb-5">
                Order effortlessly with personal WhatsApp confirmation.
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-7">
                <div>
                  <span className="font-display text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    01.
                  </span>
                  <h3 className="text-sm font-semibold text-[#0A0A0B] dark:text-white mt-1">
                    Add to cart
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                    Select quantities across all your favorite items.
                  </p>
                </div>
                <div>
                  <span className="font-display text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    02.
                  </span>
                  <h3 className="text-sm font-semibold text-[#0A0A0B] dark:text-white mt-1">
                    Add address
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                    Enter your Indian delivery details. Zero online payment.
                  </p>
                </div>
                <div>
                  <span className="font-display text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    03.
                  </span>
                  <h3 className="text-sm font-semibold text-[#0A0A0B] dark:text-white mt-1">
                    Send on WhatsApp
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                    One tap sends your formatted bill to{' '}
                    <span className="tabular-nums font-medium text-[#0A0A0B] dark:text-white">
                      {settings.whatsappDisplay}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0A0A0B] dark:bg-[#2563EB] px-6 text-sm font-semibold text-white hover:bg-[#1D4ED8] dark:hover:bg-[#1D4ED8] transition-colors"
                >
                  <span>Start Shopping</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
