import { useCallback, useEffect, useMemo, useState } from 'react';
import { Camera, MessageSquarePlus, Star } from 'lucide-react';
import { Button, Card, Select } from '@/components/ui';
import {
  createEmptyRatingSummary,
  formatReviewDate,
} from '@/lib/reviewValidation';
import {
  getProductRatingSummary,
  getProductReviewPhotos,
  getProductReviews,
  resolveReviewImageUrl,
} from '@/services/reviewService';
import { cn } from '@/utils/cn';
import { ReviewFormModal } from './ReviewFormModal';
import { ReviewLightbox } from './ReviewLightbox';
import { StarRating } from './StarRating';

const PAGE_SIZE = 6;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Most Recent' },
  { value: 'highest', label: 'Highest Rated' },
  { value: 'lowest', label: 'Lowest Rated' },
];

export function ProductReviewsSection({ product, onSummaryChange }) {
  const productId = product?.id;
  const [summary, setSummary] = useState(() => createEmptyRatingSummary(productId));
  const [reviews, setReviews] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [galleryPhotos, setGalleryPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [error, setError] = useState('');

  const [starFilter, setStarFilter] = useState(null);
  const [withPhotosOnly, setWithPhotosOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [lightboxPhotos, setLightboxPhotos] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const loadSummaryAndPhotos = useCallback(async () => {
    if (!productId) return;
    const [sumRes, photoList] = await Promise.all([
      getProductRatingSummary(productId),
      getProductReviewPhotos(productId, 12),
    ]);
    const nextSummary = sumRes.data || createEmptyRatingSummary(productId);
    setSummary(nextSummary);
    setGalleryPhotos(photoList || []);
    onSummaryChange?.(nextSummary);
  }, [productId, onSummaryChange]);

  const loadReviews = useCallback(
    async ({ targetPage = 1, append = false } = {}) => {
      if (!productId) return;
      if (append) setListLoading(true);
      else setLoading(true);
      setError('');

      const res = await getProductReviews({
        productId,
        ratingFilter: starFilter,
        withPhotosOnly,
        sort,
        page: targetPage,
        pageSize: PAGE_SIZE,
      });

      if (res.error) {
        setError(res.error);
      } else {
        setReviews((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotalCount(res.totalCount || 0);
        setPage(targetPage);
      }

      setLoading(false);
      setListLoading(false);
    },
    [productId, starFilter, withPhotosOnly, sort]
  );

  useEffect(() => {
    setStarFilter(null);
    setWithPhotosOnly(false);
    setSort('newest');
    setPage(1);
    setReviews([]);
    loadSummaryAndPhotos();
  }, [productId, loadSummaryAndPhotos]);

  useEffect(() => {
    loadReviews({ targetPage: 1, append: false });
  }, [loadReviews]);

  const hasMore = reviews.length < totalCount;
  const hasActiveFilter = starFilter !== null || withPhotosOnly;

  const openLightbox = (photos, index) => {
    setLightboxPhotos(photos);
    setLightboxIndex(index);
  };

  const starRows = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((stars) => {
        const count = summary.starCounts?.[stars] || 0;
        const pct = summary.reviewCount > 0 ? Math.round((count / summary.reviewCount) * 100) : 0;
        return { stars, count, pct };
      }),
    [summary]
  );

  return (
    <section
      id="reviews"
      aria-labelledby="product-reviews-heading"
      className="mt-16 scroll-mt-24 border-t border-border pt-14"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="product-reviews-heading"
            className="font-heading text-2xl font-extrabold text-ink sm:text-3xl"
          >
            Customer Reviews
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Feedback and real received-order photos from ColorMatic buyers.
          </p>
        </div>

        <Button onClick={() => setFormOpen(true)}>
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          Write a Review
        </Button>
      </div>

      {/* Summary & 5-star breakdown */}
      <Card className="mt-7">
        <div className="grid gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-4 md:border-r md:border-border md:pr-6">
            {summary.reviewCount > 0 ? (
              <div className="space-y-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-heading text-5xl font-extrabold leading-none text-ink tabular-nums">
                    {summary.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm font-medium text-muted">out of 5</span>
                </div>
                <StarRating value={summary.averageRating} size="md" />
                <p className="text-sm text-muted tabular-nums">
                  {summary.reviewCount} {summary.reviewCount === 1 ? 'review' : 'reviews'}
                  {summary.photoCount > 0 && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>
                        {summary.photoCount} {summary.photoCount === 1 ? 'photo' : 'photos'}
                      </span>
                    </>
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <StarRating value={0} size="md" label="No ratings yet" />
                <p className="font-heading text-lg font-bold text-ink">No reviews yet</p>
                <p className="text-sm text-muted">
                  Ordered this item? Share a rating and a photo of what arrived.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2 md:col-span-8">
            {starRows.map((row) => {
              const isSelected = starFilter === row.stars;
              return (
                <button
                  key={row.stars}
                  type="button"
                  disabled={summary.reviewCount === 0}
                  onClick={() => setStarFilter(isSelected ? null : row.stars)}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-2 py-1 text-left text-xs transition-colors duration-150 disabled:cursor-default',
                    isSelected
                      ? 'bg-accent-soft font-semibold text-ink'
                      : summary.reviewCount > 0
                        ? 'hover:bg-surface-muted text-ink/80'
                        : 'text-muted'
                  )}
                >
                  <span className="inline-flex w-11 shrink-0 items-center gap-1 tabular-nums font-medium">
                    {row.stars}
                    <Star className="h-3 w-3 fill-[#c98a1c] text-[#c98a1c]" aria-hidden="true" />
                  </span>
                  <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
                    <span
                      className={cn(
                        'block h-full rounded-full transition-all duration-300',
                        isSelected ? 'bg-accent' : 'bg-[#c98a1c]'
                      )}
                      style={{ width: `${row.pct}%` }}
                    />
                  </span>
                  <span className="w-10 shrink-0 text-right tabular-nums text-muted">
                    {row.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Customer received-photo strip */}
      {galleryPhotos.length > 0 && (
        <div className="mt-8 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-heading text-base font-bold text-ink">
              Photos from buyers
            </h3>
            <span className="text-xs text-muted tabular-nums">
              {galleryPhotos.length} uploaded
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3">
            {galleryPhotos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => openLightbox(galleryPhotos, index)}
                className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
              >
                <img
                  src={photo.url}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filter & sort bar */}
      {summary.reviewCount > 0 && (
        <div className="mt-8 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStarFilter(null);
                setWithPhotosOnly(false);
              }}
              className={cn(
                'h-9 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors',
                !hasActiveFilter
                  ? 'bg-ink text-white'
                  : 'bg-surface/80 text-ink hover:bg-surface'
              )}
            >
              All ({summary.reviewCount})
            </button>

            <button
              type="button"
              onClick={() => setWithPhotosOnly((prev) => !prev)}
              aria-pressed={withPhotosOnly}
              className={cn(
                'inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors',
                withPhotosOnly
                  ? 'bg-ink text-white'
                  : 'bg-surface/80 text-ink hover:bg-surface'
              )}
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              With photos
            </button>

            {starFilter !== null && (
              <button
                type="button"
                onClick={() => setStarFilter(null)}
                className="h-9 whitespace-nowrap rounded-lg bg-accent-soft px-3.5 text-xs font-semibold text-ink hover:bg-accent/20"
              >
                {starFilter} star only ×
              </button>
            )}
          </div>

          <div className="w-full sm:w-44">
            <Select
              aria-label="Sort reviews"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              options={SORT_OPTIONS}
              className="h-10 text-sm"
            />
          </div>
        </div>
      )}

      {/* Review list */}
      <div className="mt-2">
        {loading ? (
          <div className="divide-y divide-border">
            {[1, 2].map((n) => (
              <div key={n} className="space-y-2.5 py-7">
                <div className="h-4 w-28 animate-pulse rounded bg-ink/10" />
                <div className="h-5 w-1/3 animate-pulse rounded bg-ink/10" />
                <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-ink/10" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-danger">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => loadReviews({ targetPage: 1, append: false })}
            >
              Retry
            </Button>
          </div>
        ) : reviews.length === 0 ? (
          <div className="py-12 text-center">
            {hasActiveFilter ? (
              <>
                <p className="font-heading text-lg font-bold text-ink">
                  No matching reviews
                </p>
                <p className="mt-1 text-sm text-muted">
                  Try clearing your star or photo filter to see all feedback.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-5"
                  onClick={() => {
                    setStarFilter(null);
                    setWithPhotosOnly(false);
                  }}
                >
                  Show All Reviews
                </Button>
              </>
            ) : (
              <>
                <p className="font-heading text-lg font-bold text-ink">
                  Be the first to review {product?.name}
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
                  Tell others about the print clarity, finish, and packaging — and attach photos of what you received.
                </p>
                <Button className="mt-5" onClick={() => setFormOpen(true)}>
                  Write the First Review
                </Button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-border">
              {reviews.map((review) => {
                const photos = (review.product_review_images || [])
                  .map((img) => ({
                    id: img.id,
                    url: resolveReviewImageUrl(img.storage_path),
                    alt: img.alt_text || `Photo uploaded by ${review.reviewer_name}`,
                    reviewerName: review.reviewer_name,
                    reviewerCity: review.reviewer_city,
                    rating: review.rating,
                    title: review.title,
                    comment: review.comment,
                    createdAt: review.created_at,
                  }))
                  .filter((p) => Boolean(p.url));

                return (
                  <article key={review.id} className="py-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                        <StarRating value={review.rating} size="sm" />
                        <span className="font-semibold text-ink">{review.reviewer_name}</span>
                        {review.reviewer_city && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{review.reviewer_city}</span>
                          </>
                        )}
                        {review.is_verified_purchase && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-success">Verified purchase</span>
                          </>
                        )}
                      </div>

                      <time
                        dateTime={review.created_at}
                        className="text-xs text-muted tabular-nums"
                      >
                        {formatReviewDate(review.created_at)}
                      </time>
                    </div>

                    {review.title && (
                      <h3 className="mt-2.5 font-heading text-base font-bold leading-snug text-ink">
                        {review.title}
                      </h3>
                    )}

                    <p className="mt-2 max-w-[70ch] whitespace-pre-line text-sm leading-relaxed text-ink/85 sm:text-[15px]">
                      {review.comment}
                    </p>

                    {photos.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2.5">
                        {photos.map((photo, index) => (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() => openLightbox(photos, index)}
                            className="group relative h-20 w-20 overflow-hidden rounded-xl border border-border bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink sm:h-24 sm:w-24"
                          >
                            <img
                              src={photo.url}
                              alt={photo.alt}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-4 text-center">
                <Button
                  variant="outline"
                  loading={listLoading}
                  onClick={() => loadReviews({ targetPage: page + 1, append: true })}
                >
                  Show More Reviews
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <ReviewFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        product={product}
        onSubmitted={() => {
          loadSummaryAndPhotos();
        }}
      />

      <ReviewLightbox
        photos={lightboxPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </section>
  );
}
