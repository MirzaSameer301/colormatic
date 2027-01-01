import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Button, Card } from '@/components/ui';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { getConfirmedOrder } from '@/services/orderService';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { getOrderPaymentBreakdown } from '@/lib/pricingEngine';
import { formatCurrency } from '@/utils/formatCurrency';

export default function OrderSuccessPage() {
  const location = useLocation();
  const { storeInfo, buildWhatsAppLink } = useStoreSettings();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const submissionKey =
      location.state?.submissionKey || sessionStorage.getItem('colormatic-last-order-key');

    if (!submissionKey) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    getConfirmedOrder(submissionKey)
      .then((confirmed) => {
        if (active) setOrder(confirmed);
      })
      .catch(() => {
        if (active) setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [location.state]);

  if (loading) {
    return <LoadingState fullScreen label="Confirming your order…" />;
  }

  if (!order) {
    return (
      <section className="container py-16">
        <SeoHead title="Order Confirmation" noindex />
        <EmptyState
          title="No recent order confirmation"
          description="If you already placed an order, please check your WhatsApp confirmation or contact our team with your order number."
          action={
            <Link to={ROUTE_PATHS.PRODUCTS}>
              <Button>Browse Products</Button>
            </Link>
          }
        />
      </section>
    );
  }

  const storeName = storeInfo.name || 'ColorMatic';
  const isBankTransfer = order.paymentMethod === 'bank_transfer';
  const bankDetails = order.bankDetails;
  const breakdown = getOrderPaymentBreakdown(order);
  const whatsappUrl = buildWhatsAppLink(
    `Assalam-o-Alaikum ${storeName}! I just placed order *${order.orderNumber}* (Total: ${formatCurrency(breakdown.total)}, 30% Advance: ${formatCurrency(breakdown.advanceAmount)}, Remaining: ${formatCurrency(breakdown.remainingAmount)}).`
  );

  return (
    <>
      <SeoHead title="Order Confirmed" noindex />

      <section className="container max-w-2xl py-14 sm:py-20">
        <Card className="space-y-6 p-7 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              Order Received
            </h1>
            <p className="mt-2 text-sm text-muted">
              Thank you for ordering with {storeName}. Our team will verify your artwork and confirm
              production shortly.
            </p>
            <div className="mt-5 rounded-control border border-white/50 bg-white/45 px-5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Order Reference
              </p>
              <p className="mt-0.5 font-heading text-xl font-extrabold text-ink">
                {order.orderNumber}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-white/40 rounded-control border border-white/50 bg-white/45 px-4 text-sm">
            <div className="flex justify-between py-3">
              <dt className="text-muted">Verified Subtotal</dt>
              <dd className="font-medium text-ink">{formatCurrency(breakdown.subtotal)}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-muted">Delivery</dt>
              <dd className="font-medium text-ink">
                {breakdown.delivery === 0 ? 'Free' : formatCurrency(breakdown.delivery)}
              </dd>
            </div>
            <div className="flex justify-between py-3 font-heading text-base font-extrabold text-ink">
              <dt>Total Amount</dt>
              <dd>{formatCurrency(breakdown.total)}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="font-semibold text-ink">Advance Payment Required (30%)</dt>
              <dd className="font-heading font-extrabold text-ink">
                {formatCurrency(breakdown.advanceAmount)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-muted">Remaining Payment (70%)</dt>
              <dd className="font-medium text-ink">{formatCurrency(breakdown.remainingAmount)}</dd>
            </div>
          </dl>

          <div className="rounded-control border border-amber-700/25 bg-warning-soft p-4 text-sm text-ink">
            <p className="font-semibold">Next Step: 30% Advance Payment</p>
            <p className="mt-1 text-xs leading-relaxed text-ink/80">
              An advance payment of <strong>{formatCurrency(breakdown.advanceAmount)}</strong> is
              required to start processing your order. Our team will contact you shortly via
              WhatsApp or phone to coordinate payment. Once received, your order moves straight into
              processing.
            </p>
          </div>

          {isBankTransfer && (
            <div className="rounded-control border border-warning/30 bg-warning-soft p-4 text-sm text-ink">
              <p className="font-semibold">Bank Transfer Payment Instructions</p>
              {bankDetails?.configured ? (
                <ul className="mt-2 space-y-1 text-xs">
                  <li>Bank: {bankDetails.bank_name}</li>
                  <li>Title: {bankDetails.account_title}</li>
                  <li>Account #: {bankDetails.account_number}</li>
                  {bankDetails.iban && <li>IBAN: {bankDetails.iban}</li>}
                  {bankDetails.instructions && (
                    <li className="pt-1 text-ink/80">{bankDetails.instructions}</li>
                  )}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-ink/80">
                  Our team will share verified business bank account details via WhatsApp or phone
                  before production starts.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            {whatsappUrl && (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                <Button className="w-full">
                  <MessageCircle className="h-4 w-4" />
                  Share Order on WhatsApp
                </Button>
              </a>
            )}
            <Link to={ROUTE_PATHS.PRODUCTS} className="flex-1">
              <Button variant="outline" className="w-full">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </Card>
      </section>
    </>
  );
}
