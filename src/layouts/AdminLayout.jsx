import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  FileText,
  FolderTree,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  ShoppingBag,
} from 'lucide-react';
import { ADMIN_NAV_LINKS } from '@/config/navigation';
import { SITE_CONFIG } from '@/config/site';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { useUiStore } from '@/stores/useUiStore';
import { Drawer } from '@/components/ui';
import { cn } from '@/utils/cn';

const ICON_MAP = {
  LayoutDashboard,
  FolderTree,
  Package,
  ShoppingBag,
  FileText,
  Settings,
};

function SidebarLinks({ onNavigate }) {
  return (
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
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

/**
 * Admin console layout shell.
 * Authentication guard, live profile display, and logout action are connected in Phase 6.
 */
export function AdminLayout() {
  const adminSidebarOpen = useUiStore((state) => state.adminSidebarOpen);
  const setAdminSidebarOpen = useUiStore((state) => state.setAdminSidebarOpen);

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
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
          <SidebarLinks />
        </div>
        <div className="border-t border-border p-4">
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
        <SidebarLinks onNavigate={() => setAdminSidebarOpen(false)} />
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
            <span className="text-sm font-medium text-muted">Administration Workspace</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
