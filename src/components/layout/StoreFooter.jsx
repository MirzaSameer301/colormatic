import { Link } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { FOOTER_LINKS } from '@/config/navigation';
import { SITE_CONFIG } from '@/config/site';
import { getCategoryPath, ROUTE_PATHS } from '@/routes/routePaths';
import { buildWhatsAppUrl } from '@/utils/whatsapp';

const QUICK_CATEGORIES = [
  { label: 'Business Stationery', slug: 'business-stationery' },
  { label: 'Packaging & Labels', slug: 'packaging-labels' },
  { label: 'Apparel & Gifts', slug: 'apparel-gifts' },
  { label: 'Signage & Large Format', slug: 'signage-large-format' },
];

export function StoreFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Link
            to={ROUTE_PATHS.HOME}
            className="inline-flex items-center gap-2.5 font-heading text-lg font-extrabold tracking-tight text-ink"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-control bg-ink text-xs font-bold text-surface">
              CM
            </span>
            <span>{SITE_CONFIG.name}</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            Modern custom printing and corporate branding built for Pakistani businesses, creators,
            and growing teams — delivered nationwide with careful quality checks.
          </p>

          <div className="mt-5 space-y-2 text-sm text-muted">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>{SITE_CONFIG.city}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <a href={`mailto:${SITE_CONFIG.email}`} className="hover:text-ink">
                {SITE_CONFIG.email}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>{SITE_CONFIG.phoneDisplay}</span>
            </p>
          </div>

          <a
            href={buildWhatsAppUrl('Hello ColorMatic, I need help with a printing order.')}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-control border border-border-strong bg-canvas px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            <MessageCircle className="h-4 w-4 text-[#246A49]" aria-hidden="true" />
            Chat on WhatsApp
          </a>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Categories</h3>
          <ul className="mt-4 space-y-2.5">
            {QUICK_CATEGORIES.map((item) => (
              <li key={item.slug}>
                <Link
                  to={getCategoryPath(item.slug)}
                  className="text-sm text-ink transition-colors hover:text-accent-hover"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Company</h3>
          <ul className="mt-4 space-y-2.5">
            {FOOTER_LINKS.company.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="text-sm text-ink transition-colors hover:text-accent-hover"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to={ROUTE_PATHS.PRODUCTS}
                className="text-sm text-ink transition-colors hover:text-accent-hover"
              >
                All Products
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Policies</h3>
          <ul className="mt-4 space-y-2.5">
            {FOOTER_LINKS.legal.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="text-sm text-ink transition-colors hover:text-accent-hover"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-border py-5">
        <div className="container flex flex-col items-center justify-between gap-2 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} {SITE_CONFIG.name}. All rights reserved.</p>
          <p>Cash on Delivery &amp; Bank Transfer across Pakistan</p>
        </div>
      </div>
    </footer>
  );
}
