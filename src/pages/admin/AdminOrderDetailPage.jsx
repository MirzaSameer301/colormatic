import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageCircle, PackageCheck } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, Card, Select, Textarea } from '@/components/ui';
import { getAdminOrder, updateAdminOrder } from '@/services/adminService';
import { useAuthStore } from '@/stores/useAuthStore';
import { formatCurrency } from '@/utils/formatCurrency';

const ORDER_STATUSES = ['order_placed','design_preparation','design_approval','payment_confirmed','printing_in_progress','quality_check','dispatched','delivered','cancelled'];
const PAYMENT_STATUSES = ['pending','awaiting_verification','confirmed','refunded'];

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const profile = useAuthStore((state) => state.profile);
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const result = await getAdminOrder(id); setOrder(result.order); setItems(result.items); setHistory(result.history); }
    catch (error) { toast.error(error.message || 'Unable to load order.'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true);
    try {
      await updateAdminOrder(id, { order_status: order.order_status, payment_status: order.payment_status, internal_notes: order.internal_notes || '', handled_by: profile?.id || null });
      toast.success('Order updated.'); load();
    } catch (error) { toast.error(error.message || 'Unable to update order.'); }
    finally { setSaving(false); }
  };

  if (loading) return <LoadingState fullScreen label="Loading order…" />;
  if (!order) return <Card><h1 className="font-heading text-xl font-bold text-ink">Order not found</h1></Card>;

  return (
    <>
      <SeoHead title={`Order ${order.order_number}`} noindex />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Order Detail</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">{order.order_number}</h1></div><Badge variant={order.order_status === 'delivered' ? 'success' : 'accent'}>{order.order_status.replaceAll('_',' ')}</Badge></div>

      <div className="mt-6 grid gap-6 xl:grid-cols-12"><div className="space-y-6 xl:col-span-8">
        <Card><h2 className="font-heading text-lg font-bold text-ink">Customer & Delivery</h2><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-xs text-muted">Customer</dt><dd className="mt-1 font-semibold text-ink">{order.customer_name}</dd></div><div><dt className="text-xs text-muted">Phone / WhatsApp</dt><dd className="mt-1 text-ink">{order.phone} / {order.whatsapp || '—'}</dd></div><div><dt className="text-xs text-muted">Email</dt><dd className="mt-1 text-ink">{order.email || '—'}</dd></div><div><dt className="text-xs text-muted">City</dt><dd className="mt-1 text-ink">{order.city}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-muted">Delivery Address</dt><dd className="mt-1 text-ink">{order.delivery_address}</dd></div>{order.order_notes && <div className="sm:col-span-2"><dt className="text-xs text-muted">Customer Notes</dt><dd className="mt-1 text-ink">{order.order_notes}</dd></div>}</dl></Card>

        <Card className="p-0 overflow-hidden"><h2 className="border-b border-border px-5 py-4 font-heading text-lg font-bold text-ink">Order Items</h2><div className="divide-y divide-border">{items.map((item) => <div key={item.id} className="p-5"><div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-semibold text-ink">{item.product_name_snapshot}</p><p className="text-xs text-muted">SKU: {item.sku_snapshot}{item.variant_label_snapshot ? ` · ${item.variant_label_snapshot}` : ''}</p><p className="mt-1 text-xs text-muted">Quantity: {item.quantity}</p></div><p className="font-heading font-bold text-ink">{formatCurrency(item.line_total)}</p></div>{Object.keys(item.customization_snapshot || {}).length > 0 && <div className="mt-3 rounded-control bg-canvas p-3 text-xs"><p className="mb-1 font-semibold text-ink">Customization</p>{Object.entries(item.customization_snapshot).map(([key, value]) => <p key={key} className="text-muted"><span className="text-ink">{value?.label || key}:</span> {value?.value || String(value)}</p>)}</div>}{item.artwork_path && <p className="mt-2 text-xs font-medium text-accent-hover">Private artwork: {item.artwork_path}</p>}</div>)}</div><dl className="space-y-2 border-t border-border px-5 py-4 text-sm"><div className="flex justify-between text-muted"><dt>Subtotal</dt><dd className="text-ink">{formatCurrency(order.subtotal)}</dd></div><div className="flex justify-between text-muted"><dt>Delivery</dt><dd className="text-ink">{formatCurrency(order.delivery_charge)}</dd></div><div className="flex justify-between border-t border-border pt-3 font-heading text-lg font-extrabold text-ink"><dt>Total</dt><dd>{formatCurrency(order.total_amount)}</dd></div></dl></Card>

        <Card><h2 className="font-heading text-lg font-bold text-ink">Status History</h2><div className="mt-4 space-y-3">{history.map((entry) => <div key={entry.id} className="flex gap-3 border-b border-border pb-3 last:border-0"><PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-hover" /><div><p className="text-sm font-medium text-ink">{entry.from_status ? `${entry.from_status.replaceAll('_',' ')} → ` : ''}{entry.to_status.replaceAll('_',' ')}</p><p className="text-xs text-muted">{new Date(entry.created_at).toLocaleString()} {entry.note ? `· ${entry.note}` : ''}</p></div></div>)}</div></Card>
      </div>

      <div className="space-y-6 xl:col-span-4"><Card className="space-y-4"><h2 className="font-heading text-lg font-bold text-ink">Management</h2><Select label="Order Status" value={order.order_status} onChange={(e) => setOrder({ ...order, order_status: e.target.value })}>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</Select><Select label="Payment Status" value={order.payment_status} onChange={(e) => setOrder({ ...order, payment_status: e.target.value })}>{PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</Select><Textarea label="Internal Admin Notes" rows={5} value={order.internal_notes || ''} onChange={(e) => setOrder({ ...order, internal_notes: e.target.value })} /><p className="text-xs text-muted">Payment method: <strong className="text-ink">{order.payment_method === 'cod' ? 'Cash on Delivery' : 'Direct Bank Transfer'}</strong></p><Button loading={saving} className="w-full" onClick={save}>Save Changes</Button></Card>{order.artwork_paths?.length > 0 && <Card><h2 className="font-heading text-lg font-bold text-ink">Artwork References</h2><div className="mt-3 space-y-2">{order.artwork_paths.map((path) => <p key={path} className="break-all text-xs text-muted">{path}</p>)}</div></Card>}<a href={order.phone ? `https://wa.me/${order.phone.replace(/[^0-9]/g,'')}` : '#'} target="_blank" rel="noopener noreferrer"><Button variant="outline" className="w-full"><MessageCircle className="h-4 w-4" />Open WhatsApp</Button></a></div></div>
    </>
  );
}
