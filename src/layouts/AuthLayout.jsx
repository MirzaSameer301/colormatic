import { Link, Outlet } from 'react-router-dom';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { PageBackground } from '@/components/common';

export function AuthLayout() {
  const { storeInfo, logoUrl } = useStoreSettings();
  const storeName = storeInfo.name || 'ColorMatic';

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <PageBackground />
      <Link
        to={ROUTE_PATHS.HOME}
        className="mb-8 flex items-center gap-2.5 font-heading text-xl font-extrabold tracking-tight text-ink"
      >
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={`${storeName} logo`}
            className="h-9 w-9 rounded-control bg-white/80 object-contain p-0.5"
          />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-control bg-ink text-xs font-bold text-surface">
            CM
          </span>
        )}
        <span>{storeName}</span>
      </Link>
      <div className="w-full max-w-md">
        <Outlet />
      </div>
    </div>
  );
}
