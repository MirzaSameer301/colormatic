import { BrowserRouter } from 'react-router-dom';
import { LazyMotion, domMax } from 'framer-motion';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'sonner';
import { ErrorBoundary, ScrollToTop } from '@/components/common';
import { AppRoutes } from '@/routes/AppRoutes';

export default function App() {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <BrowserRouter>
          <LazyMotion features={domMax} strict>
            <ScrollToTop />
            <AppRoutes />
            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                className: 'font-sans text-sm',
              }}
            />
          </LazyMotion>
        </BrowserRouter>
      </HelmetProvider>
    </ErrorBoundary>
  );
}
