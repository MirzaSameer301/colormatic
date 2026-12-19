import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from '@/components/common';
import { AdminLayout } from '@/layouts/AdminLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import FoundationPreviewPage from '@/pages/FoundationPreviewPage';
import { ROUTE_PATHS } from '@/routes/routePaths';

const RoutePlaceholderPage = lazy(() => import('@/pages/RoutePlaceholderPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

function withSuspense(element) {
  return <Suspense fallback={<LoadingState fullScreen />}>{element}</Suspense>;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Customer Storefront */}
      <Route element={<CustomerLayout />}>
        <Route path={ROUTE_PATHS.HOME} element={<FoundationPreviewPage />} />
        <Route
          path={ROUTE_PATHS.PRODUCTS}
          element={withSuspense(
            <RoutePlaceholderPage title="Product Catalogue" phaseLabel="Phase 4" />
          )}
        />
        <Route
          path={ROUTE_PATHS.PRODUCT_DETAIL}
          element={withSuspense(
            <RoutePlaceholderPage title="Product Details" phaseLabel="Phase 4" />
          )}
        />
        <Route
          path={ROUTE_PATHS.CATEGORY}
          element={withSuspense(
            <RoutePlaceholderPage title="Category Catalogue" phaseLabel="Phase 4" />
          )}
        />
        <Route
          path={ROUTE_PATHS.CART}
          element={withSuspense(
            <RoutePlaceholderPage title="Shopping Cart" phaseLabel="Phase 5" noindex />
          )}
        />
        <Route
          path={ROUTE_PATHS.CHECKOUT}
          element={withSuspense(
            <RoutePlaceholderPage title="Checkout" phaseLabel="Phase 5" noindex />
          )}
        />
        <Route
          path={ROUTE_PATHS.ORDER_SUCCESS}
          element={withSuspense(
            <RoutePlaceholderPage title="Order Confirmation" phaseLabel="Phase 5" noindex />
          )}
        />
        <Route
          path={ROUTE_PATHS.ABOUT}
          element={withSuspense(
            <RoutePlaceholderPage title="About ColorMatic" phaseLabel="Phase 3" />
          )}
        />
        <Route
          path={ROUTE_PATHS.CONTACT}
          element={withSuspense(
            <RoutePlaceholderPage title="Contact Us" phaseLabel="Phase 3" />
          )}
        />
        <Route
          path={ROUTE_PATHS.FAQ}
          element={withSuspense(
            <RoutePlaceholderPage title="Frequently Asked Questions" phaseLabel="Phase 3" />
          )}
        />
        <Route
          path={ROUTE_PATHS.PRIVACY}
          element={withSuspense(
            <RoutePlaceholderPage title="Privacy Policy" phaseLabel="Phase 3" />
          )}
        />
        <Route
          path={ROUTE_PATHS.TERMS}
          element={withSuspense(
            <RoutePlaceholderPage title="Terms & Conditions" phaseLabel="Phase 3" />
          )}
        />
        <Route path="*" element={withSuspense(<NotFoundPage />)} />
      </Route>

      {/* Admin Authentication */}
      <Route element={<AuthLayout />}>
        <Route
          path={ROUTE_PATHS.ADMIN_LOGIN}
          element={withSuspense(
            <RoutePlaceholderPage title="Admin Login" phaseLabel="Phase 6" noindex />
          )}
        />
      </Route>

      {/* Admin Console (ProtectedRoute guard added in Phase 6) */}
      <Route path={ROUTE_PATHS.ADMIN_ROOT} element={<AdminLayout />}>
        <Route index element={<Navigate to={ROUTE_PATHS.ADMIN_DASHBOARD} replace />} />
        <Route
          path="dashboard"
          element={withSuspense(
            <RoutePlaceholderPage title="Analytics Dashboard" phaseLabel="Phase 8" noindex />
          )}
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
    </Routes>
  );
}
