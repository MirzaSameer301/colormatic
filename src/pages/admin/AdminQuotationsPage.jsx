import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, GlassPanel, Input, Select } from '@/components/ui';
import {
  QUOTATION_STATUS_BADGE,
  QUOTATION_STATUSES,
  getQuotationStatusLabel,
} from '@/config/quotations';
import { getAdminQuotationPath } from '@/routes/routePaths';
import { getAdminQuotations } from '@/services/adminQuotationService';
import { formatCurrency } from '@/utils/formatCurrency';

function summarizeProducts(items = []) {
  if (!Array.isArray(items) || items.length === 0) return '—';
  const first = items[0]?.product_name_snapshot || 'Custom product';
  if (items.length === 1) return first;
  return `${first} +${items.length - 1} more`;
}

function sumQuantities(items = []) {
  if (!Array.isArray(items) || items.length === 0) return 0;
  return items.reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0);
}

export default function AdminQuotationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'all';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(
    QUOTATION_STATUSES.includes(initialStatus) ? initialStatus : 'all'
  );
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 20;

  useEffect(() => {
    const paramStatus = searchParams.get('status') || 'all';
    const safeStatus = QUOTATION_STATUSES.includes(paramStatus) ? paramStatus : 'all';
    setStatus(safeStatus);
  }, [searchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getAdminQuotations({
        search,
        status,
        dateFrom,
        dateTo,
        page,
        pageSize,
      });
      setItems(result.items);
      setTotalCount(result.totalCount);
    } catch (err) {
      const message = err.message || 'Unable to load quotations.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, page, search, status]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = (nextStatus) => {
    setPage(1);
    setStatus(nextStatus);
    const nextParams = new URLSearchParams(searchParams);
    if (nextStatus === 'all') {
      nextParams.delete('status');
    } else {
      nextParams.set('status', nextStatus);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setStatus('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="transition-opacity duration-200">
      <SeoHead title="Manage Quotations" noindex />
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Operations</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            Quotations
          </h1>
        </div>
        {!loading && (
          <p className="text-xs font-medium text-ink opacity-75">
            {totalCount.toLocaleString('en-PK')} request{totalCount === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <GlassPanel variant="solid" className="mt-6 overflow-hidden rounded-card">
        <div className="space-y-3 border-b border-white/45 p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="quotations-search" className="block text-sm font-medium text-ink">
                Search
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <Input
                  id="quotations-search"
                  className="pl-10"
                  placeholder="Reference, customer, or phone"
                  value={search}
                  onChange={(e) => {
                    setPage(1);
                    setSearch(e.target.value);
                  }}
                />
              </div>
            </div>
            <Select
              label="Status"
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              <option value="all">All statuses</option>
              {QUOTATION_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {getQuotationStatusLabel(value)}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid flex-1 gap-3 sm:max-w-md sm:grid-cols-2">
              <Input
                label="From"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setPage(1);
                  setDateFrom(e.target.value);
                }}
              />
              <Input
                label="To"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setPage(1);
                  setDateTo(e.target.value);
                }}
              />
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="h-10 self-start rounded-full border border-white/50 bg-white/40 px-4 text-xs font-semibold text-ink transition-colors hover:bg-white/65 sm:self-end"
            >
              Reset filters
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading quotations…" />
        ) : error ? (
          <div className="p-6">
            <EmptyState
              title="Unable to load quotations"
              description={error}
              action={
                <Button variant="outline" onClick={load}>
                  Retry
                </Button>
              }
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No quotations found"
              description="Adjust your search or status filters, or wait for a new quote request."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-white/50 bg-white/35 text-xs uppercase text-ink opacity-75">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Product(s)</th>
                  <th className="px-5 py-3 text-right">Qty</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Quoted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/35">
                {items.map((quote) => {
                  const detailPath = getAdminQuotationPath(quote.id);
                  const isNew = quote.status === 'new';
                  return (
                    <tr
                      key={quote.id}
                      onClick={() => navigate(detailPath)}
                      className={`cursor-pointer transition-colors ${
                        isNew ? 'bg-amber-500/15 hover:bg-amber-500/25' : 'hover:bg-white/25'
                      }`}
                    >
                      <td className="px-5 py-4 font-semibold">
                        <Link
                          to={detailPath}
                          onClick={(e) => e.stopPropagation()}
                          className="text-accent-hover hover:underline"
                        >
                          {quote.quote_number}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-xs text-ink opacity-75">
                        {new Date(quote.created_at).toLocaleDateString('en-PK', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">{quote.customer_name}</p>
                        <p className="text-xs text-muted">{quote.phone}</p>
                      </td>
                      <td className="max-w-[240px] truncate px-5 py-4 text-ink">
                        {summarizeProducts(quote.quotation_items)}
                      </td>
                      <td className="px-5 py-4 text-right font-medium text-ink">
                        {sumQuantities(quote.quotation_items).toLocaleString('en-PK')}
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={QUOTATION_STATUS_BADGE[quote.status] || 'neutral'}>
                          {getQuotationStatusLabel(quote.status)}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 text-right font-semibold text-ink">
                        {quote.proposed_total !== null && quote.proposed_total !== undefined
                          ? formatCurrency(quote.proposed_total)
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalCount > pageSize && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/45 p-4">
            <p className="text-xs text-ink opacity-75">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page * pageSize >= totalCount}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
