import { useEffect, useState } from 'react';
import { Package, Search, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { Product } from '../shared/types.ts';

export function ProductsPage() {
  const { categories, searchParams, navigate } = useStore();
  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [sort, setSort] = useState('newest');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSearchInput(searchParams.get('search') || '');
    setDebouncedSearch((searchParams.get('search') || '').trim());
  }, [searchParams]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 220);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory && selectedCategory !== 'all') {
      params.set('category', selectedCategory);
    }
    if (debouncedSearch) {
      params.set('search', debouncedSearch);
    }
    if (sort) {
      params.set('sort', sort);
    }

    fetch(`/api/products?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load products right now.');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setProducts(Array.isArray(data.products) ? data.products : []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, debouncedSearch, sort]);

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    const params = new URLSearchParams();
    if (slug !== 'all') params.set('category', slug);
    if (debouncedSearch) params.set('search', debouncedSearch);
    const qs = params.toString();
    window.history.replaceState({}, '', qs ? `/products?${qs}` : '/products');
  };

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-kb-fade">
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="mb-6">
          <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-1">
            Catalog
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-white">
            All Products
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            Search by product name, filter by category, and order directly on WhatsApp.
          </p>
        </div>

        {/* Search + Sort Bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search
              className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products by name or description..."
              aria-label="Search products"
              className="w-full h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] pl-10 pr-10 text-sm text-[#0A0A0B] dark:text-white placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0A0A0B] dark:hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] px-3.5 text-sm font-medium text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none sm:w-52"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        {/* Category Filter Tabs */}
        {categories.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter by category"
            className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b border-[#E2E8F0] dark:border-[#1F2937]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => handleCategoryChange('all')}
              className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-[#0A0A0B] dark:bg-[#2563EB] text-white'
                  : 'bg-[#F8FAFC] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0A0A0B] dark:hover:text-white border border-[#E2E8F0] dark:border-[#334155]'
              }`}
            >
              All Products
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategoryChange(cat.slug)}
                  className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#F8FAFC] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0A0A0B] dark:hover:text-white border border-[#E2E8F0] dark:border-[#334155]'
                  }`}
                >
                  {cat.name}
                  {typeof cat.productCount === 'number' && cat.productCount > 0 ? (
                    <span className="ml-1.5 opacity-75 tabular-nums">({cat.productCount})</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}

        {!loading && !error && (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-5 tabular-nums">
            Showing {products.length} {products.length === 1 ? 'product' : 'products'}
            {debouncedSearch ? ` matching "${debouncedSearch}"` : ''}
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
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
          <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-6 py-10 text-center">
            <p className="text-sm font-medium text-red-800 dark:text-red-300">{error}</p>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1220] px-6 py-16 text-center">
            <Package className="h-10 w-10 text-[#94A3B8] mx-auto mb-3 stroke-[1.5]" />
            <h2 className="font-display text-xl font-semibold text-[#0A0A0B] dark:text-white mb-2">
              {debouncedSearch || selectedCategory !== 'all'
                ? 'No matching products found'
                : 'No products published yet'}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto mb-6">
              {debouncedSearch || selectedCategory !== 'all'
                ? 'Try clearing your search or choosing a different category.'
                : 'Products added by the store owner will appear here automatically.'}
            </p>
            {(debouncedSearch || selectedCategory !== 'all') ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  handleCategoryChange('all');
                }}
                className="h-10 rounded-lg bg-[#0A0A0B] dark:bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="h-10 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
              >
                Ask Us on WhatsApp
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
