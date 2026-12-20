import { Link, Outlet } from 'react-router-dom';
import { SITE_CONFIG } from '@/config/site';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { PageBackground } from '@/components/common';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <PageBackground />
      <Link
        to={ROUTE_PATHS.HOME}
        className="mb-8 flex items-center gap-2.5 font-heading text-xl font-extrabold tracking-tight text-ink"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-control bg-ink text-xs font-bold text-surface">
          CM
        </span>
        <span>{SITE_CONFIG.name}</span>
      </Link>
      <div className="w-full max-w-md">
        <Outlet />
      </div>
    </div>
  );
}
