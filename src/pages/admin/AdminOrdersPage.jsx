import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, Card, Input, Select } from '@/components/ui';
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
      <Card className="mt-6 p-0 overflow-hidden"><div className="grid gap-3 border-b border-border p-4 lg:grid-cols-5"><div className="relative lg:col-span-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted" /><Input className="pl-9" placeholder="Reference or customer" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} /></div><Select value={orderStatus} onChange={(e) => { setPage(1); setOrderStatus(e.target.value); }}><option value="all">All order statuses</option><option value="awaiting_confirmation">New / Awaiting confirmation</option>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</Select><Select value={paymentStatus} onChange={(e) => { setPage(1); setPaymentStatus(e.target.value); }}><option value="all">All payment statuses</option>{PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</Select><Input label="From" type="date" value={dateFrom} onChange={(e) => { setPage(1); setDateFrom(e.target.value); }} /><Input label="To" type="date" value={dateTo} onChange={(e) => { setPage(1); setDateTo(e.target.value); }} /></div><div className="flex justify-end border-b border-border px-4 py-2"><button type="button" onClick={resetFilters} className="text-xs font-medium text-muted hover:text-ink">Reset filters</button></div>
        {loading ? <LoadingState label="Loading orders…" /> : items.length === 0 ? <EmptyState title="No orders found" description="Adjust filters or wait for a new order." /> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-canvas text-xs uppercase text-muted"><tr><th className="px-5 py-3">Reference</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Payment</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">Date</th></tr></thead><tbody className="divide-y divide-border">{items.map((order) => <tr key={order.id} className={order.order_status === 'order_placed' ? 'bg-danger-soft/40' : undefined}><td className="px-5 py-4"><Link to={`/admin/orders/${order.id}`} className="font-semibold text-accent-hover hover:underline">{order.order_number}</Link></td><td className="px-5 py-4"><p className="font-medium text-ink">{order.customer_name}</p><p className="text-xs text-muted">{order.phone}</p></td><td className="px-5 py-4"><Badge>{order.order_status.replaceAll('_',' ')}</Badge></td><td className="px-5 py-4"><Badge variant={order.payment_status === 'confirmed' ? 'success' : 'accent'}>{order.payment_status.replaceAll('_',' ')}</Badge></td><td className="px-5 py-4 font-semibold text-ink">{formatCurrency(order.total_amount)}</td><td className="px-5 py-4 text-xs text-muted">{new Date(order.created_at).toLocaleString()}</td></tr>)}</tbody></table></div>}
        {totalCount > pageSize && <div className="flex justify-end gap-2 border-t border-border p-4"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="outline" disabled={page * pageSize >= totalCount} onClick={() => setPage(page + 1)}>Next</Button></div>}
      </Card>
    </>
  );
}
