import { useEffect, useState } from 'react';
import { AnimatePresence, m, useScroll, useSpring } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';
import { PageBackground, WhatsAppFab } from '@/components/common';
import { StoreFooter } from '@/components/layout/StoreFooter';
import { StoreHeader } from '@/components/layout/StoreHeader';
import { useCartStore } from '@/stores/useCartStore';

export function CustomerLayout() {
  const cartCount = useCartStore((state) => state.items.length);
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 30 });

  useEffect(() => {
    setVisible(true);
  }, []);

  return (
    <div className="relative isolate flex min-h-screen flex-col text-ink">
      <PageBackground />
      <StoreHeader cartCount={cartCount} />
      <m.div
        aria-hidden="true"
        style={{ scaleX: progress }}
        className="fixed left-0 right-0 top-0 z-[60] h-0.5 origin-left bg-accent"
      />
      <main className="flex-1 pb-20">
        <AnimatePresence mode="wait">
          {visible && (
            <m.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.28 }}
            >
              <Outlet />
            </m.div>
          )}
        </AnimatePresence>
      </main>
      <StoreFooter />
      <WhatsAppFab />
    </div>
  );
}
