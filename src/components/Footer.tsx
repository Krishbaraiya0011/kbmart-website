import { ChevronUp, Mail, MapPin, MessageCircle } from 'lucide-react';
import { Logo } from './Logo.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { buildWhatsAppUrl } from '../shared/types.ts';

export function Footer() {
  const { navigate, settings } = useStore();
  const year = new Date().getFullYear();

  const waSupportUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello KB MART! I have a question about a product or order.',
  );

  const linkClick = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="mt-16 text-white">
      {/* Amazon-style Back to Top Strip */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="w-full h-11 bg-[#161E2E] dark:bg-[#1E293B] hover:bg-[#1E293B] dark:hover:bg-[#334155] text-xs font-semibold text-white/90 inline-flex items-center justify-center gap-1.5 transition-colors border-t border-white/10"
      >
        <ChevronUp className="h-4 w-4" aria-hidden="true" />
        <span>Back to top</span>
      </button>

      {/* Main Footer Body */}
      <div className="bg-[#0A0A0B] dark:bg-[#050810]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-1">
              <a href="/" onClick={linkClick('/')} className="inline-block mb-4">
                <Logo variant="light" />
              </a>
              <p className="text-sm leading-relaxed text-[#CBD5E1] max-w-xs">
                Modern everyday shopping designed for Indian households. Browse live
                stock and place orders straight on WhatsApp with zero hassle.
              </p>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-white mb-4">
                Shop
              </h3>
              <ul className="space-y-2.5 text-sm text-[#CBD5E1]">
                <li>
                  <a href="/" onClick={linkClick('/')} className="hover:text-white transition-colors">
                    Home
                  </a>
                </li>
                <li>
                  <a href="/products" onClick={linkClick('/products')} className="hover:text-white transition-colors">
                    All Products
                  </a>
                </li>
                <li>
                  <a href="/cart" onClick={linkClick('/cart')} className="hover:text-white transition-colors">
                    Shopping Cart
                  </a>
                </li>
                <li>
                  <a href="/orders" onClick={linkClick('/orders')} className="hover:text-white transition-colors">
                    My Orders
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-white mb-4">
                Information
              </h3>
              <ul className="space-y-2.5 text-sm text-[#CBD5E1]">
                <li>
                  <a href="/about" onClick={linkClick('/about')} className="hover:text-white transition-colors">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="/contact" onClick={linkClick('/contact')} className="hover:text-white transition-colors">
                    Contact Us
                  </a>
                </li>
                <li>
                  <span className="text-[#94A3B8]">{settings.businessHours}</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-white mb-4">
                Order & Support
              </h3>
              <ul className="space-y-3 text-sm text-[#CBD5E1]">
                <li>
                  <a
                    href={waSupportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-white hover:text-[#60A5FA] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
                    <span className="tabular-nums">{settings.whatsappDisplay}</span>
                  </a>
                </li>
                <li className="inline-flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
                  <span>{settings.storeEmail}</span>
                </li>
                <li className="inline-flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-[#94A3B8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{settings.storeAddress}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
            <p>© {year} {settings.storeName}. All rights reserved.</p>
            <a
              href="/admin"
              onClick={linkClick('/admin')}
              className="text-[#64748B] hover:text-[#CBD5E1] transition-colors"
            >
              Store Manager
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
