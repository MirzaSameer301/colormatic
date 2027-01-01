// Supabase Edge Function: create-artwork-upload-url
// Issues short-lived signed upload URLs for the PRIVATE `customer-artwork` bucket.
// Never exposes service-role keys or public read URLs to the browser.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.ai', '.eps', '.zip'];
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'application/postscript',
  'application/eps',
  'application/illustrator',
  'application/vnd.adobe.illustrator',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
]);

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

function sanitizeExtension(fileName: string): string | null {
  const lower = fileName.trim().toLowerCase();
  const match = ALLOWED_EXTENSIONS.find((ext) => lower.endsWith(ext));
  return match || null;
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
    const contentType = String(body?.contentType || 'application/octet-stream')
      .split(';')[0]
      .trim()
      .toLowerCase() || 'application/octet-stream';
    const scope = body?.scope === 'quotation' ? 'quotations' : 'orders';

    if (!fileName || fileName.length > 255) {
      return new Response(
        JSON.stringify({ error: 'Please provide a valid file name.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      return new Response(
        JSON.stringify({ error: 'Unsupported artwork MIME type.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const ext = sanitizeExtension(fileName);
    if (!ext) {
      return new Response(
        JSON.stringify({ error: 'Unsupported artwork file type.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_BYTES) {
      return new Response(
        JSON.stringify({ error: 'File size must be between 1 byte and 10 MB.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const objectPath = `temp/${scope}/${crypto.randomUUID()}${ext}`;
    const { data, error } = await adminClient.storage
      .from('customer-artwork')
      .createSignedUploadUrl(objectPath);

    if (error || !data?.token) {
      console.error('Signed upload URL error:', error);
      return new Response(
        JSON.stringify({ error: 'Unable to prepare artwork upload. Please try again.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ path: data.path, token: data.token }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Artwork upload request error:', err);
    return new Response(
      JSON.stringify({ error: 'Invalid upload request.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
