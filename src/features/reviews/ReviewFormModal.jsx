import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Modal, Textarea } from '@/components/ui';
import { validateReviewForm } from '@/lib/reviewValidation';
import { submitProductReview } from '@/services/reviewService';
import { ReviewImageUploader } from './ReviewImageUploader';
import { StarRatingInput } from './StarRating';

const INITIAL_FORM = {
  rating: 0,
  reviewer_name: '',
  reviewer_city: '',
  title: '',
  comment: '',
  images: [],
  website: '', // honeypot
};

export function ReviewFormModal({ open, onClose, product, onSubmitted }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState('');

  const resetAndClose = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError('');
    setSubmittedMessage('');
    onClose?.();
  };

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    setSubmitError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const validation = validateReviewForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitProductReview({
        product_id: product.id,
        reviewer_name: form.reviewer_name.trim(),
        reviewer_city: form.reviewer_city.trim(),
        rating: form.rating,
        title: form.title.trim(),
        comment: form.comment.trim(),
        images: form.images,
        website: form.website,
      });
      const message =
        result?.message ||
        'Thank you! Your review has been submitted and will appear once approved by our team.';
      setSubmittedMessage(message);
      toast.success('Review submitted for approval.');
      onSubmitted?.(result);
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : resetAndClose}
      title={submittedMessage ? 'Review Received' : 'Write a Review'}
      description={
        submittedMessage
          ? undefined
          : `Share your honest feedback for ${product?.name || 'this product'}.`
      }
      size="lg"
    >
      {submittedMessage ? (
        <div className="space-y-5 py-4 text-center">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h3 className="font-heading text-xl font-bold text-ink">
              Thanks for sharing your experience
            </h3>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-muted">
              {submittedMessage}
            </p>
          </div>
          <Button onClick={resetAndClose}>Back to Product</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Honeypot anti-spam field */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="review-website-field">Website</label>
            <input
              id="review-website-field"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(e) => updateField('website', e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="review-star-rating" className="block text-sm font-medium text-ink">
              Your rating
              <span className="ml-0.5 text-danger" aria-hidden="true">*</span>
            </label>
            <StarRatingInput
              id="review-star-rating"
              value={form.rating}
              onChange={(stars) => updateField('rating', stars)}
              error={errors.rating}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Your name"
              required
              maxLength={80}
              placeholder="e.g. Ayesha Khan"
              value={form.reviewer_name}
              onChange={(e) => updateField('reviewer_name', e.target.value)}
              error={errors.reviewer_name}
              disabled={submitting}
            />
            <Input
              label="City (optional)"
              maxLength={80}
              placeholder="e.g. Lahore, Karachi, Islamabad"
              value={form.reviewer_city}
              onChange={(e) => updateField('reviewer_city', e.target.value)}
              error={errors.reviewer_city}
              disabled={submitting}
            />
          </div>

          <Input
            label="Headline (optional)"
            maxLength={120}
            placeholder="Summarize your impression in one line"
            value={form.title}
            onChange={(e) => updateField('title', e.target.value)}
            error={errors.title}
            disabled={submitting}
          />

          <div className="space-y-1">
            <Textarea
              label="Your review"
              required
              rows={4}
              maxLength={2000}
              placeholder="How was the print quality, material finish, packaging, and delivery?"
              value={form.comment}
              onChange={(e) => updateField('comment', e.target.value)}
              error={errors.comment}
              disabled={submitting}
            />
            <p className="text-right text-xs text-muted tabular-nums">
              {form.comment.length} / 2000
            </p>
          </div>

          <ReviewImageUploader
            value={form.images}
            onChange={(nextImages) => updateField('images', nextImages)}
            disabled={submitting}
          />

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            >
              {submitError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              Reviews are checked briefly by our team before going live.
            </p>
            <div className="flex items-center gap-2.5">
              <Button variant="outline" onClick={resetAndClose} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Submit Review
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
