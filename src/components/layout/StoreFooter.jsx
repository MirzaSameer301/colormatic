import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { FOOTER_LINKS } from '@/config/navigation';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { getCategoryPath, ROUTE_PATHS } from '@/routes/routePaths';
import { GlassPanel } from '@/components/ui';

const QUICK_CATEGORIES = [
  { label: 'Business Stationery', slug: 'business-stationery' },
  { label: 'Packaging & Labels', slug: 'packaging-labels' },
  { label: 'Apparel & Gifts', slug: 'apparel-gifts' },
  { label: 'Signage & Large Format', slug: 'signage-large-format' },
];

export function StoreFooter() {
  const { storeInfo, logoUrl, socialEntries, buildWhatsAppLink } = useStoreSettings();
  const storeName = storeInfo.name || 'ColorMatic';
  const locationLine = [storeInfo.address, storeInfo.city].filter(Boolean).join(', ');
  const whatsappUrl = buildWhatsAppLink(
    `Hello ${storeName}, I need help with a printing order.`
  );

  return (
    <footer className="px-4 pb-4 pt-8">
      <GlassPanel variant="dark" className="relative mx-auto max-w-[1280px] overflow-hidden px-6 py-10 sm:px-10">
        <svg aria-hidden="true" viewBox="0 0 180 180" fill="none" className="pointer-events-none absolute bottom-[-3.5rem] right-[-2.5rem] h-44 w-44 text-cream opacity-25">
          <path d="M18 162C35 128 54 116 74 86C91 61 108 43 156 28M72 88C52 79 43 64 43 48M96 61C87 43 93 28 105 18M115 49C123 34 139 29 151 32" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link to={ROUTE_PATHS.HOME} className="inline-flex items-center gap-2.5 font-heading text-lg font-extrabold text-cream">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={`${storeName} logo`}
                  className="h-8 w-8 rounded-full bg-white object-contain p-0.5"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-xs font-bold text-ink">CM</span>
              )}
              <span>{storeName}</span>
            </Link>
            {storeInfo.tagline && (
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
                {storeInfo.tagline}
              </p>
            )}
            <div className="mt-5 space-y-2 text-sm text-white/80">
              {locationLine && (
                <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span>{locationLine}</span></p>
              )}
              {storeInfo.email && (
                <p className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0" /><a href={`mailto:${storeInfo.email}`} className="hover:underline">{storeInfo.email}</a></p>
              )}
              {storeInfo.phone && (
                <p className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" /><span>{storeInfo.phone}</span></p>
              )}
              {storeInfo.business_hours && (
                <p className="flex items-start gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0" /><span>{storeInfo.business_hours}</span></p>
              )}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {whatsappUrl && (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-xs font-bold text-white transition-colors hover:bg-white/10">
                  <MessageCircle className="h-4 w-4" />Chat on WhatsApp
                </a>
              )}
              {socialEntries.map((item) => (
                <a
                  key={item.key}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center rounded-full border border-white/20 px-3 text-xs font-medium text-white/85 transition-colors hover:bg-white/10"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Categories</h3>
            <ul className="mt-4 space-y-2.5">
              {QUICK_CATEGORIES.map((item) => (
                <li key={item.slug}><Link to={getCategoryPath(item.slug)} className="text-sm text-cream hover:underline">{item.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Company</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LINKS.company.map((item) => (
                <li key={item.to}><Link to={item.to} className="text-sm text-cream hover:underline">{item.label}</Link></li>
              ))}
              <li><Link to={ROUTE_PATHS.PRODUCTS} className="text-sm text-cream hover:underline">All Products</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Policies</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LINKS.legal.map((item) => (
                <li key={item.to}><Link to={item.to} className="text-sm text-cream hover:underline">{item.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="relative mt-10 border-t border-white/15 pt-5 text-xs text-white/70 sm:flex sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">Cash on Delivery &amp; Bank Transfer across Pakistan</p>
        </div>
      </GlassPanel>
    </footer>
  );
}
