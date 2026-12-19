// Supabase Edge Function: submit-quotation
// Validates quotation requests and stores them securely via service role.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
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
    const customerName = String(body?.customer_name || '').trim();
    const phone = String(body?.phone || '').trim();
    const items = Array.isArray(body?.items) ? body.items : [];

    if (!customerName || customerName.length < 2) {
      throw new Error('Customer name is required.');
    }
    if (!phone || phone.length < 7) {
      throw new Error('Valid phone number is required.');
    }
    if (items.length === 0) {
      throw new Error('At least one product item is required.');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: quote, error: quoteErr } = await admin
      .from('quotations')
      .insert({
        customer_name: customerName,
        company_name: body?.company_name ? String(body.company_name).trim() : null,
        phone,
        whatsapp: body?.whatsapp ? String(body.whatsapp).trim() : phone,
        email: body?.email ? String(body.email).trim() : null,
        city: body?.city ? String(body.city).trim() : null,
        notes: body?.notes ? String(body.notes).trim() : null,
        status: 'new',
      })
      .select('id, quote_number')
      .single();

    if (quoteErr || !quote) {
      throw new Error(quoteErr?.message || 'Failed to create quotation.');
    }

    const itemRows = items.map((item) => ({
      quotation_id: quote.id,
      product_id: item.product_id || null,
      product_name_snapshot: String(item.product_name_snapshot || 'Custom Print Request'),
      dimensions: item.dimensions ? String(item.dimensions).trim() : null,
      material: item.material ? String(item.material).trim() : null,
      finishing: item.finishing ? String(item.finishing).trim() : null,
      printing_requirements: item.printing_requirements
        ? String(item.printing_requirements).trim()
        : null,
      quantity: Math.max(1, Number(item.quantity) || 1),
      customization_snapshot:
        item.customization_snapshot && typeof item.customization_snapshot === 'object'
          ? item.customization_snapshot
          : {},
      artwork_path: item.artwork_path ? String(item.artwork_path) : null,
    }));

    const { error: itemsErr } = await admin.from('quotation_items').insert(itemRows);
    if (itemsErr) {
      await admin.from('quotations').delete().eq('id', quote.id);
      throw new Error(itemsErr.message || 'Failed to save quotation items.');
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
