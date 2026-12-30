import { ShoppingBag } from 'lucide-react';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, type Product } from '../shared/types.ts';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, addToCart } = useStore();
  const inStock = product.stock > 0;
  const lowStock = inStock && product.stock <= 5;
  const hasDiscount = product.discountPercent > 0;
  const savings = Math.max(0, product.price - product.finalPrice);

  const handleBuyNow = () => {
    if (!inStock) return;
    addToCart(product, 1, false);
    navigate('/cart');
  };

  return (
    <article className="group flex flex-col bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1F2937] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-[#BFDBFE] dark:hover:border-[#2563EB]/60">
      <a
        href={`/products/${product.slug}`}
        onClick={(e) => {
          e.preventDefault();
          navigate(`/products/${product.slug}`);
        }}
        className="block relative aspect-[4/3] w-full bg-[#F8FAFC] dark:bg-[#0F172A] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]"
      >
        <ImageWithFallback
          src={product.images[0]}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </a>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] mb-1.5 min-h-[16px]">
          <span className="truncate font-medium">{product.categoryName || 'General'}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              !inStock
                ? 'text-red-600 dark:text-red-400 font-semibold'
                : lowStock
                  ? 'text-amber-700 dark:text-amber-400 font-semibold'
                  : 'text-emerald-700 dark:text-emerald-400 font-medium'
            }
          >
            {!inStock ? 'Out of stock' : lowStock ? `Only ${product.stock} left` : 'In stock'}
          </span>
        </div>

        <a
          href={`/products/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/products/${product.slug}`);
          }}
          className="font-display text-[15px] font-semibold text-[#0A0A0B] dark:text-[#F8FAFC] leading-snug line-clamp-2 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors mb-2.5"
        >
          {product.name}
        </a>

        {/* Marketplace-style Price Row */}
        <div className="mb-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-display text-xl font-bold text-[#0A0A0B] dark:text-white tabular-nums leading-none">
              {formatINR(product.finalPrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                -{product.discountPercent}%
              </span>
            )}
          </div>
          {hasDiscount && (
            <p className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              MRP <span className="line-through">{formatINR(product.price)}</span> · Save {formatINR(savings)}
            </p>
          )}
        </div>

        {/* Dual Marketplace Actions: Add to Cart + Order Now */}
        <div className="mt-auto grid grid-cols-2 gap-2 pt-3 border-t border-[#F1F5F9] dark:border-[#1F2937]">
          <button
            type="button"
            disabled={!inStock}
            onClick={() => addToCart(product, 1, false)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] px-2 text-xs font-semibold text-[#0A0A0B] dark:text-[#F1F5F9] transition-colors hover:border-[#0A0A0B] dark:hover:border-[#60A5FA] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>

          <button
            type="button"
            disabled={!inStock}
            onClick={handleBuyNow}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#2563EB] px-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:bg-[#E2E8F0] dark:disabled:bg-[#1E293B] disabled:text-[#64748B] disabled:cursor-not-allowed whitespace-nowrap"
          >
            {inStock ? 'Buy Now' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
}
