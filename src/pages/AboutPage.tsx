import { ArrowRight, MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { useStore } from '../context/StoreContext.tsx';

const ABOUT_IMAGE = '/src/assets/images/kb_mart_about_studio_1798565032441.jpg';

export function AboutPage() {
  const { navigate, settings } = useStore();

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-kb-fade">
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 sm:p-10">
        <div className="max-w-3xl mb-10">
          <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
            About {settings.storeName}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0A0A0B] dark:text-white leading-tight text-balance mb-4">
            Straightforward online shopping built on personal trust.
          </h1>
          <p className="text-base leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
            {settings.storeName} makes buying quality everyday products simple for Indian families. Instead of confusing checkout screens or mandatory online prepayments, we keep everything transparent—real prices, live inventory, and direct confirmation over WhatsApp.
          </p>
        </div>

        <div className="rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2937] aspect-[16/9] mb-12">
          <ImageWithFallback
            src={ABOUT_IMAGE}
            alt="KB MART fulfillment studio and packaging shelves"
            loading="eager"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-12 border-b border-[#E2E8F0] dark:border-[#1F2937]">
          <div>
            <ShieldCheck className="h-6 w-6 text-[#2563EB] dark:text-[#60A5FA] mb-3" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#0A0A0B] dark:text-white mb-2">
              Transparent INR Pricing
            </h2>
            <p className="text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              Every discount, MRP comparison, and final order total is calculated accurately in Indian Rupees with no hidden fees.
            </p>
          </div>

          <div>
            <MessageCircle className="h-6 w-6 text-[#2563EB] dark:text-[#60A5FA] mb-3" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#0A0A0B] dark:text-white mb-2">
              Human WhatsApp Support
            </h2>
            <p className="text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              Ask questions, confirm stock, or coordinate delivery timing directly with our team on WhatsApp—no automated maze.
            </p>
          </div>

          <div>
            <Truck className="h-6 w-6 text-[#2563EB] dark:text-[#60A5FA] mb-3" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#0A0A0B] dark:text-white mb-2">
              Careful Dispatch
            </h2>
            <p className="text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              Every order is packed carefully and tracked through Pending, Confirmed, Packed, Shipped, and Delivered updates.
            </p>
          </div>
        </div>

        <div className="pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0A0A0B] dark:text-white mb-1">
              Ready to explore the store?
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              Browse our latest catalog or get in touch for product inquiries.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              <span>Browse Products</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] px-5 text-sm font-semibold text-[#0A0A0B] dark:text-white hover:border-[#0A0A0B] transition-colors"
            >
              <span>Contact Us</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
