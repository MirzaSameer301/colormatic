// Supabase Edge Function: create-review-media-upload-url
// Issues short-lived signed upload URLs for the `review-media` bucket.
// Strictly accepts raster photos only (JPEG, PNG, WebP) up to 5 MB — no SVGs.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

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

function resolveExtension(fileName: string, contentType: string): string | null {
  const mimeExt = ALLOWED_MIME_TO_EXT[contentType];
  if (!mimeExt) return null;

  const lower = fileName.trim().toLowerCase();
  const dotIdx = lower.lastIndexOf('.');
  if (dotIdx === -1) return mimeExt;

  const ext = lower.slice(dotIdx);
  if (!ALLOWED_EXTENSIONS.has(ext)) return null;
  if (contentType === 'image/jpeg') return ext === '.jpeg' ? '.jpeg' : '.jpg';
  return mimeExt;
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
    const fileName = String(body?.fileName || '').trim();
    const fileSize = Number(body?.fileSize || 0);
    const contentType = String(body?.contentType || '')
      .split(';')[0]
      .trim()
      .toLowerCase();

    if (!fileName || fileName.length > 255) {
      return new Response(
        JSON.stringify({ error: 'Please provide a valid image file name.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!ALLOWED_MIME_TO_EXT[contentType]) {
      return new Response(
        JSON.stringify({ error: 'Only JPG, PNG, and WebP photos are allowed.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const ext = resolveExtension(fileName, contentType);
    if (!ext) {
      return new Response(
        JSON.stringify({ error: 'Only JPG, PNG, and WebP photo extensions are allowed.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_BYTES) {
      return new Response(
        JSON.stringify({ error: 'Each photo must be between 1 byte and 5 MB.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const objectPath = `reviews/${crypto.randomUUID()}${ext}`;
    const { data, error } = await adminClient.storage
      .from('review-media')
      .createSignedUploadUrl(objectPath);

    if (error || !data?.token) {
      console.error('Review photo signed upload URL error:', error);
      return new Response(
        JSON.stringify({ error: 'Unable to prepare photo upload. Please try again.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ path: data.path, token: data.token }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Review photo upload request error:', err);
    return new Response(
      JSON.stringify({ error: 'Invalid upload request.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
