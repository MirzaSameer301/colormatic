import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Minus, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, Card } from '@/components/ui';
import { SITE_CONFIG } from '@/config/site';
import { ArtworkUploader } from '@/features/products/ArtworkUploader';
import { CustomizationEngine } from '@/features/products/CustomizationEngine';
import { ProductCard } from '@/features/products/ProductCard';
import { ProductGallery } from '@/features/products/ProductGallery';
import { QuotationRequestForm } from '@/features/quotations/QuotationRequestForm';
import { ProductReviewsSection } from '@/features/reviews/ProductReviewsSection';
import { StarRating } from '@/features/reviews/StarRating';
import {
  calculateLinePricing,
  clampQuantity,
  getDefaultVariant,
} from '@/lib/pricingEngine';
import { getCategoryPath, getProductPath, ROUTE_PATHS } from '@/routes/routePaths';
import { getProductBySlug } from '@/services/productService';
import { getBulkProductRatingSummaries } from '@/services/reviewService';
import { useCartStore } from '@/stores/useCartStore';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/formatCurrency';

const AVAILABILITY_LABEL = {
  in_stock: { label: 'In Stock', variant: 'success' },
  made_to_order: { label: 'Made to Order', variant: 'accent' },
  out_of_stock: { label: 'Out of Stock', variant: 'danger' },
};

