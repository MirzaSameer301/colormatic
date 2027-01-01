import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, MessageCircle, Search, ShoppingBag, X } from 'lucide-react';
import { CUSTOMER_NAV_LINKS } from '@/config/navigation';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { useUiStore } from '@/stores/useUiStore';
import { Drawer, GlassPanel } from '@/components/ui';
import { cn } from '@/utils/cn';

export function StoreHeader({ cartCount = 0 }) {
  const navigate = useNavigate();
  const { storeInfo, logoUrl, buildWhatsAppLink } = useStoreSettings();
  const mobileMenuOpen = useUiStore((state) => state.mobileMenuOpen);
  const setMobileMenuOpen = useUiStore((state) => state.setMobileMenuOpen);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const storeName = storeInfo.name || 'ColorMatic';
  const whatsappQuoteUrl = buildWhatsAppLink(
    `Hello ${storeName}, I would like to discuss a printing project.`
  );

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      navigate(`${ROUTE_PATHS.PRODUCTS}?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(ROUTE_PATHS.PRODUCTS);
    }
  };

  return (
    <header className="sticky top-0 z-40 px-4 pt-4">
      <GlassPanel
        variant="light"
        className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 rounded-full px-3 sm:px-4"
      >
        <Link
          to={ROUTE_PATHS.HOME}
          className={cn(
            'flex shrink-0 items-center gap-2.5 font-heading text-lg font-extrabold tracking-tight text-ink'
          )}
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={`${storeName} logo`}
              className="h-8 w-8 rounded-control bg-white/80 object-contain p-0.5"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-control bg-ink text-xs font-bold tracking-normal text-surface">
              CM
            </span>
          )}
          <span>{storeName}</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          {CUSTOMER_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-ink text-white' : 'text-ink hover:bg-surface-muted'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to={ROUTE_PATHS.CONTACT}
            className="hidden h-11 items-center rounded-full border border-ink/20 px-4 text-sm font-bold text-ink hover:bg-surface sm:inline-flex"
          >
            Contact
          </Link>
          {whatsappQuoteUrl && (
            <a
              href={whatsappQuoteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white transition-colors hover:bg-plum md:inline-flex"
            >
              <MessageCircle className="h-4 w-4 text-white" aria-hidden="true" />
              WhatsApp quote
            </a>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={searchOpen ? 'Close search bar' : 'Search products'}
            aria-expanded={searchOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-ink transition-colors hover:bg-surface-muted"
          >
            {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <Link
            to={ROUTE_PATHS.CART}
            aria-label={`Shopping cart${cartCount > 0 ? `, ${cartCount} items` : ''}`}
            className="relative inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-semibold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-ink transition-colors hover:bg-surface-muted lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
        </GlassPanel>

      {searchOpen && (
        <div className="mx-auto mt-2 max-w-[1280px] rounded-2xl border border-white/60 bg-surface/95 p-2 shadow-subtle backdrop-blur-md">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <label htmlFor="header-product-search" className="sr-only">
              Search printing products
            </label>
            <input
              id="header-product-search"
              type="search"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search apparel, mugs, wedding cards, packaging…"
              className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-canvas px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent-hover focus:outline-none"
            />
            <button
              type="submit"
              className="h-11 shrink-0 rounded-xl bg-ink px-4 text-sm font-medium text-surface transition-colors hover:bg-plum"
            >
              Search
            </button>
          </form>
        </div>
      )}

      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={storeName}
        side="right"
        variant="dark"
      >
        <form onSubmit={handleSearchSubmit} className="mb-5 flex gap-2">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products…"
            aria-label="Search products"
            className="h-10 flex-1 rounded-control border border-border bg-canvas px-3 text-sm text-ink placeholder:text-muted focus:border-accent-hover focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-ink text-surface"
            aria-label="Submit search"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        <nav aria-label="Mobile" className="flex flex-col gap-1">
          <NavLink
            to={ROUTE_PATHS.HOME}
            end
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-accent-soft text-accent-hover' : 'text-white hover:bg-white/15'
              )
            }
          >
            Home
          </NavLink>
          {CUSTOMER_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-accent-soft text-accent-hover' : 'text-white hover:bg-white/15'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to={ROUTE_PATHS.CONTACT}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-accent-soft text-accent-hover' : 'text-white hover:bg-white/15'
              )
            }
          >
            Contact
          </NavLink>
          <NavLink
            to={ROUTE_PATHS.CART}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-accent-soft text-accent-hover' : 'text-white hover:bg-white/15'
              )
            }
          >
            Cart {cartCount > 0 ? `(${cartCount})` : ''}
          </NavLink>
          {whatsappQuoteUrl && (
            <a
              href={whatsappQuoteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-cream px-4 text-sm font-bold text-ink transition-colors hover:bg-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp quote
            </a>
          )}
        </nav>
      </Drawer>
    </header>
  );
}
