import { useEffect } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatReviewDate } from '@/lib/reviewValidation';
import { StarRating } from './StarRating';

export function ReviewLightbox({ photos = [], activeIndex = null, onClose, onNavigate }) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < photos.length;
  const current = isOpen ? photos[activeIndex] : null;
  const hasMultiple = photos.length > 1;

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      } else if (hasMultiple && event.key === 'ArrowRight') {
        onNavigate?.((activeIndex + 1) % photos.length);
      } else if (hasMultiple && event.key === 'ArrowLeft') {
        onNavigate?.((activeIndex - 1 + photos.length) % photos.length);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeIndex, hasMultiple, photos.length, onClose, onNavigate]);

  return (
    <AnimatePresence>
      {isOpen && current && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Customer review photo"
        >
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/85 backdrop-blur-sm"
            aria-hidden="true"
          />

          <m.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-surface shadow-elevated md:flex-row"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo viewer"
              className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink/80 text-white transition-colors hover:bg-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="relative flex aspect-square max-h-[70vh] flex-1 items-center justify-center bg-ink/95 md:aspect-[4/3]">
              <img
                src={current.url}
                alt={current.alt || 'Customer uploaded product photo'}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-full object-contain"
              />

              {hasMultiple && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => onNavigate?.((activeIndex - 1 + photos.length) % photos.length)}
                    className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-subtle transition-colors hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => onNavigate?.((activeIndex + 1) % photos.length)}
                    className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-subtle transition-colors hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink/75 px-3 py-1 text-xs font-medium text-white tabular-nums">
                    {activeIndex + 1} / {photos.length}
                  </span>
                </>
              )}
            </div>

            {(current.reviewerName || current.comment) && (
              <div className="flex w-full flex-col justify-between gap-4 border-t border-border p-5 md:w-72 md:border-l md:border-t-0">
                <div className="space-y-2.5">
                  {current.rating > 0 && <StarRating value={current.rating} size="sm" />}
                  {current.title && (
                    <h3 className="font-heading text-base font-bold leading-snug text-ink">
                      {current.title}
                    </h3>
                  )}
                  {current.comment && (
                    <p className="text-sm leading-relaxed text-ink/80">{current.comment}</p>
                  )}
                </div>

                <div className="border-t border-border pt-3 text-xs text-muted">
                  <span className="font-semibold text-ink">{current.reviewerName}</span>
                  {current.reviewerCity && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{current.reviewerCity}</span>
                    </>
                  )}
                  {current.createdAt && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{formatReviewDate(current.createdAt)}</span>
                    </>
                  )}
                </div>
              </div>
            )}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
