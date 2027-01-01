import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, PencilLine, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, SeoHead } from '@/components/common';
import { Button, Card, Modal } from '@/components/ui';
import { ArtworkUploader } from '@/features/products/ArtworkUploader';
import { CustomizationEngine } from '@/features/products/CustomizationEngine';
import { calculateAdvancePayment, calculateDeliveryFee } from '@/lib/pricingEngine';
import { getProductPath, ROUTE_PATHS } from '@/routes/routePaths';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { resolveCatalogImageUrl } from '@/services/storageService';
import { useCartStore } from '@/stores/useCartStore';
import { formatCurrency } from '@/utils/formatCurrency';

export default function CartPage() {
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const updateItemCustomization = useCartStore((state) => state.updateItemCustomization);
  const removeItem = useCartStore((state) => state.removeItem);
  const validatePersistedCart = useCartStore((state) => state.validatePersistedCart);
  const subtotal = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + (Number(item.estimatedLineTotal) || 0), 0)
  );
  const { deliverySettings } = useStoreSettings();

  const [editingItem, setEditingItem] = useState(null);
  const [editOptions, setEditOptions] = useState({});
  const [editArtwork, setEditArtwork] = useState(null);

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

  const deliveryFee = calculateDeliveryFee(subtotal, deliverySettings);
  const estimatedTotal = subtotal + deliveryFee;
  const { advanceAmount, remainingAmount } = calculateAdvancePayment(estimatedTotal);
  const freeThreshold = Number(deliverySettings?.free_delivery_threshold_pkr ?? 0);
  const remainingForFreeDelivery = Math.max(0, freeThreshold - subtotal);

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditOptions({ ...(item.selectedOptions || {}) });
    setEditArtwork(item.artwork || null);
  };

  const handleSaveCustomization = () => {
    if (!editingItem) return;
    updateItemCustomization(editingItem.key, {
      selectedOptions: editOptions,
      artwork: editArtwork,
    });
    toast.success('Customization updated.');
    setEditingItem(null);
  };

  return (
    <>
      <SeoHead title="Shopping Cart" noindex />

      <section className="container py-10 sm:py-14">
        <h1 className="font-heading text-3xl font-extrabold text-ink sm:text-4xl">Your Cart</h1>
        <p className="mt-2 text-sm text-muted">
          Review quantities, customizations, and artwork before checkout.
        </p>

        {items.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              description="Explore our printing catalogue to add fixed-price stationery, gifts, apparel, or standees."
              action={
                <Link to={ROUTE_PATHS.PRODUCTS}>
                  <Button>Browse Products</Button>
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {items.map((item) => {
                const imgUrl = resolveCatalogImageUrl(item.imagePath);
                const minQty = Math.max(1, Number(item.minOrderQuantity) || 1);
                const stepQty = Math.max(1, Number(item.quantityStep) || 1);
                const canEditOptions =
                  (item._pricingSnapshot?.product_customization_options || []).length > 0;

                return (
                  <Card key={item.key} className="flex flex-col gap-4 sm:flex-row">
                    <Link
                      to={getProductPath(item.productSlug)}
                      className="h-28 w-full shrink-0 overflow-hidden rounded-control border border-border bg-surface-muted sm:w-36"
                    >
                      <img
                        src={imgUrl}
                        alt={item.productName}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={getProductPath(item.productSlug)}
                            className="font-heading text-base font-bold text-ink hover:text-accent-hover"
                          >
                            {item.productName}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted">
                            SKU: {item.sku}
                            {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                          </p>
                          {(item.optionSummary || []).length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                              {item.optionSummary.map((opt) => (
                                <li key={opt.key}>
                                  <span className="font-medium text-ink">{opt.label}:</span>{' '}
                                  {opt.value}
                                </li>
                              ))}
                            </ul>
                          )}
                          {item.artwork && (
                            <p className="mt-1.5 text-xs font-medium text-success">
                              Artwork attached: {item.artwork.fileName}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            removeItem(item.key);
                            toast.info(`${item.productName} removed from cart.`);
                          }}
                          aria-label={`Remove ${item.productName}`}
                          className="rounded-control p-1.5 text-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.productName}`}
                            disabled={item.quantity <= minQty}
                            onClick={() => updateQuantity(item.key, item.quantity - stepQty)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[3.5rem] text-center text-sm font-semibold text-ink">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.productName}`}
                            onClick={() => updateQuantity(item.key, item.quantity + stepQty)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-[11px] text-muted">Min {minQty}</span>
                        </div>

                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-accent-hover"
                          >
                            <PencilLine className="h-3.5 w-3.5" />
                            {canEditOptions ? 'Edit options / artwork' : 'Update artwork'}
                          </button>
                          <div className="text-right">
                            <p className="font-heading text-base font-extrabold text-ink">
                              {formatCurrency(item.estimatedLineTotal)}
                            </p>
                            <p className="text-[11px] text-muted">
                              {formatCurrency(item.estimatedUnitPrice)}/unit
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            <div className="lg:col-span-4">
              <Card className="sticky top-24 space-y-4">
                <h2 className="font-heading text-lg font-bold text-ink">Order Summary</h2>

                {freeThreshold > 0 && (
                  <div className="rounded-control border border-white/50 bg-white/45 px-3.5 py-2.5 text-xs text-muted">
                    {remainingForFreeDelivery > 0 ? (
                      <>
                        Add <strong className="text-ink">{formatCurrency(remainingForFreeDelivery)}</strong>{' '}
                        more for free delivery across Pakistan.
                      </>
                    ) : (
                      <span className="font-medium text-success">
                        Your order qualifies for free nationwide delivery.
                      </span>
                    )}
                  </div>
                )}

                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-muted">
                    <dt>Subtotal (estimate)</dt>
                    <dd className="font-medium text-ink">{formatCurrency(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-muted">
                    <dt>Estimated Delivery</dt>
                    <dd className="font-medium text-ink">
                      {deliveryFee === 0 ? 'Free' : formatCurrency(deliveryFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-border pt-3 font-heading text-lg font-extrabold text-ink">
                    <dt>Estimated Total</dt>
                    <dd>{formatCurrency(estimatedTotal)}</dd>
                  </div>
                </dl>

                <div className="rounded-control border border-amber-700/25 bg-warning-soft p-3.5 text-xs text-ink">
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span>Advance Payment (30%)</span>
                    <span className="font-heading text-sm font-extrabold">{formatCurrency(advanceAmount)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-ink/80">
                    <span>Remaining Balance (70%)</span>
                    <span className="font-medium text-ink">{formatCurrency(remainingAmount)}</span>
                  </div>
                  <p className="mt-2 leading-relaxed text-ink/80">
                    This 30% advance amount is required to start order processing and will be
                    arranged with our team directly after you place your order.
                  </p>
                </div>

                <p className="text-[11px] text-muted">
                  Final amounts are revalidated against live Supabase catalog pricing when you
                  submit your order.
                </p>

                <Link to={ROUTE_PATHS.CHECKOUT} className="block">
                  <Button size="lg" className="w-full">
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </Card>
            </div>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={`Update ${editingItem?.productName || 'Item'}`}
        description="Adjust customization options or replace the attached print file."
      >
        {editingItem && (
          <div className="space-y-5">
            <CustomizationEngine
              options={editingItem._pricingSnapshot?.product_customization_options || []}
              scope="fixed"
              values={editOptions}
              onChange={(key, val) => setEditOptions((prev) => ({ ...prev, [key]: val }))}
            />
            <ArtworkUploader
              label="Artwork File (Optional)"
              scope="order"
              value={editArtwork}
              onChange={setEditArtwork}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditingItem(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveCustomization}>Save Changes</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
