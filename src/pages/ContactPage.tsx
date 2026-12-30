import { useState } from 'react';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { buildWhatsAppUrl } from '../shared/types.ts';

export function ContactPage() {
  const { settings, showToast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = [
      `Hello ${settings.storeName}!`,
      ``,
      `Name: ${name.trim()}`,
      phone.trim() ? `Mobile: ${phone.trim()}` : '',
      ``,
      message.trim(),
    ]
      .filter(Boolean)
      .join('\n');

    const url = buildWhatsAppUrl(settings.whatsappNumber, formatted);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    showToast('Opening your inquiry in WhatsApp.', 'success');
    setName('');
    setPhone('');
    setMessage('');
  };

  const directWaUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.storeName}! I would like assistance with an order.`,
  );

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-kb-fade">
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
          Customer Care
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0A0A0B] dark:text-white mb-2">
          Contact Us
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] dark:text-[#94A3B8]">
          Have a question about sizing, pricing, bulk orders, or delivery? Reach us directly on WhatsApp for the fastest response.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <MessageCircle className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#0A0A0B] dark:text-white">
                  WhatsApp Orders & Support
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] tabular-nums mt-0.5">
                  {settings.whatsappDisplay}
                </p>
                <a
                  href={directWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline mt-2"
                >
                  <span>Start a WhatsApp chat</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-4 border-t border-[#E2E8F0] dark:border-[#1F2937]">
              <Mail className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#0A0A0B] dark:text-white">Email</h2>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                  {settings.storeEmail}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-4 border-t border-[#E2E8F0] dark:border-[#1F2937]">
              <MapPin className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#0A0A0B] dark:text-white">Location</h2>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                  {settings.storeAddress}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-4 border-t border-[#E2E8F0] dark:border-[#1F2937]">
              <Clock className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#0A0A0B] dark:text-white">
                  Business Hours
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                  {settings.businessHours}
                </p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-xl border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 sm:p-8"
        >
          <h2 className="font-display text-xl font-bold text-[#0A0A0B] dark:text-white mb-1">
            Send a Message
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-6">
            Your message will open pre-filled in WhatsApp so we can reply right away.
          </p>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold mb-1">
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] px-3.5 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
              <div>
                <label htmlFor="contact-phone" className="block text-xs font-semibold mb-1">
                  Mobile Number
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] px-3.5 text-sm tabular-nums text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold mb-1">
                How can we help? *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask about a product, order status, or delivery area..."
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Send via WhatsApp</span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