export default function ProductDetailPage({ onAddToCart }) {
  const { slug } = useParams();
  const addCartItem = useCartStore((state) => state.addItem);
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailError, setDetailError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [optionErrors, setOptionErrors] = useState({});
  const [artwork, setArtwork] = useState(null);
  const [reviewSummary, setReviewSummary] = useState(null);
  const [relatedRatings, setRelatedRatings] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'auto' });

    getProductBySlug(slug).then((res) => {
      if (!active) return;
      const item = res.data;
      setProduct(item);
      setRelated(res.related || []);
      setDetailError(res.error || '');
      setReviewSummary(null);
      if (res.related?.length) {
        getBulkProductRatingSummaries(res.related.map((r) => r.id)).then((map) => {
          if (active) setRelatedRatings(map);
        });
      } else {
        setRelatedRatings({});
      }
      if (item) {
        const defVariant = getDefaultVariant(item);
        setSelectedVariantId(defVariant?.id || null);
        setQuantity(Math.max(1, Number(item.min_order_quantity) || 1));

        // Pre-select first choice for required radio/select fields
        const defaults = {};
        for (const opt of item.product_customization_options || []) {
          if (opt.is_required && Array.isArray(opt.choices) && opt.choices.length > 0) {
            if (opt.input_type === 'radio' || opt.input_type === 'select' || opt.input_type === 'swatch') {
              defaults[opt.option_key] = opt.choices[0].value;
            }
          }
        }
        setSelectedOptions(defaults);
        setOptionErrors({});
        setArtwork(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug, retryKey]);

  const activeVariant = useMemo(() => {
    if (!product) return null;
    const list = (product.product_variants || []).filter((v) => v.is_active !== false);
    return list.find((v) => v.id === selectedVariantId) || list[0] || null;
  }, [product, selectedVariantId]);

  const pricing = useMemo(
    () =>
      calculateLinePricing({
        product,
        variant: activeVariant,
        selectedOptions,
        quantity,
      }),
    [product, activeVariant, selectedOptions, quantity]
  );

  if (loading) {
    return <LoadingState fullScreen label="Loading product details…" />;
  }

  if (detailError) {
    return (
      <section className="container py-20 text-center">
        <SeoHead title="Unable to Load Product" noindex />
        <h1 className="font-heading text-2xl font-bold text-ink">Could not load product</h1>
        <p className="mt-2 text-sm text-muted">Please check your connection and try again.</p>
        <Button className="mt-6" onClick={() => setRetryKey((value) => value + 1)}>Retry</Button>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="container py-20 text-center">
        <SeoHead title="Product Not Found" noindex />
        <h1 className="font-heading text-2xl font-bold text-ink">Product not found</h1>
        <p className="mt-2 text-sm text-muted">
          This product may have been archived or its link has changed.
        </p>
        <Link to={ROUTE_PATHS.PRODUCTS} className="mt-6 inline-block">
          <Button>Browse Catalogue</Button>
        </Link>
      </section>
    );
  }

  const isQuote = product.pricing_mode === 'quotation';
  const outOfStock = product.availability_status === 'out_of_stock';
  const availability = AVAILABILITY_LABEL[product.availability_status] || AVAILABILITY_LABEL.made_to_order;
  const minQty = Math.max(1, Number(product.min_order_quantity) || 1);
  const stepQty = Math.max(1, Number(product.quantity_step) || 1);
  const activeVariants = (product.product_variants || []).filter((v) => v.is_active !== false);
  const specEntries = Object.entries(product.specs || {});
  const tiers = Array.isArray(activeVariant?.tier_pricing) ? activeVariant.tier_pricing : [];

  const handleOptionChange = (key, value) => {
    setSelectedOptions((prev) => ({ ...prev, [key]: value }));
    setOptionErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleQuantityChange = (raw) => {
    setQuantity(clampQuantity(raw, product));
  };

  const handleAddToCart = () => {
    if (isQuote || outOfStock) return;

    const requiredOptions = (product.product_customization_options || []).filter(
      (opt) => (opt.applies_to === 'both' || opt.applies_to === 'fixed') && opt.is_required
    );
    const nextErrors = {};
    for (const opt of requiredOptions) {
      const val = selectedOptions[opt.option_key];
      if (val === undefined || val === null || val === '') {
        nextErrors[opt.option_key] = `${opt.label} is required`;
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setOptionErrors(nextErrors);
      toast.error('Please select all required options first.');
      return;
    }

    if (typeof onAddToCart === 'function') {
      onAddToCart({
        product,
        variant: activeVariant,
        selectedOptions,
        optionSummary: pricing.optionSummary,
        artwork,
        quantity,
        unitPrice: pricing.effectiveUnitPrice,
        flatAdjustments: pricing.flatAdjustments,
        lineTotal: pricing.lineTotal,
      });
      return;
    }

    const res = addCartItem({
      product,
      variant: activeVariant,
      selectedOptions,
      quantity,
      artwork,
    });

    if (!res.ok) {
      toast.error(res.error || 'Could not add item to cart.');
      return;
    }

    toast.success(`${product.name} added to your cart.`, {
      action: {
        label: 'View Cart',
        onClick: () => {
          window.location.assign(ROUTE_PATHS.CART);
        },
      },
    });
  };

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.short_description || product.description,
    offers:
      !isQuote && pricing.effectiveUnitPrice > 0
        ? {
            '@type': 'Offer',
            priceCurrency: 'PKR',
            price: pricing.effectiveUnitPrice,
            availability: outOfStock
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
          }
        : undefined,
    ...(reviewSummary && reviewSummary.reviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(reviewSummary.averageRating.toFixed(1)),
            reviewCount: reviewSummary.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_CONFIG.siteUrl },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.category?.name || 'Products',
        item: product.category?.slug
          ? `${SITE_CONFIG.siteUrl}${getCategoryPath(product.category.slug)}`
          : `${SITE_CONFIG.siteUrl}${ROUTE_PATHS.PRODUCTS}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `${SITE_CONFIG.siteUrl}${getProductPath(product.slug)}`,
      },
    ],
  };

  return (
    <>
      <SeoHead
        title={product.seo_title || product.name}
        description={product.seo_description || product.short_description || product.description}
        canonicalPath={getProductPath(product.slug)}
        jsonLd={[productJsonLd, breadcrumbJsonLd]}
      />

      <section className="container py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted">
          <Link to={ROUTE_PATHS.HOME} className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <Link to={ROUTE_PATHS.PRODUCTS} className="hover:text-ink">
            Products
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <Link to={getCategoryPath(product.category.slug)} className="hover:text-ink">
                {product.category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-ink">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="lg:sticky lg:top-24">
              <ProductGallery images={product.product_images || []} productName={product.name} />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={availability.variant}>{availability.label}</Badge>
                {isQuote ? (
                  <Badge variant="warning">Quotation Required</Badge>
                ) : (
                  (product.badges || []).map((badge) => (
                    <Badge key={badge} variant="neutral">
                      {badge}
                    </Badge>
                  ))
                )}
              </div>

              <h1 className="mt-3 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
                {product.name}
              </h1>

              <p className="mt-2 text-xs font-medium text-muted">
                SKU: <span className="text-ink">{activeVariant?.sku || product.sku}</span>
                {minQty > 1 && <span className="ml-3">Min Order: {minQty} units</span>}
              </p>

              <a
                href="#reviews"
                className="mt-2.5 inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-ink"
              >
                <StarRating
                  value={reviewSummary?.reviewCount > 0 ? reviewSummary.averageRating : 0}
                  size="sm"
                  label={
                    reviewSummary?.reviewCount > 0
                      ? `${reviewSummary.averageRating.toFixed(1)} out of 5 stars`
                      : 'No reviews yet'
                  }
                />
                {reviewSummary?.reviewCount > 0 ? (
                  <span className="tabular-nums">
                    <span className="font-semibold text-ink">
                      {reviewSummary.averageRating.toFixed(1)}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="underline-offset-2 hover:underline">
                      {reviewSummary.reviewCount}{' '}
                      {reviewSummary.reviewCount === 1 ? 'review' : 'reviews'}
                    </span>
                  </span>
                ) : (
                  <span className="underline-offset-2 hover:underline">
                    No reviews yet · Write a review
                  </span>
                )}
              </a>

              {!isQuote && (
                <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
                  <span className="font-heading text-3xl font-extrabold text-ink">
                    {formatCurrency(pricing.effectiveUnitPrice)}
                  </span>
                  <span className="text-sm text-muted">per unit</span>
                  {pricing.tierApplied && (
                    <Badge variant="success">Bulk discount applied</Badge>
                  )}
                </div>
              )}

              <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
                {product.description || product.short_description}
              </p>
            </div>

            <Card className="space-y-5">
              {isQuote ? (
                <QuotationRequestForm product={product} />
              ) : (
                <>
                  {activeVariants.length > 0 && (
                    <fieldset className="space-y-2.5">
                      <legend className="text-sm font-medium text-ink">
                        Size &amp; Material
                      </legend>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {activeVariants.map((variant) => {
                          const selected = activeVariant?.id === variant.id;
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              onClick={() => setSelectedVariantId(variant.id)}
                              className={cn(
                                'rounded-control border px-3.5 py-2.5 text-left transition-colors',
                                selected
                                  ? 'border-accent-hover bg-accent-soft'
                                  : 'border-border bg-surface hover:border-border-strong'
                              )}
                            >
                              <span className="block text-sm font-semibold text-ink">
                                {variant.label}
                              </span>
                              <span className="block text-xs text-muted">
                                {formatCurrency(variant.sale_price ?? variant.price)}/unit
                                {variant.size ? ` · ${variant.size}` : ''}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}

                  <CustomizationEngine
                    options={product.product_customization_options || []}
                    scope="fixed"
                    values={selectedOptions}
                    onChange={handleOptionChange}
                    errors={optionErrors}
                  />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="product-qty" className="text-sm font-medium text-ink">
                        Quantity
                      </label>
                      <span className="text-xs text-muted">
                        Min {minQty}
                        {stepQty > 1 ? ` · Step ${stepQty}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={quantity <= minQty}
                        onClick={() => handleQuantityChange(quantity - stepQty)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        id="product-qty"
                        type="number"
                        min={minQty}
                        step={stepQty}
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value) || minQty)}
                        onBlur={(e) => handleQuantityChange(e.target.value)}
                        className="h-11 w-28 rounded-control border border-border bg-surface px-3 text-center text-sm font-semibold text-ink focus:border-accent-hover focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => handleQuantityChange(quantity + stepQty)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {tiers.length > 0 && (
                    <div className="rounded-control border border-white/50 bg-white/45 p-3.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Bulk Savings
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                        {tiers.map((tier) => (
                          <div
                            key={tier.min_qty}
                            className={cn(
                              'rounded-control border px-2.5 py-2 text-center',
                              quantity >= Number(tier.min_qty)
                                ? 'border-success/40 bg-success-soft text-success font-semibold'
                                : 'border-border bg-surface text-ink'
                            )}
                          >
                            <span className="block">{tier.min_qty}+ units</span>
                            <span className="block font-bold">
                              {formatCurrency(tier.unit_price)}/u
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <ArtworkUploader
                    label={
                      product.requires_artwork
                        ? 'Upload Print Artwork (Recommended)'
                        : 'Upload Artwork (Optional)'
                    }
                    scope="order"
                    value={artwork}
                    onChange={setArtwork}
                  />

                  <div className="space-y-2 border-t border-border pt-4 text-sm">
                    <div className="flex justify-between text-muted">
                      <span>
                        {quantity} × {formatCurrency(pricing.effectiveUnitPrice)}
                      </span>
                      <span>{formatCurrency(pricing.effectiveUnitPrice * quantity)}</span>
                    </div>
                    {pricing.flatAdjustments > 0 && (
                      <div className="flex justify-between text-muted">
                        <span>Finishing / setup additions</span>
                        <span>{formatCurrency(pricing.flatAdjustments)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-border pt-2 font-heading text-lg font-extrabold text-ink">
                      <span>Estimated Total</span>
                      <span>{formatCurrency(pricing.lineTotal)}</span>
                    </div>
                    <p className="text-[11px] text-muted">
                      Final prices and delivery charges are revalidated server-side at checkout.
                    </p>
                  </div>

                  <Button
                    size="lg"
                    className="w-full"
                    disabled={outOfStock}
                    onClick={handleAddToCart}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {outOfStock ? 'Currently Out of Stock' : 'Add to Cart'}
                  </Button>
                </>
              )}
            </Card>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-control glass-solid p-3.5 text-xs text-muted">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>Nationwide delivery across Pakistan with protective packaging.</span>
              </div>
              <div className="flex items-start gap-2.5 rounded-control glass-solid p-3.5 text-xs text-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>Private artwork handling — never published or shared.</span>
              </div>
            </div>

            {specEntries.length > 0 && (
              <Card>
                <h2 className="font-heading text-base font-bold text-ink">Specifications</h2>
                <dl className="mt-3 divide-y divide-border text-sm">
                  {specEntries.map(([key, val]) => (
                    <div key={key} className="flex justify-between gap-4 py-2.5">
                      <dt className="text-muted">{key}</dt>
                      <dd className="text-right font-medium text-ink">{String(val)}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            )}
          </div>
        </div>

        <ProductReviewsSection product={product} onSummaryChange={setReviewSummary} />

        {related.length > 0 && (
          <div className="mt-16 border-t border-border pt-14">
            <h2 className="font-heading text-2xl font-extrabold text-ink">Related Products</h2>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  ratingSummary={relatedRatings[item.id] || null}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
