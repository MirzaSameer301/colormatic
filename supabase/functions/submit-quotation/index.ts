// Supabase Edge Function: submit-quotation
// Validates quotation requests with honeypot, per-phone/per-IP-hash rate limiting,
// and private artwork verification before saving via service role.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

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

const MAX_SNAPSHOT_BYTES = 8192;

const MAX_PER_PHONE_15M = 5;
const MAX_PER_IP_15M = 10;

function isValidArtworkPath(path: string): boolean {
  return /^temp\/quotations\/[0-9a-f-]+\.(pdf|png|jpe?g|webp|svg|ai|eps|zip)$/i.test(path);
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim())
  );
}

async function hashIp(ip: string): Promise<string | null> {
  if (!ip) return null;
  const encoder = new TextEncoder();
  const data = encoder.encode(`colormatic-quote:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function artworkObjectExists(admin: any, path: string): Promise<boolean> {
  const lastSlash = path.lastIndexOf('/');
  const prefix = path.slice(0, lastSlash);
  const fileName = path.slice(lastSlash + 1);
  const { data, error } = await admin.storage
    .from('customer-artwork')
    .list(prefix, { search: fileName, limit: 10 });
  return !error && Array.isArray(data) && data.some((object) => object.name === fileName);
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

    // Honeypot field: bots fill hidden fields; reject without storing spam.
    if (body?.website && String(body.website).trim().length > 0) {
      return new Response(JSON.stringify({ error: 'Submission could not be processed.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const customerName = String(body?.customer_name || '').trim();
    const companyName = body?.company_name ? String(body.company_name).trim() : null;
    const phone = String(body?.phone || '').trim();
    const whatsapp = body?.whatsapp ? String(body.whatsapp).trim() : phone;
    const email = body?.email ? String(body.email).trim() : null;
    const city = body?.city ? String(body.city).trim() : null;
    const notes = body?.notes ? String(body.notes).trim() : null;
    const items = Array.isArray(body?.items) ? body.items : [];

    if (customerName.length < 2 || customerName.length > 150) {
      throw new Error('Customer name must be between 2 and 150 characters.');
    }
    if (companyName && companyName.length > 150) {
      throw new Error('Company name must be 150 characters or fewer.');
    }
    if (phone.length < 7 || phone.length > 30) {
      throw new Error('Valid phone number is required.');
    }
    if (whatsapp.length > 30) {
      throw new Error('Valid WhatsApp number is required.');
    }
    if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      throw new Error('Please enter a valid email address.');
    }
    if (city && city.length > 100) {
      throw new Error('City must be 100 characters or fewer.');
    }
    if (notes && notes.length > 2000) {
      throw new Error('Notes must be 2000 characters or fewer.');
    }
    if (items.length === 0 || items.length > 20) {
      throw new Error('Please include between 1 and 20 items in your quotation request.');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const forwardedFor = req.headers.get('x-forwarded-for') || '';
    const clientIp = forwardedFor.split(',')[0]?.trim() || req.headers.get('x-real-ip') || '';
    const ipHash = await hashIp(clientIp);
    const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();

    const { count: phoneCount } = await admin
      .from('quotations')
      .select('id', { count: 'exact', head: true })
      .eq('phone', phone)
      .gte('created_at', windowStart);

    if ((phoneCount || 0) >= MAX_PER_PHONE_15M) {
      return new Response(
        JSON.stringify({ error: 'Too many quotation requests for this phone number. Please try again in 15 minutes.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let supportsIpHashColumn = false;
    if (ipHash) {
      const { count: ipCount, error: ipErr } = await admin
        .from('quotations')
        .select('id', { count: 'exact', head: true })
        .eq('source_ip_hash', ipHash)
        .gte('created_at', windowStart);

      if (!ipErr) {
        supportsIpHashColumn = true;
        if ((ipCount || 0) >= MAX_PER_IP_15M) {
          return new Response(
            JSON.stringify({ error: 'Too many quotation requests from this network. Please try again later.' }),
            { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    // Validate artwork references against the private customer-artwork bucket before saving.
    const itemRows = [];
    for (const item of items) {
      const qty = Number(item?.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 1000000) {
        throw new Error('Item quantity must be a positive whole number.');
      }

      const artworkPath = item?.artwork_path ? String(item.artwork_path).trim() : null;
      if (artworkPath) {
        if (!isValidArtworkPath(artworkPath) || !(await artworkObjectExists(admin, artworkPath))) {
          throw new Error('Uploaded reference artwork is missing or invalid.');
        }
      }

      const customizationSnapshot =
        item?.customization_snapshot &&
        typeof item.customization_snapshot === 'object' &&
        !Array.isArray(item.customization_snapshot)
          ? item.customization_snapshot
          : {};
      if (JSON.stringify(customizationSnapshot).length > MAX_SNAPSHOT_BYTES) {
        throw new Error('Customization details are too large.');
      }

      itemRows.push({
        product_id: isUuid(item?.product_id) ? item.product_id.trim() : null,
        product_name_snapshot: String(item?.product_name_snapshot || 'Custom Print Request').slice(0, 180),
        dimensions: item?.dimensions ? String(item.dimensions).trim().slice(0, 150) : null,
        material: item?.material ? String(item.material).trim().slice(0, 150) : null,
        finishing: item?.finishing ? String(item.finishing).trim().slice(0, 150) : null,
        printing_requirements: item?.printing_requirements
          ? String(item.printing_requirements).trim().slice(0, 1000)
          : null,
        quantity: qty,
        customization_snapshot: customizationSnapshot,
        artwork_path: artworkPath,
      });
    }

    const insertPayload: Record<string, unknown> = {
      customer_name: customerName,
      company_name: companyName ? companyName.slice(0, 150) : null,
      phone,
      whatsapp: whatsapp.slice(0, 30),
      email,
      city: city ? city.slice(0, 100) : null,
      notes,
      status: 'new',
    };
    if (ipHash && supportsIpHashColumn) insertPayload.source_ip_hash = ipHash;

    const { data: quote, error: quoteErr } = await admin
      .from('quotations')
      .insert(insertPayload)
      .select('id, quote_number')
      .single();

    if (quoteErr || !quote) {
      console.error('Quotation insert error:', quoteErr);
      throw new Error('Failed to create quotation. Please try again.');
    }

    const rowsWithParent = itemRows.map((row) => ({ ...row, quotation_id: quote.id }));
    const { error: itemsErr } = await admin.from('quotation_items').insert(rowsWithParent);
    if (itemsErr) {
      console.error('Quotation items insert error:', itemsErr);
      await admin.from('quotations').delete().eq('id', quote.id);
      throw new Error('Failed to save quotation items. Please try again.');
    }

    return new Response(
      JSON.stringify({ quotationId: quote.id, quoteNumber: quote.quote_number }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unable to submit quotation.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
