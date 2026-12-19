import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, ShoppingBag } from 'lucide-react';
import { CUSTOMER_NAV_LINKS, FOOTER_LINKS } from '@/config/navigation';
import { SITE_CONFIG } from '@/config/site';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { useUiStore } from '@/stores/useUiStore';
import { Drawer } from '@/components/ui';
import { cn } from '@/utils/cn';

/**
 * Customer storefront layout shell.
 * Full mega-navigation, live search, WhatsApp FAB, and rich footer are built in Phase 3.
 */
export function CustomerLayout() {
  const mobileMenuOpen = useUiStore((state) => state.mobileMenuOpen);
  const setMobileMenuOpen = useUiStore((state) => state.setMobileMenuOpen);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link
            to={ROUTE_PATHS.HOME}
            className="flex items-center gap-2.5 font-heading text-lg font-extrabold tracking-tight text-ink"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-control bg-ink text-xs font-bold text-surface">
              CM
            </span>
            <span>{SITE_CONFIG.name}</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
            {CUSTOMER_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'text-sm font-medium transition-colors',
                    isActive ? 'text-accent-hover' : 'text-muted hover:text-ink'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to={ROUTE_PATHS.CART}
              aria-label="Shopping cart"
              className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-border bg-surface text-ink transition-colors hover:bg-surface-muted"
            >
              <ShoppingBag className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-border bg-surface text-ink transition-colors hover:bg-surface-muted md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={SITE_CONFIG.name}
        side="right"
      >
        <nav aria-label="Mobile" className="flex flex-col gap-1">
          {CUSTOMER_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-accent-soft text-accent-hover'
                    : 'text-ink hover:bg-surface-muted'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </Drawer>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="container grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-heading text-lg font-extrabold text-ink">{SITE_CONFIG.name}</p>
            <p className="mt-2 max-w-xs text-sm text-muted">{SITE_CONFIG.tagline}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Shop</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.shop.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-sm text-ink transition-colors hover:text-accent-hover">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Company</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.company.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-sm text-ink transition-colors hover:text-accent-hover">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Legal</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.legal.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-sm text-ink transition-colors hover:text-accent-hover">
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
            <p>{SITE_CONFIG.city}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
