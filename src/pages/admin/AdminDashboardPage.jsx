import { Card } from '@/components/ui';
import { SeoHead } from '@/components/common';

const KPI_CARDS = [
  { label: 'Revenue', value: '—' },
  { label: 'Orders', value: '—' },
  { label: 'Products', value: '—' },
  { label: 'Customers', value: '—' },
];

export default function AdminDashboardPage() {
  return (
    <>
      <SeoHead title="Admin Dashboard" noindex />
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Overview</p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">Dashboard</h1>
      </header>

      <section aria-label="Key metrics" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_CARDS.map(({ label, value }) => (
          <Card key={label} className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted">{label}</p>
              <p className="mt-2 font-heading text-2xl font-extrabold text-ink">{value}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-control bg-accent-soft text-xs font-bold text-accent-hover">
              {label.slice(0, 1)}
            </div>
          </Card>
        ))}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <h2 className="font-heading text-lg font-bold text-ink">Sales Overview</h2>
          <div className="mt-5 flex h-72 items-end gap-2 rounded-control border border-border bg-canvas p-5" aria-label="Chart placeholder">
            {[35, 48, 42, 68, 55, 82, 64, 74, 52, 88, 72, 94].map((height, index) => (
              <div key={index} className="flex flex-1 items-end">
                <div className="w-full rounded-t-sm bg-accent/35" style={{ height: `${height}%` }} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="xl:col-span-4">
          <h2 className="font-heading text-lg font-bold text-ink">Recent Activity</h2>
          <div className="mt-5 space-y-3">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="flex gap-3 border-b border-border pb-3 last:border-0">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />
                <div className="space-y-1">
                  <div className="h-3 w-36 rounded bg-surface-muted" />
                  <div className="h-2.5 w-24 rounded bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </>
  );
}
