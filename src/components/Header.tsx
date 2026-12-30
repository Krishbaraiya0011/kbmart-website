import { useState } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Logo } from './Logo.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';
import { useStore } from '../context/StoreContext.tsx';

export function Header() {
  const { pathname, navigate, cartCount, setIsCartOpen, categories, settings } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('all');
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCategory !== 'all') params.set('category', searchCategory);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    const qs = params.toString();
    navigate(qs ? `/products?${qs}` : '/products');
    setMobileOpen(false);
  };

  const go = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* Main Marketplace Header Bar (Amazon-inspired Ink Black) */}
      <div className="bg-[#0A0A0B] dark:bg-[#050810] text-white border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 sm:gap-5 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-md shrink-0"
            aria-label="KB MART Home"
          >
            <Logo variant="light" size="sm" />
          </a>

          {/* Desktop Integrated Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-2xl items-stretch h-10 rounded-lg overflow-hidden bg-white dark:bg-[#151D2C] ring-1 ring-transparent focus-within:ring-2 focus-within:ring-[#3B82F6] transition-shadow"
            role="search"
          >
            <select
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              aria-label="Search category"
              className="hidden lg:block bg-[#F1F5F9] dark:bg-[#1E293B] text-[#0A0A0B] dark:text-[#E2E8F0] text-xs font-medium px-3 border-r border-[#CBD5E1] dark:border-[#334155] focus:outline-none max-w-[140px]"
            >
              <option value="all">All</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search KB MART for products..."
              aria-label="Search products"
              className="flex-1 min-w-0 bg-transparent px-3.5 text-sm text-[#0A0A0B] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none"
            />

            <button
              type="submit"
              aria-label="Search"
              className="inline-flex items-center justify-center px-4 bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors shrink-0"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {/* Right Controls: Theme Toggle, Orders, Cart */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle variant="header-dark" showLabel />

            <a
              href="/orders"
              onClick={(e) => {
                e.preventDefault();
                go('/orders');
              }}
              className="hidden sm:inline-flex h-10 items-center px-3 rounded-lg text-xs font-semibold text-white/90 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              My Orders
            </a>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              aria-label={`Open shopping cart with ${cartCount} items`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <span className="tabular-nums">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white md:hidden hover:bg-white/10"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <form
          onSubmit={handleSearch}
          className="md:hidden px-4 pb-3"
          role="search"
        >
          <div className="flex h-10 rounded-lg overflow-hidden bg-white dark:bg-[#151D2C]">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search KB MART..."
              aria-label="Search products"
              className="flex-1 min-w-0 bg-transparent px-3.5 text-sm text-[#0A0A0B] dark:text-white placeholder:text-[#64748B] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="px-3.5 bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>

      {/* Slim Marketplace Navigation & Category Strip */}
      <nav
        aria-label="Store categories and pages"
        className="hidden md:block bg-[#161E2E] dark:bg-[#0F172A] text-white/90 border-b border-white/10"
      >
        <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 text-xs font-medium">
          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                go('/');
              }}
              className={`whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors ${
                isActive('/') ? 'text-[#60A5FA] font-semibold' : ''
              }`}
            >
              Home
            </a>
            <a
              href="/products"
              onClick={(e) => {
                e.preventDefault();
                go('/products');
              }}
              className={`whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors ${
                pathname === '/products' ? 'text-[#60A5FA] font-semibold' : ''
              }`}
            >
              All Products
            </a>
            {categories.slice(0, 6).map((cat) => (
              <a
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.slug)}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(`/products?category=${encodeURIComponent(cat.slug)}`);
                }}
                className="whitespace-nowrap shrink-0 py-1 text-white/80 hover:text-white transition-colors"
              >
                {cat.name}
              </a>
            ))}
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                go('/about');
              }}
              className={`whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors ${
                isActive('/about') ? 'text-[#60A5FA] font-semibold' : ''
              }`}
            >
              About
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                go('/contact');
              }}
              className={`whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors ${
                isActive('/contact') ? 'text-[#60A5FA] font-semibold' : ''
              }`}
            >
              Contact
            </a>
          </div>

          <span className="hidden lg:inline whitespace-nowrap shrink-0 text-[11px] text-[#93C5FD]">
            WhatsApp Orders: <span className="tabular-nums font-semibold">{settings.whatsappDisplay}</span>
          </span>
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#161E2E] dark:bg-[#0F172A] text-white border-b border-white/10 px-4 py-3 space-y-1"
        >
          {[
            { label: 'Home', path: '/' },
            { label: 'All Products', path: '/products' },
            { label: 'My Orders', path: '/orders' },
            { label: 'About Us', path: '/about' },
            { label: 'Contact Us', path: '/contact' },
          ].map((link) => (
            <a
              key={link.path}
              href={link.path}
              onClick={(e) => {
                e.preventDefault();
                go(link.path);
              }}
              className={`flex h-10 items-center rounded-lg px-3 text-sm font-medium ${
                isActive(link.path)
                  ? 'bg-[#2563EB] text-white'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
