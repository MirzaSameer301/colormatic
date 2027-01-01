// Supabase Edge Function: submit-review
// Validates customer product reviews with honeypot, IP-hash rate limiting,
// active product lookup, and review-media photo verification before inserting
// as status = 'pending' for admin moderation.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const MAX_IMAGES = 4;
const MAX_PER_IP_15M = 5;
const MAX_PER_PRODUCT_IP_60M = 3;

function getCorsHeaders(req: Request) {
  const configured = (Deno.env.get('ALLOWED_ORIGIN') || '').trim();
  const origin = req.headers.get('origin') || '';
  let allowOrigin = '*';
  if (configured) {
    const allowed = configured
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
    allowOrigin = origin && allowed.includes(origin) ? origin : allowed[0] || '*';
  }
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim())
  );
}

function isValidReviewPhotoPath(path: string): boolean {
  return /^reviews\/[0-9a-f-]+\.(jpg|jpeg|png|webp)$/i.test(path);
}

async function hashIp(ip: string): Promise<string | null> {
  if (!ip) return null;
  const encoder = new TextEncoder();
  const data = encoder.encode(`colormatic-review:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function reviewPhotoExists(admin: any, path: string): Promise<boolean> {
  const lastSlash = path.lastIndexOf('/');
  const prefix = path.slice(0, lastSlash);
  const fileName = path.slice(lastSlash + 1);
  const { data, error } = await admin.storage
    .from('review-media')
    .list(prefix, { search: fileName, limit: 10 });
  return !error && Array.isArray(data) && data.some((obj) => obj.name === fileName);
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();

    // Honeypot field: reject bots without saving spam.
    if (body?.website && String(body.website).trim().length > 0) {
      return new Response(JSON.stringify({ error: 'Review could not be processed.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const productId = String(body?.product_id || '').trim();
    const reviewerName = String(body?.reviewer_name || '').trim();
    const reviewerCity = body?.reviewer_city ? String(body.reviewer_city).trim() : null;
    const rating = Number(body?.rating);
    const title = body?.title ? String(body.title).trim() : null;
    const comment = String(body?.comment || '').trim();
    const rawImages = Array.isArray(body?.images) ? body.images : [];

    if (!isUuid(productId)) {
      throw new Error('Invalid product reference.');
    }
    if (reviewerName.length < 2 || reviewerName.length > 80) {
      throw new Error('Please enter your name (2–80 characters).');
    }
    if (reviewerCity && reviewerCity.length > 80) {
      throw new Error('City must be 80 characters or fewer.');
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error('Please choose a rating between 1 and 5 stars.');
    }
    if (title && title.length > 120) {
      throw new Error('Review headline must be 120 characters or fewer.');
    }
    if (comment.length < 10 || comment.length > 2000) {
      throw new Error('Please write at least 10 characters about your order (max 2,000).');
    }
    if (rawImages.length > MAX_IMAGES) {
      throw new Error(`You can attach up to ${MAX_IMAGES} photos per review.`);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceRoleKey);

    // Ensure product exists and is active.
    const { data: product, error: productErr } = await admin
      .from('products')
      .select('id, name')
      .eq('id', productId)
      .eq('is_active', true)
      .maybeSingle();

    if (productErr || !product) {
      return new Response(JSON.stringify({ error: 'Product not found or unavailable for review.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Rate limiting by salted IP hash.
    const forwardedFor = req.headers.get('x-forwarded-for') || '';
    const clientIp = forwardedFor.split(',')[0]?.trim() || req.headers.get('x-real-ip') || '';
    const ipHash = await hashIp(clientIp);

    if (ipHash) {
      const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { count: ipCount } = await admin
        .from('review_rate_limits')
        .select('id', { count: 'exact', head: true })
        .eq('ip_hash', ipHash)
        .gte('created_at', fifteenMinAgo);

      if ((ipCount || 0) >= MAX_PER_IP_15M) {
        return new Response(
          JSON.stringify({ error: 'Too many reviews submitted recently. Please try again in 15 minutes.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count: productIpCount } = await admin
        .from('review_rate_limits')
        .select('id', { count: 'exact', head: true })
        .eq('ip_hash', ipHash)
        .eq('product_id', productId)
        .gte('created_at', hourAgo);

      if ((productIpCount || 0) >= MAX_PER_PRODUCT_IP_60M) {
        return new Response(
          JSON.stringify({ error: 'You have already submitted several reviews for this product recently.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Deduplicate & verify every uploaded photo path exists in review-media.
    const seenPaths = new Set<string>();
    const imageRows: Array<{ storage_path: string; alt_text: string; display_order: number }> = [];
    for (let i = 0; i < rawImages.length; i++) {
      const item = rawImages[i];
      const path = String(item?.storage_path || item?.path || '').trim();
      if (!path) continue;
      if (!isValidReviewPhotoPath(path)) {
        throw new Error('One or more uploaded photo references are invalid.');
      }
      if (seenPaths.has(path)) continue;
      seenPaths.add(path);

      if (!(await reviewPhotoExists(admin, path))) {
        throw new Error('One or more uploaded photos could not be verified. Please re-upload and try again.');
      }

      imageRows.push({
        storage_path: path,
        alt_text: `Customer photo of ${String(product.name || 'product').slice(0, 120)}`,
        display_order: imageRows.length,
      });
    }

    const { data: review, error: insertErr } = await admin
      .from('product_reviews')
      .insert({
        product_id: productId,
        reviewer_name: reviewerName,
        reviewer_city: reviewerCity || null,
        rating,
        title: title || null,
        comment,
        status: 'pending',
        is_verified_purchase: false,
      })
      .select('id, status, created_at')
      .single();

    if (insertErr || !review) {
      console.error('Review insert error:', insertErr);
      throw new Error('Failed to save review. Please try again.');
    }

    if (imageRows.length > 0) {
      const rowsWithReviewId = imageRows.map((row) => ({ ...row, review_id: review.id }));
      const { error: imagesErr } = await admin
        .from('product_review_images')
        .insert(rowsWithReviewId);

      if (imagesErr) {
        console.error('Review images insert error:', imagesErr);
        await admin.from('product_reviews').delete().eq('id', review.id);
        throw new Error('Failed to attach review photos. Please try again.');
      }
    }

    if (ipHash) {
      await admin.from('review_rate_limits').insert({
        product_id: productId,
        ip_hash: ipHash,
      });
    }

    return new Response(
      JSON.stringify({
        reviewId: review.id,
        status: review.status,
        message: 'Thank you! Your review has been submitted and will appear once approved by our team.',
      }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unable to submit review.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
