import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from '@/components/common';
import { AdminLayout } from '@/layouts/AdminLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import HomePage from '@/pages/HomePage';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { ProtectedAdminRoute } from '@/components/common/ProtectedAdminRoute';

const ProductsPage = lazy(() => import('@/pages/ProductsPage'));
const ProductDetailPage = lazy(() => import('@/pages/ProductDetailPage'));
const CartPage = lazy(() => import('@/pages/CartPage'));
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'));
const OrderSuccessPage = lazy(() => import('@/pages/OrderSuccessPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const FaqPage = lazy(() => import('@/pages/FaqPage'));
const LegalPage = lazy(() => import('@/pages/LegalPage'));
const RoutePlaceholderPage = lazy(() => import('@/pages/RoutePlaceholderPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'));
const UnauthorizedPage = lazy(() => import('@/pages/admin/UnauthorizedPage'));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));

const PRIVACY_SECTIONS = [
  {
    heading: 'Information We Collect',
    body: 'When you place an order or request a quotation, ColorMatic collects contact details (name, phone, WhatsApp, email, city, and delivery address) and any artwork files you upload for printing.',
  },
  {
    heading: 'Private Artwork Storage',
    body: 'Uploaded print artwork is stored in a private, access-controlled bucket accessible solely to authorized production staff. We never publish or sell customer artwork.',
  },
  {
    heading: 'How We Use Your Information',
    body: 'Customer records are used exclusively to verify designs, process payments, fulfill printing and courier delivery, and send relevant order updates.',
  },
  {
    heading: 'Data Requests',
    body: 'You may request updates or removal of your contact details or completed artwork files by emailing hello@colormatic.pk or contacting us via WhatsApp.',
  },
];

const TERMS_SECTIONS = [
  {
    heading: 'Orders & Pricing',
    body: 'All prices are displayed in Pakistani Rupees (PKR). Fixed-price orders are revalidated server-side before acceptance. Custom products requiring a quotation are confirmed after written approval.',
  },
  {
    heading: 'Artwork Accuracy & Color Tolerance',
    body: 'Customers are responsible for ensuring spelling, resolution, and bleed margins on submitted designs. Minor color variations between backlit screens (RGB) and printed stock (CMYK) are normal.',
  },
  {
    heading: 'Payments',
    body: 'ColorMatic currently accepts Cash on Delivery and Direct Bank Transfer where configured. Production for bank-transfer orders begins after payment verification.',
  },
  {
    heading: 'Production & Delivery',
    body: 'Estimated turnaround times begin after final artwork approval and order confirmation. Custom printed items cannot be returned unless damaged or materially misprinted.',
  },
];

function withSuspense(element) {
  return <Suspense fallback={<LoadingState fullScreen />}>{element}</Suspense>;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Customer Storefront */}
      <Route element={<CustomerLayout />}>
        <Route path={ROUTE_PATHS.HOME} element={<HomePage />} />
        <Route path={ROUTE_PATHS.PRODUCTS} element={withSuspense(<ProductsPage />)} />
        <Route
          path={ROUTE_PATHS.PRODUCT_DETAIL}
          element={withSuspense(<ProductDetailPage />)}
        />
        <Route path={ROUTE_PATHS.CATEGORY} element={withSuspense(<ProductsPage />)} />
        <Route path={ROUTE_PATHS.CART} element={withSuspense(<CartPage />)} />
        <Route path={ROUTE_PATHS.CHECKOUT} element={withSuspense(<CheckoutPage />)} />
        <Route path={ROUTE_PATHS.ORDER_SUCCESS} element={withSuspense(<OrderSuccessPage />)} />
        <Route path={ROUTE_PATHS.ABOUT} element={withSuspense(<AboutPage />)} />
        <Route path={ROUTE_PATHS.CONTACT} element={withSuspense(<ContactPage />)} />
        <Route path={ROUTE_PATHS.FAQ} element={withSuspense(<FaqPage />)} />
        <Route
          path={ROUTE_PATHS.PRIVACY}
          element={withSuspense(
            <LegalPage
              title="Privacy Policy"
              canonicalPath={ROUTE_PATHS.PRIVACY}
              updatedAt="December 2026"
              sections={PRIVACY_SECTIONS}
            />
          )}
        />
        <Route
          path={ROUTE_PATHS.TERMS}
          element={withSuspense(
            <LegalPage
              title="Terms & Conditions"
              canonicalPath={ROUTE_PATHS.TERMS}
              updatedAt="December 2026"
              sections={TERMS_SECTIONS}
            />
          )}
        />
        <Route path="*" element={withSuspense(<NotFoundPage />)} />
      </Route>

      {/* Admin Authentication */}
      <Route element={<AuthLayout />}>
        <Route
          path={ROUTE_PATHS.ADMIN_LOGIN}
          element={withSuspense(<AdminLoginPage />)}
        />
        <Route
          path={ROUTE_PATHS.ADMIN_UNAUTHORIZED}
          element={withSuspense(<UnauthorizedPage />)}
        />
      </Route>

      {/* Admin Console */}
      <Route element={<ProtectedAdminRoute />}>
        <Route path={ROUTE_PATHS.ADMIN_ROOT} element={<AdminLayout />}>
        <Route index element={<Navigate to={ROUTE_PATHS.ADMIN_DASHBOARD} replace />} />
        <Route
          path="dashboard"
          element={withSuspense(<AdminDashboardPage />)}
        />
        <Route
          path="categories"
          element={withSuspense(
            <RoutePlaceholderPage title="Manage Categories" phaseLabel="Phase 7" noindex />
          )}
        />
        <Route
          path="products"
          element={withSuspense(
            <RoutePlaceholderPage title="Manage Products" phaseLabel="Phase 7" noindex />
          )}
        />
        <Route
          path="products/new"
          element={withSuspense(
            <RoutePlaceholderPage title="Add Product" phaseLabel="Phase 7" noindex />
          )}
        />
        <Route
          path="products/:id/edit"
          element={withSuspense(
            <RoutePlaceholderPage title="Edit Product" phaseLabel="Phase 7" noindex />
          )}
        />
        <Route
          path="orders"
          element={withSuspense(
            <RoutePlaceholderPage title="Orders" phaseLabel="Phase 7" noindex />
          )}
        />
        <Route
          path="orders/:id"
          element={withSuspense(
            <RoutePlaceholderPage title="Order Details" phaseLabel="Phase 7" noindex />
          )}
        />
        <Route
          path="quotations"
          element={withSuspense(
            <RoutePlaceholderPage title="Quotation Requests" phaseLabel="Phase 7" noindex />
          )}
        />
        <Route
          path="settings"
          element={withSuspense(
            <RoutePlaceholderPage title="Site Settings" phaseLabel="Phase 7" noindex />
          )}
        />
        </Route>
      </Route>
    </Routes>
  );
}
