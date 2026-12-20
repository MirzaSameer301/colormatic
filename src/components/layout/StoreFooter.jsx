import { Link } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { FOOTER_LINKS } from '@/config/navigation';
import { SITE_CONFIG } from '@/config/site';
import { getCategoryPath, ROUTE_PATHS } from '@/routes/routePaths';
import { buildWhatsAppUrl } from '@/utils/whatsapp';
import { GlassPanel } from '@/components/ui';

const QUICK_CATEGORIES = [
  { label: 'Business Stationery', slug: 'business-stationery' },
  { label: 'Packaging & Labels', slug: 'packaging-labels' },
  { label: 'Apparel & Gifts', slug: 'apparel-gifts' },
  { label: 'Signage & Large Format', slug: 'signage-large-format' },
];

export function StoreFooter() {
  return (
    <footer className="px-4 pb-4 pt-8">
      <GlassPanel variant="dark" className="relative mx-auto max-w-[1280px] overflow-hidden px-6 py-10 sm:px-10">
        <svg aria-hidden="true" viewBox="0 0 180 180" fill="none" className="pointer-events-none absolute bottom-[-3.5rem] right-[-2.5rem] h-44 w-44 text-cream/25">
          <path d="M18 162C35 128 54 116 74 86C91 61 108 43 156 28M72 88C52 79 43 64 43 48M96 61C87 43 93 28 105 18M115 49C123 34 139 29 151 32" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link to={ROUTE_PATHS.HOME} className="inline-flex items-center gap-2.5 font-heading text-lg font-extrabold text-cream">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-xs font-bold text-ink">CM</span>
              <span>{SITE_CONFIG.name}</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream/80">
              Modern custom printing and corporate branding built for Pakistani businesses, creators, and growing teams.
            </p>
            <div className="mt-5 space-y-2 text-sm text-cream/80">
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4" />{SITE_CONFIG.city}</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4" /><a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a></p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{SITE_CONFIG.phoneDisplay}</p>
            </div>
            <a href={buildWhatsAppUrl('Hello ColorMatic, I need help with a printing order.')} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-cream/20 px-4 text-xs font-bold text-cream">
              <MessageCircle className="h-4 w-4" />Chat on WhatsApp
            </a>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-cream/70">Categories</h3>
            <ul className="mt-4 space-y-2.5">
              {QUICK_CATEGORIES.map((item) => (
                <li key={item.slug}><Link to={getCategoryPath(item.slug)} className="text-sm text-cream">{item.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-cream/70">Company</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LINKS.company.map((item) => (
                <li key={item.to}><Link to={item.to} className="text-sm text-cream">{item.label}</Link></li>
              ))}
              <li><Link to={ROUTE_PATHS.PRODUCTS} className="text-sm text-cream">All Products</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-cream/70">Policies</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LINKS.legal.map((item) => (
                <li key={item.to}><Link to={item.to} className="text-sm text-cream">{item.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="relative mt-10 border-t border-cream/15 pt-5 text-xs text-cream/70 sm:flex sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {SITE_CONFIG.name}. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">Cash on Delivery &amp; Bank Transfer across Pakistan</p>
        </div>
      </GlassPanel>
    </footer>
  );
}
