import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui';
import { StarRating } from '@/features/reviews/StarRating';
import { getDisplayStartingPrice, getPrimaryImage } from '@/lib/pricingEngine';
import { getProductPath } from '@/routes/routePaths';
import { resolveCatalogImageUrl } from '@/services/storageService';
import { formatCurrency } from '@/utils/formatCurrency';

const AVAILABILITY_META = {
  in_stock: { label: 'In Stock', dotClass: 'bg-success' },
  made_to_order: { label: 'Made to Order', dotClass: 'bg-accent' },
  out_of_stock: { label: 'Out of Stock', dotClass: 'bg-danger' },
};

export function ProductCard({ product, ratingSummary = null }) {
  const primaryImage = getPrimaryImage(product);
  const imageUrl = resolveCatalogImageUrl(primaryImage?.storage_path);
  const isQuote = product.pricing_mode === 'quotation';
  const priceInfo = getDisplayStartingPrice(product);
  const availability = AVAILABILITY_META[product.availability_status] || AVAILABILITY_META.made_to_order;
  const primaryBadge = product.badges?.[0];

  return (
    <Link
      to={getProductPath(product.slug)}
      className="group relative flex flex-col overflow-hidden rounded-[24px] border border-white/70 bg-surface/90 p-3 transition-transform duration-300 ease-smooth hover:-translate-y-[6px]"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-muted">
        <img
          src={imageUrl}
          alt={primaryImage?.alt_text || product.name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {isQuote ? (
            <Badge variant="warning" className="bg-surface/95">
              Custom Quote
            </Badge>
          ) : primaryBadge ? (
            <Badge variant="solid" className="border-ink/90 bg-ink">
              {primaryBadge}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-1 pb-2 pt-4">
        {product.category?.name && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {product.category.name}
          </p>
        )}

        <h3 className="mt-1.5 font-heading text-base font-bold leading-snug text-ink transition-colors group-hover:text-accent-hover">
          {product.name}
        </h3>

        {product.short_description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
            {product.short_description}
          </p>
        )}

        {ratingSummary && ratingSummary.reviewCount > 0 && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted tabular-nums">
            <StarRating value={ratingSummary.averageRating} size="xs" />
            <span className="font-semibold text-ink">
              {ratingSummary.averageRating.toFixed(1)}
            </span>
            <span aria-hidden="true">·</span>
            <span>({ratingSummary.reviewCount})</span>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-3.5">
          <div>
            {isQuote ? (
              <p className="text-sm font-semibold text-accent-hover">Request Quotation</p>
            ) : priceInfo ? (
              <div className="flex flex-wrap items-baseline gap-1.5">
                {priceInfo.isRange && (
                  <span className="text-[11px] font-medium text-muted">From</span>
                )}
                <span className="font-heading text-base font-extrabold text-ink">
                  {formatCurrency(priceInfo.price)}
                </span>
                {priceInfo.compareAtPrice && (
                  <span className="text-xs text-muted line-through">
                    {formatCurrency(priceInfo.compareAtPrice)}
                  </span>
                )}
                {product.min_order_quantity > 1 && (
                  <span className="w-full text-[11px] text-muted">
                    MOQ {product.min_order_quantity} units
                  </span>
                )}
              </div>
            ) : (
              <p className="text-sm font-medium text-muted">Price on request</p>
            )}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted">
            <span className={`h-1.5 w-1.5 rounded-full ${availability.dotClass}`} aria-hidden="true" />
            {availability.label}
          </span>
        </div>
      </div>
      <span className="absolute bottom-3 left-3 right-3 translate-y-[calc(100%+1rem)] rounded-full bg-ink px-4 py-3 text-center text-sm font-bold text-cream transition-transform duration-200 group-hover:translate-y-0">
        Customize
      </span>
    </Link>
  );
}
