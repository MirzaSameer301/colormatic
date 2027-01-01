import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, Card, Input, Select } from '@/components/ui';
import { getOrderPaymentBreakdown } from '@/lib/pricingEngine';
import { getAdminOrders } from '@/services/adminService';
import { formatCurrency } from '@/utils/formatCurrency';

const ORDER_STATUSES = ['order_placed','design_preparation','design_approval','payment_confirmed','printing_in_progress','quality_check','dispatched','delivered','cancelled'];
const PAYMENT_STATUSES = ['pending','awaiting_verification','confirmed','refunded'];

export default function AdminOrdersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAdminOrders({ search, orderStatus, paymentStatus, dateFrom, dateTo, page, pageSize });
      setItems(result.items); setTotalCount(result.totalCount);
    } catch (error) { toast.error(error.message || 'Unable to load orders.'); }
    finally { setLoading(false); }
  }, [dateFrom, dateTo, orderStatus, page, paymentStatus, search]);

  useEffect(() => { load(); }, [load]);

  const resetFilters = () => { setSearch(''); setOrderStatus('all'); setPaymentStatus('all'); setDateFrom(''); setDateTo(''); setPage(1); };

  return (
    <>
      <SeoHead title="Manage Orders" noindex />
      <div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Operations</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">Orders</h1></div>
      <Card className="mt-6 overflow-hidden p-0">
        <div className="space-y-3 border-b border-white/45 p-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="orders-search" className="block text-sm font-medium text-ink">
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <Input
                  id="orders-search"
                  className="pl-10"
                  placeholder="Reference, customer, or phone"
                  value={search}
                  onChange={(e) => { setPage(1); setSearch(e.target.value); }}
                />
              </div>
            </div>
            <Select
              label="Order status"
              value={orderStatus}
              onChange={(e) => { setPage(1); setOrderStatus(e.target.value); }}
            >
              <option value="all">All order statuses</option>
              <option value="awaiting_confirmation">New / Awaiting confirmation</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>
              ))}
            </Select>
            <Select
              label="Payment status"
              value={paymentStatus}
              onChange={(e) => { setPage(1); setPaymentStatus(e.target.value); }}
            >
              <option value="all">All payment statuses</option>
              {PAYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid flex-1 gap-3 sm:max-w-md sm:grid-cols-2">
              <Input
                label="From"
                type="date"
                value={dateFrom}
                onChange={(e) => { setPage(1); setDateFrom(e.target.value); }}
              />
              <Input
                label="To"
                type="date"
                value={dateTo}
                onChange={(e) => { setPage(1); setDateTo(e.target.value); }}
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
        {loading ? <LoadingState label="Loading orders…" /> : items.length === 0 ? <EmptyState title="No orders found" description="Adjust filters or wait for a new order." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/50 bg-white/35 text-xs uppercase text-ink/75">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Advance (30%)</th>
                  <th className="px-5 py-3">Remaining</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/35">
                {items.map((order) => {
                  const breakdown = getOrderPaymentBreakdown(order);
                  return (
                    <tr key={order.id} className={order.order_status === 'order_placed' ? 'bg-danger-soft/60 hover:bg-danger-soft/80' : 'hover:bg-white/25'}>
                      <td className="px-5 py-4">
                        <Link to={`/admin/orders/${order.id}`} className="font-semibold text-accent-hover hover:underline">{order.order_number}</Link>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">{order.customer_name}</p>
                        <p className="text-xs text-muted">{order.phone}</p>
                      </td>
                      <td className="px-5 py-4"><Badge>{order.order_status.replaceAll('_',' ')}</Badge></td>
                      <td className="px-5 py-4"><Badge variant={order.payment_status === 'confirmed' ? 'success' : 'accent'}>{order.payment_status.replaceAll('_',' ')}</Badge></td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-medium text-ink">{formatCurrency(breakdown.advanceAmount)}</p>
                        <Badge variant={breakdown.advanceReceived ? 'success' : 'warning'} className="mt-1">
                          {breakdown.advanceReceived ? 'Received' : 'Pending'}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap font-medium text-ink">{formatCurrency(breakdown.remainingAmount)}</td>
                      <td className="px-5 py-4 whitespace-nowrap font-semibold text-ink">{formatCurrency(breakdown.total)}</td>
                      <td className="px-5 py-4 whitespace-nowrap text-xs text-muted">{new Date(order.created_at).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {totalCount > pageSize && <div className="flex justify-end gap-2 border-t border-white/45 p-4"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="outline" disabled={page * pageSize >= totalCount} onClick={() => setPage(page + 1)}>Next</Button></div>}
      </Card>
    </>
  );
}
