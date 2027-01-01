import { describe, expect, it } from 'vitest';
import {
  MAX_REVIEW_IMAGE_BYTES,
  computeRatingSummary,
  normalizeRatingSummaryRow,
  sanitizeReviewImageUrl,
  validateReviewForm,
  validateReviewImageFile,
} from './reviewValidation';

describe('validateReviewImageFile', () => {
  it('accepts JPG, PNG, and WebP photos under 5 MB', () => {
    expect(
      validateReviewImageFile({ name: 'received.jpg', type: 'image/jpeg', size: 250000 }).valid
    ).toBe(true);
    expect(
      validateReviewImageFile({ name: 'mug.png', type: 'image/png', size: 102400 }).valid
    ).toBe(true);
    expect(
      validateReviewImageFile({ name: 'hoodie.webp', type: 'image/webp', size: 500000 }).valid
    ).toBe(true);
  });

  it('rejects SVG, PDF, mismatched extensions, empty files, and oversized photos', () => {
    expect(
      validateReviewImageFile({ name: 'evil.svg', type: 'image/svg+xml', size: 1024 }).valid
    ).toBe(false);
    expect(
      validateReviewImageFile({ name: 'doc.pdf', type: 'application/pdf', size: 1024 }).valid
    ).toBe(false);
    expect(
      validateReviewImageFile({ name: 'spoof.jpg', type: 'image/svg+xml', size: 1024 }).valid
    ).toBe(false);
    expect(
      validateReviewImageFile({ name: 'empty.png', type: 'image/png', size: 0 }).valid
    ).toBe(false);
    expect(
      validateReviewImageFile({
        name: 'huge.jpg',
        type: 'image/jpeg',
        size: MAX_REVIEW_IMAGE_BYTES + 1,
      }).valid
    ).toBe(false);
  });
});

describe('validateReviewForm', () => {
  it('accepts a valid 5-star review payload', () => {
    const res = validateReviewForm({
      rating: 5,
      reviewer_name: 'Ayesha Khan',
      reviewer_city: 'Lahore',
      title: 'Sharp print quality',
      comment: 'The mug arrived well packed and the photo colors matched my design nicely.',
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual({});
  });

  it('rejects missing rating, short name, and short review text', () => {
    const res = validateReviewForm({
      rating: 0,
      reviewer_name: 'A',
      comment: 'Too short',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.rating).toBeTruthy();
    expect(res.errors.reviewer_name).toBeTruthy();
    expect(res.errors.comment).toBeTruthy();
  });

  it('rejects non-integer or out-of-range ratings', () => {
    expect(
      validateReviewForm({
        rating: 6,
        reviewer_name: 'Bilal',
        comment: 'Nice custom hoodie with thick fabric.',
      }).valid
    ).toBe(false);
    expect(
      validateReviewForm({
        rating: 3.5,
        reviewer_name: 'Bilal',
        comment: 'Nice custom hoodie with thick fabric.',
      }).valid
    ).toBe(false);
  });
});

describe('rating summaries', () => {
  it('computes average rating, star counts, and photo totals', () => {
    const summary = computeRatingSummary(
      [
        { rating: 5, product_review_images: [{ id: '1' }, { id: '2' }] },
        { rating: 4, product_review_images: [{ id: '3' }] },
        { rating: 5, product_review_images: [] },
      ],
      'prod-1'
    );
    expect(summary.reviewCount).toBe(3);
    expect(summary.averageRating).toBe(4.67);
    expect(summary.starCounts).toEqual({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 });
    expect(summary.photoCount).toBe(3);
  });

  it('normalizes RPC summary rows cleanly', () => {
    const normalized = normalizeRatingSummaryRow({
      product_id: 'abc',
      review_count: '4',
      average_rating: '4.50',
      star_1: '0',
      star_2: '0',
      star_3: '1',
      star_4: '0',
      star_5: '3',
      photo_count: '2',
    });
    expect(normalized).toEqual({
      productId: 'abc',
      reviewCount: 4,
      averageRating: 4.5,
      starCounts: { 1: 0, 2: 0, 3: 1, 4: 0, 5: 3 },
      photoCount: 2,
    });
  });
});

describe('sanitizeReviewImageUrl', () => {
  it('allows https, http, and single-slash relative URLs', () => {
    expect(sanitizeReviewImageUrl('https://cdn.example.com/a.jpg')).toBe(
      'https://cdn.example.com/a.jpg'
    );
    expect(sanitizeReviewImageUrl('/images/sample.jpg')).toBe('/images/sample.jpg');
  });

  it('blocks javascript:, data:, and protocol-relative URLs', () => {
    expect(sanitizeReviewImageUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeReviewImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe('');
    expect(sanitizeReviewImageUrl('//evil.example.com/x.jpg')).toBe('');
  });
});
