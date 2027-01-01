import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  createEmptyRatingSummary,
  normalizeRatingSummaryRow,
  sanitizeReviewImageUrl,
  validateReviewImageFile,
} from '@/lib/reviewValidation';

const REVIEW_MEDIA_BUCKET = 'review-media';

const PUBLIC_REVIEW_SELECT = `
  id,
  product_id,
  reviewer_name,
  reviewer_city,
  rating,
  title,
  comment,
  status,
  is_verified_purchase,
  created_at,
  product_review_images(id, storage_path, alt_text, display_order)
`;

function isMissingRelationError(error) {
  const code = String(error?.code || '');
  const msg = String(error?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST202' ||
    code === 'PGRST205' ||
    msg.includes('product_reviews') && msg.includes('does not exist') ||
    msg.includes('get_product_rating_summaries') && msg.includes('could not find')
  );
}

export function resolveReviewImageUrl(storagePath) {
  const raw = String(storagePath || '').trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    return sanitizeReviewImageUrl(raw);
  }
  if (!supabase) return '';
  const { data } = supabase.storage.from(REVIEW_MEDIA_BUCKET).getPublicUrl(raw);
  return sanitizeReviewImageUrl(data?.publicUrl || '');
}

export async function getProductRatingSummary(productId) {
  if (!productId || !isSupabaseConfigured || !supabase) {
    return { data: createEmptyRatingSummary(productId), error: null };
  }

  try {
    const { data, error } = await supabase.rpc('get_product_rating_summaries', {
      p_product_ids: [productId],
    });

    if (error) {
      if (isMissingRelationError(error)) {
        return { data: createEmptyRatingSummary(productId), error: null };
      }
      return { data: createEmptyRatingSummary(productId), error: error.message };
    }

    const row = Array.isArray(data) ? data[0] : null;
    return {
      data: row ? normalizeRatingSummaryRow(row) : createEmptyRatingSummary(productId),
      error: null,
    };
  } catch (err) {
    return { data: createEmptyRatingSummary(productId), error: err?.message || 'Unable to load ratings.' };
  }
}

export async function getBulkProductRatingSummaries(productIds = []) {
  const uniqueIds = [...new Set((productIds || []).filter(Boolean))];
  if (uniqueIds.length === 0 || !isSupabaseConfigured || !supabase) {
    return {};
  }

  try {
    const { data, error } = await supabase.rpc('get_product_rating_summaries', {
      p_product_ids: uniqueIds,
    });

    if (error || !Array.isArray(data)) {
      return {};
    }

    const map = {};
    for (const row of data) {
      if (row?.product_id) {
        map[row.product_id] = normalizeRatingSummaryRow(row);
      }
    }
    return map;
  } catch {
    return {};
  }
}

export async function getProductReviews({
  productId,
  ratingFilter = null,
  withPhotosOnly = false,
  sort = 'newest',
  page = 1,
  pageSize = 6,
} = {}) {
  if (!productId) {
    return { items: [], totalCount: 0, page, pageSize, error: null };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { items: [], totalCount: 0, page, pageSize, error: null };
  }

  try {
    let query = supabase
      .from('product_reviews')
      .select(PUBLIC_REVIEW_SELECT, { count: 'exact' })
      .eq('product_id', productId)
      .eq('status', 'approved');

    if (ratingFilter >= 1 && ratingFilter <= 5) {
      query = query.eq('rating', Number(ratingFilter));
    }

    switch (sort) {
      case 'highest':
        query = query.order('rating', { ascending: false }).order('created_at', { ascending: false });
        break;
      case 'lowest':
        query = query.order('rating', { ascending: true }).order('created_at', { ascending: false });
        break;
      case 'newest':
      default:
        query = query.order('created_at', { ascending: false });
        break;
    }

    const from = (Math.max(1, page) - 1) * pageSize;
    const to = from + (withPhotosOnly ? Math.max(pageSize * 4, 24) : pageSize) - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      if (isMissingRelationError(error)) {
        return { items: [], totalCount: 0, page, pageSize, error: null, schemaMissing: true };
      }
      return { items: [], totalCount: 0, page, pageSize, error: error.message };
    }

    let items = (data || []).map((review) => ({
      ...review,
      product_review_images: [...(review.product_review_images || [])].sort(
        (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
      ),
    }));

    let totalCount = count ?? items.length;

    if (withPhotosOnly) {
      items = items.filter((r) => r.product_review_images.length > 0);
      totalCount = items.length;
      items = items.slice(0, pageSize);
    }

    return { items, totalCount, page, pageSize, error: null };
  } catch (err) {
    return { items: [], totalCount: 0, page, pageSize, error: err?.message || 'Unable to load reviews.' };
  }
}

