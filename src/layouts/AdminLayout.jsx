import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  FolderTree,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  LogOut,
} from 'lucide-react';
import { ADMIN_NAV_LINKS } from '@/config/navigation';
import { SITE_CONFIG } from '@/config/site';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { useUiStore } from '@/stores/useUiStore';
import { Drawer } from '@/components/ui';
import { cn } from '@/utils/cn';
import { useAuthStore } from '@/stores/useAuthStore';
import { getAwaitingConfirmationCount, subscribeToAdminOrders } from '@/services/adminService';
import { toast } from 'sonner';
import { PageBackground } from '@/components/common';

const ICON_MAP = {
  LayoutDashboard,
  FolderTree,
  Package,
  ShoppingBag,
  FileText,
  Settings,
};

function SidebarLinks({ onNavigate, onLogout, profile, awaitingCount }) {
  return (
    <div className="flex h-full flex-col">
    <nav aria-label="Admin navigation" className="flex flex-col gap-1">
      {ADMIN_NAV_LINKS.map((item) => {
        const Icon = ICON_MAP[item.icon] || LayoutDashboard;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-accent-soft text-accent-hover'
                  : 'text-muted hover:bg-surface-muted hover:text-ink'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">{item.label}</span>
            {item.to === ROUTE_PATHS.ADMIN_ORDERS && awaitingCount > 0 && (
              <span className="rounded-full bg-danger px-2 py-0.5 text-[11px] font-bold text-white">
                {awaitingCount}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
      {onLogout && (
        <div className="mt-auto border-t border-border pt-4">
          <p className="mb-2 truncate px-3 text-xs font-semibold text-ink">{profile?.full_name || 'Administrator'}</p>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-control px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Admin console layout shell.
 * Authentication guard, live profile display, and logout action are connected in Phase 6.
 */
export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const profile = useAuthStore((state) => state.profile);
  const signOut = useAuthStore((state) => state.signOut);
  const adminSidebarOpen = useUiStore((state) => state.adminSidebarOpen);
  const setAdminSidebarOpen = useUiStore((state) => state.setAdminSidebarOpen);
  const [awaitingCount, setAwaitingCount] = useState(0);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const count = await getAwaitingConfirmationCount();
        if (active) setAwaitingCount(count);
      } catch {
        // Polling remains the fallback if the initial count fails.
      }
    };

    refresh();
    const poll = window.setInterval(refresh, 30000);
    const channel = subscribeToAdminOrders((payload) => {
      if (payload.eventType === 'INSERT') {
        toast.info(`New order received: ${payload.new?.order_number || 'New order'}`);
      }
      refresh();
    });

    return () => {
      active = false;
      window.clearInterval(poll);
      channel?.unsubscribe?.();
    };
  }, []);

  const breadcrumbs = useMemo(() => {
    const segment = location.pathname.split('/').filter(Boolean).at(-1) || 'dashboard';
    const label = segment === 'dashboard'
      ? 'Dashboard'
      : segment === 'new'
        ? 'New Product'
        : segment.charAt(0).toUpperCase() + segment.slice(1);
    return ['Admin', label];
  }, [location.pathname]);

  const handleLogout = async () => {
    await signOut();
    navigate(ROUTE_PATHS.ADMIN_LOGIN, { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <PageBackground />
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-control bg-ink text-xs font-bold text-surface">
            CM
          </span>
          <div className="leading-tight">
            <p className="font-heading text-sm font-extrabold text-ink">{SITE_CONFIG.name}</p>
            <p className="text-[11px] font-medium text-muted">Admin Console</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <SidebarLinks awaitingCount={awaitingCount} />
        </div>
        <div className="border-t border-border p-4">
          <div className="mb-3 rounded-control border border-border bg-canvas px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-ink">{profile?.full_name || 'Administrator'}</p>
            <p className="mt-0.5 truncate text-[11px] text-muted">Active administrator</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mb-2 flex w-full items-center gap-2 rounded-control px-3 py-2 text-xs font-medium text-danger hover:bg-danger-soft"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
          <Link
            to={ROUTE_PATHS.HOME}
            className="block rounded-control px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            ← Back to Storefront
          </Link>
        </div>
      </aside>

      <Drawer
        open={adminSidebarOpen}
        onClose={() => setAdminSidebarOpen(false)}
        title={`${SITE_CONFIG.name} Admin`}
        side="left"
      >
        <SidebarLinks
          onNavigate={() => setAdminSidebarOpen(false)}
          onLogout={handleLogout}
          profile={profile}
          awaitingCount={awaitingCount}
        />
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAdminSidebarOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-sm sm:flex">
              {breadcrumbs.map((crumb, index) => (
                <span key={`${crumb}-${index}`} className="flex items-center gap-2">
                  {index > 0 && <span className="text-muted">/</span>}
                  <span className={index === breadcrumbs.length - 1 ? 'font-semibold text-ink' : 'text-muted'}>{crumb}</span>
                </span>
              ))}
            </nav>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-9 items-center gap-2 rounded-control border border-border px-3 text-xs font-medium text-muted hover:bg-surface-muted hover:text-ink"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </header>

        <main data-scroll-container className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
