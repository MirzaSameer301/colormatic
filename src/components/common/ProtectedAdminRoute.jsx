import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingState } from '@/components/common/LoadingState';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { useAuthStore } from '@/stores/useAuthStore';

export function ProtectedAdminRoute() {
  const location = useLocation();
  const initialized = useAuthStore((state) => state.initialized);
  const initializing = useAuthStore((state) => state.initializing);
  const initialize = useAuthStore((state) => state.initialize);
  const isAdmin = useAuthStore((state) => state.isAdmin);

  useEffect(() => {
    if (!initialized && !initializing) {
      initialize();
    }
  }, [initialized, initializing, initialize]);

  if (!initialized || initializing) {
    return <LoadingState fullScreen label="Verifying administrator session…" />;
  }

  if (!useAuthStore.getState().session) {
    return <Navigate to={ROUTE_PATHS.ADMIN_LOGIN} replace state={{ from: location.pathname }} />;
  }

  if (!isAdmin()) {
    return <Navigate to={ROUTE_PATHS.ADMIN_UNAUTHORIZED} replace />;
  }

  return <Outlet />;
}
