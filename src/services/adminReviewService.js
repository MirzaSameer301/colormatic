import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const ADMIN_REVIEW_SELECT = `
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
  updated_at,
  product:products(id, name, slug),
  product_review_images(id, storage_path, alt_text, display_order)
`;

function ensureClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

export async function getAdminReviews({
  search = '',
  status = 'all',
  rating = 'all',
  page = 1,
  pageSize = 20,
} = {}) {
  const client = ensureClient();

  let query = client
    .from('product_reviews')
    .select(ADMIN_REVIEW_SELECT, { count: 'exact' })
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }
  if (rating && rating !== 'all') {
    query = query.eq('rating', Number(rating));
  }
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[,%()]/g, '');
    query = query.or(
      `reviewer_name.ilike.%${escaped}%,title.ilike.%${escaped}%,comment.ilike.%${escaped}%,reviewer_city.ilike.%${escaped}%`
    );
  }

  const from = (Math.max(1, page) - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) {
    throw new Error(error.message || 'Unable to load reviews.');
  }

  const items = (data || []).map((row) => ({
    ...row,
    product_review_images: [...(row.product_review_images || [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    ),
  }));

  return { items, totalCount: count ?? items.length, page, pageSize };
}

export async function getPendingReviewCount() {
  if (!isSupabaseConfigured || !supabase) return 0;
  try {
    const { count, error } = await supabase
      .from('product_reviews')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending');
    if (error) return 0;
    return count || 0;
  } catch {
    return 0;
  }
}

export async function updateReviewStatus(reviewId, nextStatus) {
  const client = ensureClient();
  if (!['pending', 'approved', 'rejected'].includes(nextStatus)) {
    throw new Error('Invalid review status.');
  }

  const { data, error } = await client
    .from('product_reviews')
    .update({ status: nextStatus })
    .eq('id', reviewId)
    .select('id, status')
    .single();

  if (error) {
    throw new Error(error.message || 'Unable to update review status.');
  }
  return data;
}

export async function toggleVerifiedPurchase(reviewId, isVerified) {
  const client = ensureClient();
  const { data, error } = await client
    .from('product_reviews')
    .update({ is_verified_purchase: Boolean(isVerified) })
    .eq('id', reviewId)
    .select('id, is_verified_purchase')
    .single();

  if (error) {
    throw new Error(error.message || 'Unable to update verification badge.');
  }
  return data;
}

export async function deleteAdminReview(reviewId, storagePaths = []) {
  const client = ensureClient();
  const { error } = await client
    .from('product_reviews')
    .delete()
    .eq('id', reviewId);

  if (error) {
    throw new Error(error.message || 'Unable to delete review.');
  }

  const safePaths = (storagePaths || []).filter((p) =>
    /^reviews\/[0-9a-f-]+\.(jpg|jpeg|png|webp)$/i.test(String(p || ''))
  );
  if (safePaths.length > 0) {
    await client.storage.from('review-media').remove(safePaths);
  }
}

export async function deleteAdminReviewImage(imageId, storagePath) {
  const client = ensureClient();
  const { error } = await client
    .from('product_review_images')
    .delete()
    .eq('id', imageId);

  if (error) {
    throw new Error(error.message || 'Unable to remove photo.');
  }

  if (/^reviews\/[0-9a-f-]+\.(jpg|jpeg|png|webp)$/i.test(String(storagePath || ''))) {
    await client.storage.from('review-media').remove([storagePath]);
  }
}

export function subscribeToAdminReviews(onChange) {
  if (!isSupabaseConfigured || !supabase || typeof onChange !== 'function') return null;

  return supabase
    .channel('admin-product-reviews')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'product_reviews' },
      onChange
    )
    .subscribe();
}
