import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, ShieldCheck, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, GlassPanel, Input, Select } from '@/components/ui';
import { ReviewLightbox } from '@/features/reviews/ReviewLightbox';
import { StarRating } from '@/features/reviews/StarRating';
import { formatReviewDate } from '@/lib/reviewValidation';
import { getProductPath } from '@/routes/routePaths';
import {
  deleteAdminReview,
  deleteAdminReviewImage,
  getAdminReviews,
  toggleVerifiedPurchase,
  updateReviewStatus,
} from '@/services/adminReviewService';
import { resolveReviewImageUrl } from '@/services/reviewService';

const STATUS_BADGE_MAP = {
  pending: { label: 'Pending', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
};

const VALID_STATUSES = ['all', 'pending', 'approved', 'rejected'];

export default function AdminReviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'all';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(
    VALID_STATUSES.includes(initialStatus) ? initialStatus : 'all'
  );
  const [rating, setRating] = useState('all');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [lightboxPhotos, setLightboxPhotos] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getAdminReviews({ search, status, rating, page, pageSize });
      setItems(result.items);
      setTotalCount(result.totalCount);
    } catch (err) {
      const message = err?.message || 'Unable to load reviews.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [search, status, rating, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusFilter = (nextStatus) => {
    setPage(1);
    setStatus(nextStatus);
    const nextParams = new URLSearchParams(searchParams);
    if (nextStatus === 'all') nextParams.delete('status');
    else nextParams.set('status', nextStatus);
    setSearchParams(nextParams, { replace: true });
  };

  const handleModeration = async (reviewId, nextStatus) => {
    setBusyId(reviewId);
    try {
      await updateReviewStatus(reviewId, nextStatus);
      toast.success(
        nextStatus === 'approved'
          ? 'Review approved and now live on the storefront.'
          : nextStatus === 'rejected'
            ? 'Review rejected and hidden from the storefront.'
            : 'Review moved back to pending.'
      );
      await load();
    } catch (err) {
      toast.error(err?.message || 'Unable to update review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVerified = async (review) => {
    setBusyId(review.id);
    try {
      const next = !review.is_verified_purchase;
      await toggleVerifiedPurchase(review.id, next);
      toast.success(next ? 'Marked as verified purchase.' : 'Removed verified badge.');
      await load();
    } catch (err) {
      toast.error(err?.message || 'Unable to update verification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReview = async (review) => {
    setBusyId(review.id);
    try {
      const paths = (review.product_review_images || []).map((img) => img.storage_path);
      await deleteAdminReview(review.id, paths);
      toast.success('Review deleted.');
      await load();
    } catch (err) {
      toast.error(err?.message || 'Unable to delete review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemovePhoto = async (reviewId, img) => {
    setBusyId(reviewId);
    try {
      await deleteAdminReviewImage(img.id, img.storage_path);
      toast.success('Photo removed from review.');
      await load();
    } catch (err) {
      toast.error(err?.message || 'Unable to remove photo.');
    } finally {
      setBusyId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="transition-opacity duration-200">
      <SeoHead title="Manage Reviews" noindex />

      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Moderation</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            Product Reviews
          </h1>
        </div>
        {!loading && (
          <p className="text-xs font-medium text-ink opacity-75 tabular-nums">
            {totalCount.toLocaleString('en-PK')} review{totalCount === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <GlassPanel variant="solid" className="mt-6 overflow-hidden rounded-card">
        <div className="grid gap-3 border-b border-white/45 p-4 md:grid-cols-12">
          <div className="space-y-1.5 md:col-span-6">
            <label htmlFor="reviews-search" className="block text-sm font-medium text-ink">
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                id="reviews-search"
                className="pl-10"
                placeholder="Reviewer name, city, headline, or review text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <Select
              label="Status"
              value={status}
              onChange={(e) => handleStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending approval</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </Select>
          </div>

          <div className="md:col-span-3">
            <Select
              label="Star Rating"
              value={rating}
              onChange={(e) => {
                setPage(1);
                setRating(e.target.value);
              }}
            >
              <option value="all">All ratings</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </Select>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading reviews…" />
        ) : error ? (
          <div className="p-6">
            <EmptyState
              title="Unable to load reviews"
              description={error}
              action={
                <Button variant="outline" onClick={load}>
                  Retry
                </Button>
              }
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No reviews found"
              description="Customer reviews submitted from product pages will appear here for approval."
            />
          </div>
        ) : (
          <div className="divide-y divide-white/45">
            {items.map((review) => {
              const badge = STATUS_BADGE_MAP[review.status] || STATUS_BADGE_MAP.pending;
              const isBusy = busyId === review.id;
              const photos = (review.product_review_images || [])
                .map((img) => ({
                  ...img,
                  url: resolveReviewImageUrl(img.storage_path),
                  alt: img.alt_text || `Photo by ${review.reviewer_name}`,
                  reviewerName: review.reviewer_name,
                  reviewerCity: review.reviewer_city,
                  rating: review.rating,
                  title: review.title,
                  comment: review.comment,
                  createdAt: review.created_at,
                }))
                .filter((p) => Boolean(p.url));

              return (
                <article key={review.id} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StarRating value={review.rating} size="sm" />
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                        {review.is_verified_purchase && (
                          <span className="text-xs font-semibold text-success">
                            Verified purchase
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        <span className="font-semibold text-ink">{review.reviewer_name}</span>
                        {review.reviewer_city && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{review.reviewer_city}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatReviewDate(review.created_at)}</span>
                        {review.product?.name && (
                          <>
                            <span aria-hidden="true">·</span>
                            <Link
                              to={getProductPath(review.product.slug)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-accent-hover hover:underline"
                            >
                              {review.product.name}
                            </Link>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {review.status !== 'approved' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleModeration(review.id, 'approved')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-success px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve
                        </button>
                      )}
                      {review.status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleModeration(review.id, 'rejected')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleVerified(review)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-white/60 px-3 text-xs font-medium text-ink hover:bg-white disabled:opacity-50"
                        title="Toggle Verified Purchase label"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {review.is_verified_purchase ? 'Unverify' : 'Verify'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteReview(review)}
                        aria-label="Delete review"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-danger/30 bg-danger-soft text-danger hover:bg-danger hover:text-white disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {review.title && (
                    <h3 className="font-heading text-base font-bold text-ink">{review.title}</h3>
                  )}

                  <p className="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-ink/85">
                    {review.comment}
                  </p>

                  {photos.length > 0 && (
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {photos.map((photo, index) => (
                        <div
                          key={photo.id}
                          className="group relative h-20 w-20 overflow-hidden rounded-xl border border-border bg-surface-muted"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setLightboxPhotos(photos);
                              setLightboxIndex(index);
                            }}
                            className="h-full w-full"
                          >
                            <img
                              src={photo.url}
                              alt={photo.alt}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRemovePhoto(review.id, photo)}
                            aria-label="Remove photo"
                            className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink/80 text-white hover:bg-danger disabled:opacity-40"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {totalCount > pageSize && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/45 p-4">
            <p className="text-xs text-ink opacity-75 tabular-nums">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page * pageSize >= totalCount}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </GlassPanel>

      <ReviewLightbox
        photos={lightboxPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}
