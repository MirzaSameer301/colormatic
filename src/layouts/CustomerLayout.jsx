import { Outlet } from 'react-router-dom';
import { WhatsAppFab } from '@/components/common';
import { StoreFooter } from '@/components/layout/StoreFooter';
import { StoreHeader } from '@/components/layout/StoreHeader';
import { useCartStore } from '@/stores/useCartStore';

export function CustomerLayout() {
  const cartCount = useCartStore((state) => state.items.length);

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
