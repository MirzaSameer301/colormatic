import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers, Palette, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { SeoHead } from '@/components/common';
import {
  Badge,
  Button,
  Card,
  Drawer,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui';
import { isSupabaseConfigured } from '@/lib/supabase';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { formatCurrency } from '@/utils/formatCurrency';

const SWATCHES = [
  { name: 'Background', token: 'canvas', className: 'bg-canvas border border-border-strong' },
  { name: 'Surface', token: 'surface', className: 'bg-surface border border-border' },
  { name: 'Primary Ink', token: 'ink', className: 'bg-ink' },
  { name: 'Secondary Text', token: 'muted', className: 'bg-muted' },
  { name: 'Accent', token: 'accent', className: 'bg-accent' },
  { name: 'Accent Hover', token: 'accent-hover', className: 'bg-accent-hover' },
  { name: 'Borders', token: 'border', className: 'bg-border border border-border-strong' },
];

/**
 * Temporary Phase 1 foundation preview rendered at "/".
 * Replaced by the full customer Homepage in Phase 3.
 */
export default function FoundationPreviewPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <SeoHead
        title="Foundation & Design System"
        description="ColorMatic Phase 1 design system, UI primitives, typography, and layout foundation."
        canonicalPath={ROUTE_PATHS.HOME}
      />

      <section className="border-b border-border bg-surface">
        <div className="container py-14 sm:py-20">
          <div className="max-w-3xl">
            <Badge variant="accent">Phase 1 · Foundation & Design System</Badge>
            <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
              ColorMatic design tokens & core UI foundation
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              This preview verifies ColorMatic’s palette, Syne/Inter typography, accessible
              primitives, responsive layouts, and routing before connecting Supabase in Phase 2 and
              building the storefront homepage in Phase 3.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button onClick={() => setModalOpen(true)}>
                Preview Modal
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" onClick={() => setDrawerOpen(true)}>
                Preview Drawer
              </Button>
              <Button
                variant="ghost"
                onClick={() => toast.success('ColorMatic notification system is ready.')}
              >
                Trigger Toast
              </Button>
            </div>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <Card className="flex items-start gap-3">
              <Palette className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="font-heading text-sm font-semibold text-ink">Color & Type System</p>
                <p className="mt-1 text-xs text-muted">Syne headings, Inter body, bold editorial palette.</p>
              </div>
            </Card>
            <Card className="flex items-start gap-3">
              <Layers className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="font-heading text-sm font-semibold text-ink">Separate Layouts</p>
                <p className="mt-1 text-xs text-muted">
                  Independent storefront, auth, and{' '}
                  <Link to={ROUTE_PATHS.ADMIN_DASHBOARD} className="underline hover:text-ink">
                    admin console
                  </Link>{' '}
                  shells.
                </p>
              </div>
            </Card>
            <Card className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="font-heading text-sm font-semibold text-ink">Supabase Readiness</p>
                <p className="mt-1 text-xs text-muted">
                  {isSupabaseConfigured
                    ? 'Environment variables detected.'
                    : 'Not connected yet — scheduled for Phase 2.'}
                </p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="container space-y-12 py-12 sm:py-16">
        <div>
          <h2 className="font-heading text-2xl font-bold text-ink">Color Tokens</h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {SWATCHES.map((swatch) => (
              <div key={swatch.name} className="rounded-card border border-border bg-surface p-3">
                <div className={`h-14 w-full rounded-control ${swatch.className}`} />
                <p className="mt-3 text-xs font-semibold text-ink">{swatch.name}</p>
                <p className="text-xs text-muted">{swatch.token}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="font-heading text-lg font-bold text-ink">Buttons & Badges</h2>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button loading>Saving</Button>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Badge variant="neutral">Made to Order</Badge>
              <Badge variant="accent">Best Seller</Badge>
              <Badge variant="success">In Stock</Badge>
              <Badge variant="warning">Quote Required</Badge>
              <Badge variant="danger">Out of Stock</Badge>
              <Badge variant="solid">New Arrival</Badge>
            </div>
            <div className="mt-6 rounded-control border border-border bg-surface-muted px-4 py-3 text-sm text-ink">
              Currency helper check: <strong>{formatCurrency(4250)}</strong> (PKR)
            </div>
          </Card>

          <Card>
            <h2 className="font-heading text-lg font-bold text-ink">Form Controls</h2>
            <div className="mt-5 space-y-4">
              <Input
                label="Business Name"
                placeholder="e.g. ColorMatic Studio"
                hint="Appears on invoices and delivery labels."
              />
              <Select
                label="Pricing Mode"
                placeholder="Select a pricing type"
                options={[
                  { value: 'fixed', label: 'Fixed-Price Product' },
                  { value: 'quotation', label: 'Quotation-Based Product' },
                ]}
              />
              <Textarea
                label="Special Print Notes"
                rows={3}
                placeholder="Lamination, die-cut, embossing, or color notes…"
              />
            </div>
          </Card>
        </div>

        <Card>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-lg font-bold text-ink">Loading Skeletons</h2>
              <p className="mt-1 text-sm text-muted">
                Consistent shimmering placeholders for catalogue and dashboard states.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-success">
              <CheckCircle2 className="h-4 w-4" />
              Reduced-motion safe
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="space-y-3 rounded-card border border-border p-4">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        </Card>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Reusable Modal Primitive"
        description="Supports Escape key closing, backdrop dismiss, scroll locking, and focus outlines."
      >
        <p className="text-sm text-muted">
          This modal will power quick-view previews, quotation confirmation, and admin actions in
          upcoming phases.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Close
          </Button>
          <Button
            onClick={() => {
              setModalOpen(false);
              toast.success('Action confirmed.');
            }}
          >
            Confirm
          </Button>
        </div>
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Reusable Drawer Primitive"
      >
        <p className="text-sm text-muted">
          Used for the mobile navigation menu, catalogue filter drawer, and shopping cart drawer.
        </p>
        <Button className="mt-6 w-full" variant="outline" onClick={() => setDrawerOpen(false)}>
          Close Drawer
        </Button>
      </Drawer>
    </>
  );
}