export async function getProductReviewPhotos(productId, limit = 12) {
  if (!productId || !isSupabaseConfigured || !supabase) return [];

  try {
    const { data, error } = await supabase
      .from('product_reviews')
      .select('id, reviewer_name, reviewer_city, rating, title, comment, created_at, product_review_images(id, storage_path, alt_text, display_order)')
      .eq('product_id', productId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(30);

    if (error || !Array.isArray(data)) return [];

    const photos = [];
    for (const review of data) {
      const sorted = [...(review.product_review_images || [])].sort(
        (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
      );
      for (const img of sorted) {
        const url = resolveReviewImageUrl(img.storage_path);
        if (!url) continue;
        photos.push({
          id: img.id,
          url,
          alt: img.alt_text || `Customer photo by ${review.reviewer_name}`,
          reviewerName: review.reviewer_name,
          reviewerCity: review.reviewer_city,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          createdAt: review.created_at,
        });
        if (photos.length >= limit) return photos;
      }
    }
    return photos;
  } catch {
    return [];
  }
}

export async function uploadReviewPhoto(file) {
  const validation = validateReviewImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Photo upload is temporarily unavailable. Please try again later.');
  }

  const { data: ticket, error: ticketError } = await supabase.functions.invoke(
    'create-review-media-upload-url',
    {
      body: {
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
      },
    }
  );

  if (ticketError || !ticket?.path || !ticket?.token) {
    let serverMessage = '';
    try {
      if (ticketError?.context && typeof ticketError.context.json === 'function') {
        const body = await ticketError.context.json();
        if (typeof body?.error === 'string') serverMessage = body.error;
      }
    } catch {
      // Ignore non-JSON errors
    }
    throw new Error(
      serverMessage ||
        'Photo upload service is unavailable right now. You can still submit your review without photos.'
    );
  }

  const { error: uploadError } = await supabase.storage
    .from(REVIEW_MEDIA_BUCKET)
    .uploadToSignedUrl(ticket.path, ticket.token, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Failed to upload review photo.');
  }

  return {
    storage_path: ticket.path,
    previewUrl: resolveReviewImageUrl(ticket.path),
    fileName: file.name,
    size: file.size,
  };
}

export async function submitProductReview(payload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Review service is not configured right now.');
  }

  const { data, error } = await supabase.functions.invoke('submit-review', {
    body: {
      product_id: payload.product_id,
      reviewer_name: payload.reviewer_name,
      reviewer_city: payload.reviewer_city || null,
      rating: Number(payload.rating),
      title: payload.title || null,
      comment: payload.comment,
      images: (payload.images || []).map((img) => ({
        storage_path: img.storage_path,
      })),
      website: payload.website || '',
    },
  });

  if (error) {
    let serverMessage = '';
    try {
      if (error?.context && typeof error.context.json === 'function') {
        const body = await error.context.json();
        if (typeof body?.error === 'string') serverMessage = body.error;
      }
    } catch {
      // Ignore non-JSON errors
    }
    throw new Error(
      serverMessage ||
        'Could not submit your review right now. Please try again in a moment.'
    );
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}
