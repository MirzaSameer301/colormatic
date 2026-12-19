import { Info } from 'lucide-react';

/**
 * Displays a subtle, transparent notice whenever the storefront is rendering
 * temporary preview catalogue data instead of live Supabase database rows.
 */
export function PreviewDataBanner({ show = false }) {
  if (!show) return null;

  return (
    <div
      role="status"
      className="border-b border-border bg-accent-soft/70 text-ink"
    >
      <div className="container flex items-center gap-2 py-2 text-xs font-medium">
        <Info className="h-3.5 w-3.5 shrink-0 text-accent-hover" aria-hidden="true" />
        <span>
          Showing <strong>temporary preview catalogue</strong> until Supabase migrations and
          products are populated.
        </span>
      </div>
    </div>
  );
}
