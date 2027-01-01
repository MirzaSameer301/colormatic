export const ALLOWED_REVIEW_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_REVIEW_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
export const MAX_REVIEW_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_REVIEW_IMAGES = 4;

export const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export function validateReviewImageFile(file) {
  if (!file) return { valid: false, error: 'Please select an image file.' };
  if (file.size <= 0) return { valid: false, error: 'Selected image appears to be empty.' };
  if (file.size > MAX_REVIEW_IMAGE_BYTES) {
    return { valid: false, error: 'Each photo must be 5 MB or smaller.' };
  }

  const lowerName = String(file.name || '').trim().toLowerCase();
  const hasAllowedExtension = ALLOWED_REVIEW_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const mime = String(file.type || '').split(';')[0].trim().toLowerCase();
  const hasAllowedMime = ALLOWED_REVIEW_IMAGE_TYPES.includes(mime);

  if (!hasAllowedExtension || !hasAllowedMime) {
    return {
      valid: false,
      error: 'Please upload JPG, PNG, or WebP photos only.',
    };
  }

  return { valid: true, error: null };
}

export function validateReviewForm(values = {}) {
  const errors = {};
  const reviewerName = String(values.reviewer_name || '').trim();
  const reviewerCity = String(values.reviewer_city || '').trim();
  const rating = Number(values.rating);
  const title = String(values.title || '').trim();
  const comment = String(values.comment || '').trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Please select a star rating (1 to 5).';
  }
  if (reviewerName.length < 2 || reviewerName.length > 80) {
    errors.reviewer_name = 'Enter your name (2–80 characters).';
  }
  if (reviewerCity.length > 80) {
    errors.reviewer_city = 'City must be 80 characters or fewer.';
  }
  if (title.length > 120) {
    errors.title = 'Headline must be 120 characters or fewer.';
  }
  if (comment.length < 10) {
    errors.comment = 'Please write at least 10 characters about what you received.';
  } else if (comment.length > 2000) {
    errors.comment = 'Review text must be 2,000 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createEmptyRatingSummary(productId = null) {
  return {
    productId,
    reviewCount: 0,
    averageRating: 0,
    starCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    photoCount: 0,
  };
}

export function normalizeRatingSummaryRow(row) {
  if (!row) return createEmptyRatingSummary();
  return {
    productId: row.product_id || null,
    reviewCount: Number(row.review_count) || 0,
    averageRating: Number(row.average_rating) || 0,
    starCounts: {
      1: Number(row.star_1) || 0,
      2: Number(row.star_2) || 0,
      3: Number(row.star_3) || 0,
      4: Number(row.star_4) || 0,
      5: Number(row.star_5) || 0,
    },
    photoCount: Number(row.photo_count) || 0,
  };
}

export function computeRatingSummary(reviews = [], productId = null) {
  const approved = Array.isArray(reviews) ? reviews : [];
  if (approved.length === 0) return createEmptyRatingSummary(productId);

  const starCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let photoCount = 0;

  for (const review of approved) {
    const rating = Math.round(Number(review?.rating));
    if (rating >= 1 && rating <= 5) {
      starCounts[rating] += 1;
      sum += rating;
    }
    if (Array.isArray(review?.product_review_images)) {
      photoCount += review.product_review_images.length;
    }
  }

  const total = Object.values(starCounts).reduce((acc, n) => acc + n, 0);
  return {
    productId,
    reviewCount: total,
    averageRating: total > 0 ? Math.round((sum / total) * 100) / 100 : 0,
    starCounts,
    photoCount,
  };
}

export function sanitizeReviewImageUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

export function formatReviewDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
