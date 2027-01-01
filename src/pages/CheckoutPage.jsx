import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, SeoHead } from '@/components/common';
import { Button, Card, Input, Textarea } from '@/components/ui';
import { PAYMENT_METHODS } from '@/config/constants';
import { ArtworkUploader } from '@/features/products/ArtworkUploader';
import { calculateAdvancePayment, calculateDeliveryFee } from '@/lib/pricingEngine';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { createOrder, createSubmissionKey } from '@/services/orderService';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { useCartStore } from '@/stores/useCartStore';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/formatCurrency';

const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().min(7, 'Enter a valid phone number'),
  whatsapp: z.string().trim().optional(),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')).optional(),
  city: z.string().trim().min(2, 'Delivery city is required'),
  delivery_address: z.string().trim().min(5, 'Enter complete street address'),
  order_notes: z.string().trim().optional(),
  payment_method: z.enum(['cod', 'bank_transfer'], {
    errorMap: () => ({ message: 'Select a payment method' }),
  }),
  terms_accepted: z.literal(true, {
    errorMap: () => ({ message: 'Please accept the Terms & Conditions to proceed' }),
  }),
});

export default function CheckoutPage() {
  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const validatePersistedCart = useCartStore((state) => state.validatePersistedCart);
  const subtotal = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + (Number(item.estimatedLineTotal) || 0), 0)
  );

  // Unique idempotency key per checkout attempt prevents double submissions
  const submissionKeyRef = useRef(createSubmissionKey());
  const { deliverySettings, paymentMethods: paymentConfig } = useStoreSettings();
  const [extraArtwork, setExtraArtwork] = useState(null);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let active = true;
    validatePersistedCart()
      .then((result) => {
        if (active && result.removedCount > 0) {
          toast.info(`${result.removedCount} unavailable or outdated cart item${result.removedCount === 1 ? ' was' : 's were'} removed.`);
        }
      })
      .catch((error) => {
        if (active) toast.error(error?.message || 'Could not validate saved cart items.');
      });

    return () => {
      active = false;
    };
  }, [validatePersistedCart]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customer_name: '',
      phone: '',
      whatsapp: '',
      email: '',
      city: '',
      delivery_address: '',
      order_notes: '',
      payment_method: 'cod',
      terms_accepted: false,
    },
  });

  const selectedMethod = watch('payment_method');
  const deliveryFee = calculateDeliveryFee(subtotal, deliverySettings);
  const estimatedTotal = subtotal + deliveryFee;
  const { advanceAmount, remainingAmount } = calculateAdvancePayment(estimatedTotal);

  if (items.length === 0) {
    return (
      <section className="container py-16">
        <SeoHead title="Checkout" noindex />
        <EmptyState
          title="Your cart is empty"
          description="Add fixed-price printing products to your cart before checking out."
          action={
            <Link to={ROUTE_PATHS.PRODUCTS}>
              <Button>Browse Products</Button>
            </Link>
          }
        />
      </section>
    );
  }

  const availableMethods = PAYMENT_METHODS.filter(
    (m) => paymentConfig?.[m.id]?.enabled !== false
  );

  const onSubmit = async (values) => {
    setSubmitError('');

    const cartCheck = await validatePersistedCart();
    if (cartCheck.removedCount > 0) {
      const msg = 'Unavailable or outdated cart items were removed. Review your cart before continuing.';
      setSubmitError(msg);
      toast.error(msg);
      return;
    }

    // Validate minimum order quantities locally before calling server
    for (const item of items) {
      if (item.quantity < item.minOrderQuantity) {
        const msg = `${item.productName} requires a minimum quantity of ${item.minOrderQuantity}.`;
        setSubmitError(msg);
        toast.error(msg);
        return;
      }
    }

    try {
      // Never send prices from browser — server recomputes authoritative PKR totals
      const response = await createOrder({
        customer_name: values.customer_name,
        phone: values.phone,
        whatsapp: values.whatsapp || values.phone,
        email: values.email || null,
        city: values.city,
        delivery_address: values.delivery_address,
        order_notes: values.order_notes || null,
        payment_method: values.payment_method,
        terms_accepted: values.terms_accepted,
        submission_key: submissionKeyRef.current,
        artwork_paths: extraArtwork?.path ? [extraArtwork.path] : [],
        items: items.map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
          quantity: item.quantity,
          selected_options: item.selectedOptions || {},
          artwork_path: item.artwork?.path || null,
        })),
      });

      clearCart();
      sessionStorage.setItem('colormatic-last-order-key', submissionKeyRef.current);
      toast.success(`Order ${response.orderNumber} placed successfully.`);
      navigate(ROUTE_PATHS.ORDER_SUCCESS, {
        replace: true,
        state: {
          order: response,
          submissionKey: submissionKeyRef.current,
        },
      });
      submissionKeyRef.current = createSubmissionKey();
    } catch (err) {
      setSubmitError(err?.message || 'Unable to complete your order right now.');
      toast.error('Order could not be submitted.');
    }
  };

  return (
    <>
      <SeoHead title="Checkout" noindex />

      <section className="container py-10 sm:py-14">
        <h1 className="font-heading text-3xl font-extrabold text-ink sm:text-4xl">Checkout</h1>
        <p className="mt-2 text-sm text-muted">
          Manual payment methods only — online card payments are not integrated yet.
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="mt-8 grid gap-8 lg:grid-cols-12"
        >
          <div className="space-y-6 lg:col-span-7">
            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-ink">Customer &amp; Delivery Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  required
                  error={errors.customer_name?.message}
                  {...register('customer_name')}
                />
                <Input
                  label="Phone Number"
                  required
                  placeholder="03XX-XXXXXXX"
                  error={errors.phone?.message}
                  {...register('phone')}
                />
                <Input
                  label="WhatsApp Number"
                  placeholder="Defaults to phone"
                  error={errors.whatsapp?.message}
                  {...register('whatsapp')}
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="Optional"
                  error={errors.email?.message}
                  {...register('email')}
                />
              </div>
              <Input
                label="City"
                required
                placeholder="e.g. Islamabad, Rawalpindi, Lahore, Karachi"
                error={errors.city?.message}
                {...register('city')}
              />
              <Textarea
                label="Delivery Address"
                required
                rows={3}
                placeholder="House/office number, street, sector/phase, nearby landmark…"
                error={errors.delivery_address?.message}
                {...register('delivery_address')}
              />
              <Textarea
                label="Order Notes (Optional)"
                rows={2}
                placeholder="Any delivery timing or printing instructions…"
                error={errors.order_notes?.message}
                {...register('order_notes')}
              />
            </Card>

            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-ink">
                Additional Artwork (Optional)
              </h2>
              <p className="text-xs text-muted">
                Already attached artwork per product? You can skip this or upload a combined ZIP/PDF
                brief below.
              </p>
              <ArtworkUploader
                label="Order-Level Artwork"
                scope="order"
                value={extraArtwork}
                onChange={setExtraArtwork}
              />
            </Card>

            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-ink">Payment Method</h2>
              <div className="space-y-3">
                {availableMethods.map((method) => {
                  const selected = selectedMethod === method.id;
                  return (
                    <label
                      key={method.id}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-control border p-4 transition-colors',
                        selected
                          ? 'border-accent-hover bg-accent-soft/60'
                          : 'border-border bg-surface hover:border-border-strong'
                      )}
                    >
                      <input
                        type="radio"
                        value={method.id}
                        className="mt-1 h-4 w-4 accent-accent"
                        {...register('payment_method')}
                      />
                      <div>
                        <span className="block text-sm font-semibold text-ink">
                          {paymentConfig?.[method.id]?.label || method.label}
                        </span>
                        <span className="block text-xs text-muted">{method.description}</span>
                        {method.id === 'bank_transfer' && (
                          paymentConfig?.bank_transfer?.configured ? (
                            <span className="mt-1.5 block space-y-0.5 text-[11px] text-ink/80">
                              <span className="block font-medium">
                                {paymentConfig.bank_transfer.bank_name} · {paymentConfig.bank_transfer.account_title}
                              </span>
                              <span className="block">
                                Account #: {paymentConfig.bank_transfer.account_number}
                                {paymentConfig.bank_transfer.iban ? ` · IBAN: ${paymentConfig.bank_transfer.iban}` : ''}
                              </span>
                              {paymentConfig.bank_transfer.instructions && (
                                <span className="block text-muted">
                                  {paymentConfig.bank_transfer.instructions}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="mt-1 block text-[11px] font-medium text-warning">
                              Bank account details will be shared by our team upon order
                              confirmation.
                            </span>
                          )
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
              {errors.payment_method && (
                <p className="text-xs font-medium text-danger">{errors.payment_method.message}</p>
              )}

              <div className="rounded-control border border-amber-700/25 bg-warning-soft p-4 text-xs leading-relaxed text-ink">
                <p className="font-semibold">30% Advance Payment Required</p>
                <p className="mt-1 text-ink/80">
                  An advance payment of <strong>{formatCurrency(advanceAmount)}</strong> (30% of the
                  total) is required to start order processing. Our team will contact you via
                  WhatsApp or phone after you place the order to arrange this payment. The remaining{' '}
                  <strong>{formatCurrency(remainingAmount)}</strong> (70%) is payable after
                  processing / on delivery.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-3 border-t border-border pt-4">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded accent-accent"
                  {...register('terms_accepted')}
                />
                <span className="text-xs leading-relaxed text-muted">
                  I agree to the{' '}
                  <Link
                    to={ROUTE_PATHS.TERMS}
                    target="_blank"
                    className="font-semibold text-ink underline"
                  >
                    Terms &amp; Conditions
                  </Link>{' '}
                  and understand that prices are revalidated server-side when my order is placed.
                </span>
              </label>
              {errors.terms_accepted && (
                <p className="text-xs font-medium text-danger">{errors.terms_accepted.message}</p>
              )}
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card className="sticky top-24 space-y-5">
              <h2 className="font-heading text-lg font-bold text-ink">Order Summary</h2>

              <ul className="divide-y divide-border text-sm">
                {items.map((item) => (
                  <li key={item.key} className="flex justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{item.productName}</p>
                      <p className="text-xs text-muted">
                        Qty {item.quantity}
                        {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold text-ink">
                      {formatCurrency(item.estimatedLineTotal)}
                    </p>
                  </li>
                ))}
              </ul>

              <dl className="space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between text-muted">
                  <dt>Subtotal (estimate)</dt>
                  <dd className="text-ink">{formatCurrency(subtotal)}</dd>
                </div>
                <div className="flex justify-between text-muted">
                  <dt>Delivery ({deliverySettings.estimated_days_label})</dt>
                  <dd className="text-ink">
                    {deliveryFee === 0 ? 'Free' : formatCurrency(deliveryFee)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 font-heading text-lg font-extrabold text-ink">
                  <dt>Estimated Total</dt>
                  <dd>{formatCurrency(estimatedTotal)}</dd>
                </div>
              </dl>

              <div className="space-y-3 rounded-control border border-amber-700/25 bg-warning-soft p-4 text-sm text-ink">
                <Input
                  label="Advance Payment Required (30%)"
                  readOnly
                  value={formatCurrency(advanceAmount)}
                  hint="Auto-calculated. Required to start order processing."
                  className="bg-white/80 font-heading font-extrabold text-ink"
                />
                <div className="flex items-center justify-between text-xs text-ink/80">
                  <span>Remaining Payment (70%)</span>
                  <span className="font-semibold text-ink">{formatCurrency(remainingAmount)}</span>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-control border border-danger/30 bg-danger-soft px-4 py-3 text-xs font-medium text-danger"
                >
                  {submitError}
                </div>
              )}

              <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
                <Lock className="h-4 w-4" />
                Place Order
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Server-validated pricing &amp; duplicate-submission protection
              </p>
            </Card>
          </div>
        </form>
      </section>
    </>
  );
}
