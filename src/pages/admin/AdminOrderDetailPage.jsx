import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Copy, MessageCircle, PackageCheck } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, Card, Modal, Select, Textarea } from '@/components/ui';
import {
  cancelAwaitingOrder,
  confirmAwaitingOrder,
  getAdminOrder,
  getOrderMessageLogs,
  markOrderAdvanceReceived,
  markOrderMessageMessaged,
  updateAdminOrder,
} from '@/services/adminService';
import { getOrderPaymentBreakdown } from '@/lib/pricingEngine';
import { useAuthStore } from '@/stores/useAuthStore';
import { getAdminSiteSettings } from '@/services/settingsService';
import { formatCurrency } from '@/utils/formatCurrency';
import {
  buildWhatsAppUrl,
  generateWhatsAppMessage,
  normalizePakistaniWhatsAppNumber,
} from '@/utils/whatsappMessage';

const ORDER_STATUSES = ['order_placed','design_preparation','design_approval','payment_confirmed','printing_in_progress','quality_check','dispatched','delivered','cancelled'];
const PAYMENT_STATUSES = ['pending','awaiting_verification','confirmed','refunded'];

function templateForStatus(status, advanceReceived = false) {
  if (status === 'order_placed' && !advanceReceived) return 'payment_instructions';
  if (status === 'cancelled') return 'cancelled';
  if (status === 'design_approval') return 'design_approval';
  if (status === 'printing_in_progress') return 'printing';
  if (status === 'dispatched') return 'dispatched';
  if (status === 'delivered') return 'delivered';
  return 'order_confirmed';
}

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const profile = useAuthStore((state) => state.profile);
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({});
  const [messageTemplate, setMessageTemplate] = useState('order_confirmed');
  const [messageText, setMessageText] = useState('');
  const [messageLogs, setMessageLogs] = useState([]);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAdminOrder(id);
      setOrder(result.order);
      setItems(result.items);
      setHistory(result.history);
      const [adminSettings, logs] = await Promise.all([
        getAdminSiteSettings(),
        getOrderMessageLogs(id),
      ]);
      setSettings(adminSettings || {});
      setMessageLogs(logs);
      const breakdown = getOrderPaymentBreakdown(result.order);
      setMessageTemplate(templateForStatus(result.order.order_status, breakdown.advanceReceived));
    } catch (error) {
      toast.error(error.message || 'Unable to load order.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!order) return;
    const template = messageTemplate === 'design_preparation'
      ? 'order_confirmed'
      : messageTemplate;
    setMessageText(generateWhatsAppMessage({
      template,
      order,
      items,
      settings,
      reason: cancelReason,
    }));
  }, [order, items, settings, messageTemplate, cancelReason]);

  const confirmOrder = async () => {
    setSaving(true);
    try {
      await confirmAwaitingOrder(id);
      toast.success('Order confirmed. No customer message was sent automatically.');
      setMessageTemplate('order_confirmed');
      await load();
    } catch (error) {
      toast.error(error.message || 'Unable to confirm order.');
    } finally {
      setSaving(false);
    }
  };

  const toggleAdvanceReceived = async (nextReceived) => {
    const startsProcessing = nextReceived && order?.order_status === 'order_placed';
    setSaving(true);
    try {
      await markOrderAdvanceReceived(id, nextReceived, startsProcessing);
      toast.success(
        nextReceived
          ? startsProcessing
            ? '30% advance payment marked received and order processing started.'
            : '30% advance payment marked received.'
          : 'Advance payment marked as pending.'
      );
      if (startsProcessing) {
        setMessageTemplate('order_confirmed');
      }
      await load();
    } catch (error) {
      toast.error(error.message || 'Unable to update advance payment status.');
    } finally {
      setSaving(false);
    }
  };

  const cancelOrder = async () => {
    if (cancelReason.trim().length < 3) {
      toast.error('Enter a cancellation reason.');
      return;
    }
    setSaving(true);
    try {
      await cancelAwaitingOrder(id, cancelReason.trim());
      toast.success('Order cancelled.');
      setCancelOpen(false);
      setMessageTemplate('cancelled');
      await load();
    } catch (error) {
      toast.error(error.message || 'Unable to cancel order.');
    } finally {
      setSaving(false);
    }
  };

  const copyMessage = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(messageText);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = messageText;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
      }
      toast.success('Message copied. The app cannot confirm it was sent.');
    } catch {
      toast.error('Could not copy the message.');
    }
  };

  const markMessaged = async () => {
    try {
      await markOrderMessageMessaged(id, messageTemplate, messageText);
      toast.success('Marked as messaged by an admin. Delivery is not confirmed.');
      setMessageLogs(await getOrderMessageLogs(id));
    } catch (error) {
      toast.error(error.message || 'Unable to save message log.');
    }
  };

  const handleStatusChange = (nextStatus) => {
    if (nextStatus === 'cancelled') {
      setCancelOpen(true);
      return;
    }
    setOrder({ ...order, order_status: nextStatus });
  };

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

  const whatsappNumber = normalizePakistaniWhatsAppNumber(order.whatsapp || order.phone);
  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, messageText);
  const breakdown = getOrderPaymentBreakdown(order);
  const isTerminalOrder = order.order_status === 'delivered' || order.order_status === 'cancelled';

  return (
    <>
      <SeoHead title={`Order ${order.order_number}`} noindex />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Order Detail</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">{order.order_number}</h1></div><div className="flex flex-wrap items-center gap-2"><Badge variant={breakdown.advanceReceived ? 'success' : 'warning'}>{breakdown.advanceReceived ? 'Advance received' : 'Advance pending'}</Badge><Badge variant={order.order_status === 'delivered' ? 'success' : 'accent'}>{order.order_status.replaceAll('_',' ')}</Badge></div></div>

      {order.order_status === 'order_placed' && (
        <Card className="mt-6 border-amber-700/30 bg-warning-soft">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-heading font-bold text-ink">Awaiting 30% advance payment</p>
              <p className="mt-1 text-xs text-ink/80">
                Contact the client to collect the 30% advance of{' '}
                <strong>{formatCurrency(breakdown.advanceAmount)}</strong> (remaining:{' '}
                <strong>{formatCurrency(breakdown.remainingAmount)}</strong>). Once received, mark
                advance received below to start order processing.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button loading={saving} onClick={() => toggleAdvanceReceived(true)}>
                Advance received &amp; start processing
              </Button>
              <Button variant="outline" loading={saving} onClick={confirmOrder}>Confirm without payment</Button>
              <Button variant="danger" onClick={() => setCancelOpen(true)}>Reject / Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Reject / Cancel Order" description="A cancellation reason is required."><div className="space-y-4"><Textarea label="Cancellation reason" required rows={4} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} /><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setCancelOpen(false)}>Back</Button><Button variant="danger" loading={saving} onClick={cancelOrder}>Cancel order</Button></div></div></Modal>

      <div className="mt-6 grid gap-6 xl:grid-cols-12"><div className="space-y-6 xl:col-span-8">
        <Card><h2 className="font-heading text-lg font-bold text-ink">Customer & Delivery</h2><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-xs text-muted">Customer</dt><dd className="mt-1 font-semibold text-ink">{order.customer_name}</dd></div><div><dt className="text-xs text-muted">Phone / WhatsApp</dt><dd className="mt-1 text-ink">{order.phone} / {order.whatsapp || '—'}</dd></div><div><dt className="text-xs text-muted">Email</dt><dd className="mt-1 text-ink">{order.email || '—'}</dd></div><div><dt className="text-xs text-muted">City</dt><dd className="mt-1 text-ink">{order.city}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-muted">Delivery Address</dt><dd className="mt-1 text-ink">{order.delivery_address}</dd></div>{order.order_notes && <div className="sm:col-span-2"><dt className="text-xs text-muted">Customer Notes</dt><dd className="mt-1 text-ink">{order.order_notes}</dd></div>}</dl></Card>

        <Card className="p-0 overflow-hidden">
          <h2 className="border-b border-white/40 px-5 py-4 font-heading text-lg font-bold text-ink">Order Items</h2>
          <div className="divide-y divide-white/35">{items.map((item) => <div key={item.id} className="p-5"><div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-semibold text-ink">{item.product_name_snapshot}</p><p className="text-xs text-muted">SKU: {item.sku_snapshot}{item.variant_label_snapshot ? ` · ${item.variant_label_snapshot}` : ''}</p><p className="mt-1 text-xs text-muted">Quantity: {item.quantity}</p></div><p className="font-heading font-bold text-ink">{formatCurrency(item.line_total)}</p></div>{Object.keys(item.customization_snapshot || {}).length > 0 && <div className="mt-3 rounded-control border border-white/50 bg-white/45 p-3 text-xs"><p className="mb-1 font-semibold text-ink">Customization</p>{Object.entries(item.customization_snapshot).map(([key, value]) => <p key={key} className="text-muted"><span className="text-ink">{value?.label || key}:</span> {value?.value || String(value)}</p>)}</div>}{item.artwork_path && <p className="mt-2 text-xs font-medium text-accent-hover">Private artwork: {item.artwork_path}</p>}</div>)}</div>
          <dl className="space-y-2 border-t border-white/40 px-5 py-4 text-sm">
            <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd className="text-ink">{formatCurrency(breakdown.subtotal)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Delivery</dt><dd className="text-ink">{breakdown.delivery === 0 ? 'Free' : formatCurrency(breakdown.delivery)}</dd></div>
            <div className="flex justify-between border-t border-white/40 pt-3 font-heading text-lg font-extrabold text-ink"><dt>Total</dt><dd>{formatCurrency(breakdown.total)}</dd></div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <dt className="flex items-center gap-2 font-semibold text-ink">
                <span>Advance Payment (30%)</span>
                <Badge variant={breakdown.advanceReceived ? 'success' : 'warning'}>
                  {breakdown.advanceReceived ? 'Received' : 'Pending'}
                </Badge>
              </dt>
              <dd className="font-heading font-bold text-ink">{formatCurrency(breakdown.advanceAmount)}</dd>
            </div>
            <div className="flex justify-between text-muted"><dt>Remaining Payment (70%)</dt><dd className="font-semibold text-ink">{formatCurrency(breakdown.remainingAmount)}</dd></div>
          </dl>
        </Card>

        <Card><h2 className="font-heading text-lg font-bold text-ink">Status History</h2><div className="mt-4 space-y-3">{history.map((entry) => <div key={entry.id} className="flex gap-3 border-b border-border pb-3 last:border-0"><PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-hover" /><div><p className="text-sm font-medium text-ink">{entry.from_status ? `${entry.from_status.replaceAll('_',' ')} → ` : ''}{entry.to_status.replaceAll('_',' ')}</p><p className="text-xs text-muted">{new Date(entry.created_at).toLocaleString()} {entry.note ? `· ${entry.note}` : ''}</p></div></div>)}</div></Card>
      </div>

      <div className="space-y-6 xl:col-span-4"><Card className="space-y-4"><h2 className="font-heading text-lg font-bold text-ink">Management</h2>
        <div className={`rounded-control border p-3.5 ${breakdown.advanceReceived ? 'border-emerald-700/30 bg-success-soft' : 'border-amber-700/30 bg-warning-soft'}`}>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-accent"
              checked={breakdown.advanceReceived}
              disabled={saving || isTerminalOrder}
              onChange={(e) => toggleAdvanceReceived(e.target.checked)}
            />
            <span className="min-w-0 text-xs leading-relaxed text-ink">
              <span className="block font-semibold">
                Advance payment received ({formatCurrency(breakdown.advanceAmount)})
              </span>
              <span className="mt-0.5 block text-ink/80">
                {breakdown.advanceReceived
                  ? breakdown.advanceReceivedAt
                    ? `Received on ${new Date(breakdown.advanceReceivedAt).toLocaleString()}. Remaining: ${formatCurrency(breakdown.remainingAmount)}.`
                    : `Confirmed. Remaining balance: ${formatCurrency(breakdown.remainingAmount)}.`
                  : order.order_status === 'order_placed'
                    ? 'Check after receiving 30% from the client to start order processing.'
                    : `Check after receiving the 30% advance. Remaining: ${formatCurrency(breakdown.remainingAmount)}.`}
              </span>
            </span>
          </label>
        </div>
        <Select label="Order Status" value={order.order_status} disabled={isTerminalOrder} hint={isTerminalOrder ? 'Final status, cannot be changed' : undefined} onChange={(e) => handleStatusChange(e.target.value)}>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</Select><Select label="Payment Status" value={order.payment_status} onChange={(e) => setOrder({ ...order, payment_status: e.target.value })}>{PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</Select><Textarea label="Internal Admin Notes" rows={5} value={order.internal_notes || ''} onChange={(e) => setOrder({ ...order, internal_notes: e.target.value })} /><p className="text-xs text-muted">Payment method: <strong className="text-ink">{order.payment_method === 'cod' ? 'Cash on Delivery' : 'Direct Bank Transfer'}</strong></p><Button loading={saving} className="w-full" onClick={save}>Save Changes</Button></Card>{order.artwork_paths?.length > 0 && <Card><h2 className="font-heading text-lg font-bold text-ink">Artwork References</h2><div className="mt-3 space-y-2">{order.artwork_paths.map((path) => <p key={path} className="break-all text-xs text-muted">{path}</p>)}</div></Card>}<Card className="space-y-4"><h2 className="font-heading text-lg font-bold text-ink">Customer Message</h2><Select label="Template" value={messageTemplate} onChange={(e) => setMessageTemplate(e.target.value)}><option value="payment_instructions">Payment instructions (30% advance)</option><option value="order_confirmed">Order confirmed</option><option value="design_approval">Design approval</option><option value="printing">Printing in progress</option><option value="dispatched">Dispatched</option><option value="delivered">Delivered</option><option value="cancelled">Cancellation</option></Select><Textarea label="Editable message" rows={12} value={messageText} onChange={(e) => setMessageText(e.target.value)} /><p className="text-xs text-muted">The app cannot verify whether this message was sent or delivered.</p>{!whatsappUrl && <p className="text-xs font-medium text-danger" role="alert">Invalid WhatsApp number. Check the customer's phone/WhatsApp number.</p>}<div className="grid gap-2 sm:grid-cols-2"><Button variant="outline" onClick={copyMessage}><Copy className="h-4 w-4" />Copy message</Button>{whatsappUrl ? <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"><Button className="w-full"><MessageCircle className="h-4 w-4" />Open in WhatsApp</Button></a> : <Button disabled className="w-full"><MessageCircle className="h-4 w-4" />Open in WhatsApp</Button>}</div><Button variant="outline" className="w-full" onClick={markMessaged}>Mark as messaged</Button><p className="text-[11px] text-muted">Admin-recorded only. This is not provider-confirmed delivery.</p>{messageLogs.length > 0 && <div className="border-t border-border pt-3 text-xs"><p className="font-semibold text-ink">Admin message log</p>{messageLogs.map((log) => <p key={log.id} className="mt-1 text-muted">{log.template_type.replaceAll('_',' ')} · {new Date(log.created_at).toLocaleString()}</p>)}</div>}</Card></div></div>
    </>
  );
}
