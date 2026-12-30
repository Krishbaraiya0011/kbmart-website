import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, type Product } from '../shared/types.ts';

interface ProductDetailPageProps {
  slug: string;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const { navigate, addToCart, settings } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImageIdx(0);
    setQuantity(1);

    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (res.status === 404) throw new Error('This product is no longer available.');
        if (!res.ok) throw new Error('Could not load product details.');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setProduct(data.product ?? null);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load product.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-white dark:bg-[#111827] rounded-xl" />
          <div className="lg:col-span-5 h-96 bg-white dark:bg-[#111827] rounded-xl" />
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-10">
          <h1 className="font-display text-2xl font-bold text-[#0A0A0B] dark:text-white mb-2">
            Product not found
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-6">
            {error || 'The product you are looking for may have been removed or unpublished.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0A0A0B] dark:bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Products</span>
          </button>
        </div>
      </main>
    );
  }

  const inStock = product.stock > 0;
  const hasDiscount = product.discountPercent > 0;
  const savings = Math.max(0, product.price - product.finalPrice);
  const currentImage = product.images[activeImageIdx] ?? product.images[0] ?? '';

  const handleOrderNow = () => {
    if (!inStock) return;
    addToCart(product, quantity, false);
    navigate('/cart');
  };

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-kb-fade">
      <button
        type="button"
        onClick={() => navigate('/products')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0A0A0B] dark:hover:text-white mb-5"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to All Products</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/3] w-full rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] overflow-hidden bg-white dark:bg-[#111827]">
            <ImageWithFallback
              src={currentImage}
              alt={product.name}
              loading="eager"
              containerClassName="h-full w-full"
              className="h-full w-full object-contain bg-white dark:bg-[#111827]"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`aspect-square rounded-lg overflow-hidden border-2 bg-white dark:bg-[#111827] transition-colors ${
                    idx === activeImageIdx
                      ? 'border-[#2563EB]'
                      : 'border-[#E2E8F0] dark:border-[#1F2937] hover:border-[#94A3B8]'
                  }`}
                >
                  <ImageWithFallback src={img} alt={`${product.name} preview ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}

          {product.description && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6">
              <h2 className="font-display text-base font-bold text-[#0A0A0B] dark:text-white mb-2">
                About this product
              </h2>
              <p className="text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1] whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}
        </div>

        {/* Right: Sticky Amazon-Style Purchase Box */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] mb-2">
            <span>{product.categoryName || 'General'}</span>
            {product.sku && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">SKU: {product.sku}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span
              className={
                inStock
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-red-600 dark:text-red-400 font-semibold'
              }
            >
              {inStock ? `${product.stock} in stock` : 'Out of stock'}
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-white leading-tight mb-4">
            {product.name}
          </h1>

          {/* Price Block */}
          <div className="pb-5 mb-5 border-b border-[#E2E8F0] dark:border-[#1F2937]">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-[#0A0A0B] dark:text-white tabular-nums">
                {formatINR(product.finalPrice)}
              </span>
              {hasDiscount && (
                <span className="text-base font-semibold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                  -{product.discountPercent}% off
                </span>
              )}
            </div>
            {hasDiscount && (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
                MRP <span className="line-through">{formatINR(product.price)}</span> · You save{' '}
                <span className="font-semibold text-[#0A0A0B] dark:text-white">
                  {formatINR(savings)}
                </span>
              </p>
            )}
          </div>

          {inStock && (
            <div className="mb-5">
              <label className="block text-xs font-semibold text-[#0A0A0B] dark:text-white mb-2">
                Quantity
              </label>
              <div className="inline-flex items-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-11 w-11 flex items-center justify-center hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-12 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  className="h-11 w-11 flex items-center justify-center hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B] disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <span className="ml-3 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                Subtotal: {formatINR(product.finalPrice * quantity)}
              </span>
            </div>
          )}

          <div className="space-y-3 mb-6">
            <button
              type="button"
              disabled={!inStock}
              onClick={handleOrderNow}
              className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:bg-[#E2E8F0] dark:disabled:bg-[#1E293B] disabled:text-[#64748B] disabled:cursor-not-allowed"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{inStock ? 'Order on WhatsApp' : 'Currently Out of Stock'}</span>
            </button>

            <button
              type="button"
              disabled={!inStock}
              onClick={() => addToCart(product, quantity, true)}
              className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-lg border border-[#0A0A0B] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-sm font-semibold text-[#0A0A0B] dark:text-white transition-colors hover:bg-[#0A0A0B] hover:text-white dark:hover:bg-[#334155] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Add to Cart</span>
            </button>
          </div>

          <div className="space-y-2.5 pt-5 border-t border-[#E2E8F0] dark:border-[#1F2937] text-xs text-[#64748B] dark:text-[#94A3B8]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
              <span>{settings.deliveryNote}</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
              <span>
                {settings.freeDeliveryThreshold > 0
                  ? `Free delivery on orders above ${formatINR(settings.freeDeliveryThreshold)}.`
                  : 'Free delivery available on all orders.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
