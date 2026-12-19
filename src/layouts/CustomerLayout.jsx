import { Outlet } from 'react-router-dom';
import { WhatsAppFab } from '@/components/common';
import { StoreFooter } from '@/components/layout/StoreFooter';
import { StoreHeader } from '@/components/layout/StoreHeader';

/**
 * Customer storefront layout shell.
 * Cart count badge is wired to useCartStore in Phase 5.
 */
export function CustomerLayout({ cartCount = 0 }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <StoreHeader cartCount={cartCount} />
      <main className="flex-1">
        <Outlet />
      </main>
      <StoreFooter />
      <WhatsAppFab />
    </div>
  );
}
