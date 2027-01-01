// Supabase Edge Function: create-order
// Revalidates ALL products, variants, MOQs, customization modifiers, payment methods,
// and delivery charges strictly against PostgreSQL. Browser prices are NEVER trusted.
// Preserves immutable order_items snapshots.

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

const MAX_ORDER_ITEMS = 50;
const MAX_ORDER_ARTWORKS = 10;
const SUBMISSION_KEY_REGEX = /^[a-zA-Z0-9_-]{8,128}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

const ADVANCE_PAYMENT_RATE = 0.3;

function calculateAdvanceSplit(totalAmount: number) {
  const safeTotal = roundMoney(Math.max(0, totalAmount));
  const advanceAmount = roundMoney(safeTotal * ADVANCE_PAYMENT_RATE);
  const remainingAmount = roundMoney(Math.max(0, safeTotal - advanceAmount));
  return { advanceAmount, remainingAmount };
}

function buildOrderResponse(order: Record<string, unknown>) {
  const totalAmount = Number(order.total_amount ?? 0);
  const fallbackSplit = calculateAdvanceSplit(totalAmount);
  const hasStoredSplit =
    order.advance_payment_amount !== undefined &&
    order.advance_payment_amount !== null &&
    order.remaining_payment_amount !== undefined &&
    order.remaining_payment_amount !== null;

  return {
    orderId: order.id,
    orderNumber: order.order_number,
    subtotal: order.subtotal,
    deliveryCharge: order.delivery_charge,
    totalAmount,
    advancePaymentAmount: hasStoredSplit
      ? Number(order.advance_payment_amount)
      : fallbackSplit.advanceAmount,
    remainingPaymentAmount: hasStoredSplit
      ? Number(order.remaining_payment_amount)
      : fallbackSplit.remainingAmount,
    advancePaymentReceived: Boolean(order.advance_payment_received),
    paymentMethod: order.payment_method,
  };
}

function getTierPrice(baseUnitPrice: number, tierPricing: unknown, qty: number): number {
  if (!Array.isArray(tierPricing) || tierPricing.length === 0) return baseUnitPrice;
  const matched = tierPricing
    .filter((t) => Number(t?.min_qty) <= qty && Number.isFinite(Number(t?.unit_price)))
    .sort((a, b) => Number(b.min_qty) - Number(a.min_qty))[0];
  return matched ? Math.min(baseUnitPrice, Number(matched.unit_price)) : baseUnitPrice;
}

function isValidArtworkPath(path: string): boolean {
  return /^temp\/orders\/[0-9a-f-]+\.(pdf|png|jpe?g|webp|svg|ai|eps|zip)$/i.test(path);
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
    const customerName = String(body?.customer_name || '').trim();
    const phone = String(body?.phone || '').trim();
    const whatsapp = String(body?.whatsapp || phone).trim();
    const email = body?.email ? String(body.email).trim() : null;
    const city = String(body?.city || '').trim();
    const deliveryAddress = String(body?.delivery_address || '').trim();
    const orderNotes = body?.order_notes ? String(body.order_notes).trim() : null;
    const paymentMethod = String(body?.payment_method || '');
    const termsAccepted = body?.terms_accepted === true;
    const submissionKey = String(body?.submission_key || '').trim();
    const items = Array.isArray(body?.items) ? body.items : [];
    const orderArtworkPaths = Array.isArray(body?.artwork_paths) ? body.artwork_paths : [];

    if (body?.action === 'get-confirmation') {
      if (!submissionKey || !SUBMISSION_KEY_REGEX.test(submissionKey)) {
        return new Response(JSON.stringify({ error: 'Order confirmation key is missing.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const admin = createClient(supabaseUrl, serviceRoleKey);
      const { data: confirmedOrder } = await admin
        .from('orders')
        .select('id, order_number, subtotal, delivery_charge, total_amount, advance_payment_amount, remaining_payment_amount, advance_payment_received, payment_method')
        .eq('payment_reference', `sub:${submissionKey}`)
        .maybeSingle();

      if (!confirmedOrder) {
        return new Response(JSON.stringify({ error: 'Order confirmation was not found.' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(
        JSON.stringify(buildOrderResponse(confirmedOrder)),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!customerName || customerName.length < 2 || customerName.length > 150) {
      throw new Error('Customer name must be between 2 and 150 characters.');
    }
    if (!phone || phone.length < 7 || phone.length > 30) {
      throw new Error('A valid phone number is required.');
    }
    if (whatsapp.length > 30) {
      throw new Error('A valid WhatsApp number is required.');
    }
    if (email && (email.length > 254 || !EMAIL_REGEX.test(email))) {
      throw new Error('Please enter a valid email address.');
    }
    if (!city || city.length < 2 || city.length > 100) {
      throw new Error('Delivery city is required.');
    }
    if (!deliveryAddress || deliveryAddress.length < 5 || deliveryAddress.length > 500) {
      throw new Error('Delivery address must be between 5 and 500 characters.');
    }
    if (orderNotes && orderNotes.length > 2000) {
      throw new Error('Order notes must be 2000 characters or fewer.');
    }
    if (!['cod', 'bank_transfer'].includes(paymentMethod)) {
      throw new Error('Invalid payment method selected.');
    }
    if (!termsAccepted) {
      throw new Error('You must accept the terms and conditions.');
    }
    if (!submissionKey || !SUBMISSION_KEY_REGEX.test(submissionKey)) {
      throw new Error('A valid submission key is required.');
    }
    if (items.length === 0 || items.length > MAX_ORDER_ITEMS) {
      throw new Error(`Your cart must contain between 1 and ${MAX_ORDER_ITEMS} items.`);
    }
    if (orderArtworkPaths.length > MAX_ORDER_ARTWORKS) {
      throw new Error(`You can attach up to ${MAX_ORDER_ARTWORKS} order artwork files.`);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceRoleKey);

    // Lightweight duplicate-submission guard (recent identical phone + payment within 2 minutes)
    if (submissionKey) {
      const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
      const { data: recentDup } = await admin
        .from('orders')
        .select('id, order_number, total_amount, subtotal, delivery_charge, advance_payment_amount, remaining_payment_amount, advance_payment_received, payment_method')
        .eq('phone', phone)
        .eq('payment_reference', `sub:${submissionKey}`)
        .gte('created_at', twoMinAgo)
        .maybeSingle();

      if (recentDup) {
        return new Response(
          JSON.stringify({
            ...buildOrderResponse(recentDup),
            duplicatePrevented: true,
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Fetch authoritative site settings
    const { data: settingsRows } = await admin
      .from('site_settings')
      .select('key, value')
      .in('key', ['delivery_settings', 'payment_methods']);

    const settingsMap = new Map((settingsRows || []).map((r) => [r.key, r.value]));
    const paymentConfig = settingsMap.get('payment_methods') || {};
    if (paymentConfig?.[paymentMethod]?.enabled === false) {
      throw new Error('The selected payment method is currently unavailable.');
    }
    const deliveryConfig = settingsMap.get('delivery_settings') || {
      flat_fee_pkr: 350,
      free_delivery_threshold_pkr: 10000,
    };

    // Fetch authoritative products, variants, and customization options
    const productIds = [...new Set(items.map((i) => String(i.product_id || '')))];
    const { data: products, error: prodError } = await admin
      .from('products')
      .select(
        `
        id, name, sku, pricing_mode, base_price, sale_price, min_order_quantity, quantity_step,
        availability_status, is_active,
        product_variants(id, label, sku, price, sale_price, tier_pricing, is_active),
        product_customization_options(option_key, label, input_type, choices, is_required, applies_to)
      `
      )
      .in('id', productIds);

    if (prodError || !products) {
      throw new Error('Could not verify product catalog pricing.');
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    const variantIds = products
      .flatMap((p) => (p.product_variants || []).map((v) => v.id))
      .filter(Boolean);

    const [prodCostsRes, varCostsRes] = await Promise.all([
      admin.from('product_costs').select('product_id, cost_price').in('product_id', productIds),
      variantIds.length > 0
        ? admin.from('variant_costs').select('variant_id, cost_price').in('variant_id', variantIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    const costTrackingAvailable = !prodCostsRes.error && !varCostsRes.error;
    const productCostMap = new Map(
      (prodCostsRes.data || []).map((row) => [row.product_id, Number(row.cost_price) || 0])
    );
    const variantCostMap = new Map(
      (varCostsRes.data || []).map((row) => [row.variant_id, Number(row.cost_price) || 0])
    );

    let subtotal = 0;
    const orderItemsToInsert = [];

    for (const rawItem of items) {
      const product = productMap.get(rawItem.product_id);
      if (!product || !product.is_active) {
        throw new Error('One or more items in your cart are no longer available.');
      }
      if (product.pricing_mode !== 'fixed') {
        throw new Error(`${product.name} requires a custom quotation and cannot be checked out.`);
      }
      if (product.availability_status === 'out_of_stock') {
        throw new Error(`${product.name} is currently out of stock.`);
      }

      const qty = Number(rawItem.quantity);
      const minQty = Math.max(1, Number(product.min_order_quantity) || 1);
      const qtyStep = Math.max(1, Number(product.quantity_step) || 1);
      if (!Number.isInteger(qty) || qty < minQty) {
        throw new Error(`${product.name} requires a minimum quantity of ${minQty}.`);
      }
      if ((qty - minQty) % qtyStep !== 0) {
        throw new Error(`${product.name} quantities must increase in steps of ${qtyStep}.`);
      }

      const activeVariants = (product.product_variants || []).filter((v) => v.is_active !== false);
      const variant = rawItem.variant_id
        ? activeVariants.find((v) => v.id === rawItem.variant_id)
        : activeVariants[0] || null;

      if (rawItem.variant_id && !variant) {
        throw new Error(`Selected variant for ${product.name} is unavailable.`);
      }

      const baseUnit = variant
        ? Number(variant.sale_price ?? variant.price)
        : Number(product.sale_price ?? product.base_price);

      if (!Number.isFinite(baseUnit) || baseUnit < 0) {
        throw new Error(`Invalid pricing configuration for ${product.name}.`);
      }

      const tieredBase = getTierPrice(baseUnit, variant?.tier_pricing, qty);
      const selectedOptions =
        rawItem.selected_options && typeof rawItem.selected_options === 'object'
          ? rawItem.selected_options
          : {};

      let perUnitAdj = 0;
      let percentAdj = 0;
      let flatAdj = 0;
      const snapshotOptions: Record<string, unknown> = {};

      for (const opt of product.product_customization_options || []) {
        if (opt.applies_to !== 'both' && opt.applies_to !== 'fixed') continue;
        const val = selectedOptions[opt.option_key];
        if (opt.is_required && (val === undefined || val === null || val === '')) {
          throw new Error(`${opt.label} is required for ${product.name}.`);
        }
        if (val === undefined || val === null || val === '' || val === false) continue;

        const choices = Array.isArray(opt.choices) ? opt.choices : [];
        if (opt.input_type === 'checkbox') {
          if (val === true && choices[0]) {
            const mod = Number(choices[0].price_modifier) || 0;
            if (choices[0].modifier_type === 'per_unit') perUnitAdj += mod;
            else if (choices[0].modifier_type === 'percent') percentAdj += mod;
            else flatAdj += mod;
            snapshotOptions[opt.option_key] = { label: opt.label, value: choices[0].label };
          }
        } else if (choices.length > 0) {
          const matched = choices.find((c) => String(c.value) === String(val));
          if (!matched) {
            throw new Error(`Invalid choice for ${opt.label} on ${product.name}.`);
          }
          const mod = Number(matched.price_modifier) || 0;
          if (matched.modifier_type === 'per_unit') perUnitAdj += mod;
          else if (matched.modifier_type === 'percent') percentAdj += mod;
          else flatAdj += mod;
          snapshotOptions[opt.option_key] = { label: opt.label, value: matched.label };
        } else {
          snapshotOptions[opt.option_key] = { label: opt.label, value: String(val) };
        }
      }

      // Compute exact unit_price to satisfy order_items.chk_order_items_line_total:
      // line_total = round(unit_price * quantity, 2)
      const effectiveBaseUnit = roundMoney(
        Math.max(0, tieredBase * (1 + percentAdj / 100) + perUnitAdj)
      );
      const effectiveUnitWithFlat = roundMoney(effectiveBaseUnit + flatAdj / qty);
      const lineTotal = roundMoney(effectiveUnitWithFlat * qty);

      subtotal = roundMoney(subtotal + lineTotal);

      if (rawItem.artwork_path) {
        const artworkPath = String(rawItem.artwork_path);
        if (!isValidArtworkPath(artworkPath) || !(await artworkObjectExists(admin, artworkPath))) {
          throw new Error(`Artwork for ${product.name} is missing or invalid.`);
        }
      }

      const orderItemRow: Record<string, unknown> = {
        product_id: product.id,
        variant_id: variant?.id || null,
        product_name_snapshot: product.name,
        sku_snapshot: variant?.sku || product.sku,
        variant_label_snapshot: variant?.label || null,
        customization_snapshot: snapshotOptions,
        artwork_path: rawItem.artwork_path ? String(rawItem.artwork_path) : null,
        quantity: qty,
        unit_price: effectiveUnitWithFlat,
        line_total: lineTotal,
      };

      if (costTrackingAvailable) {
        const unitCost = roundMoney(
          Math.max(
            0,
            variant && variantCostMap.has(variant.id)
              ? variantCostMap.get(variant.id)!
              : productCostMap.get(product.id) ?? 0
          )
        );
        orderItemRow.unit_cost_snapshot = unitCost;
        orderItemRow.line_cost_total = roundMoney(unitCost * qty);
      }

      orderItemsToInsert.push(orderItemRow);
    }

    for (const artworkPath of orderArtworkPaths) {
      const path = String(artworkPath);
      if (!isValidArtworkPath(path) || !(await artworkObjectExists(admin, path))) {
        throw new Error('One or more uploaded artwork files are missing or invalid.');
      }
    }

    const flatFee = Number(deliveryConfig?.flat_fee_pkr ?? 350);
    const freeThreshold = Number(deliveryConfig?.free_delivery_threshold_pkr ?? 10000);
    const deliveryCharge = freeThreshold > 0 && subtotal >= freeThreshold ? 0 : roundMoney(flatFee);
    const totalAmount = roundMoney(subtotal + deliveryCharge);
    const { advanceAmount, remainingAmount } = calculateAdvanceSplit(totalAmount);

    const { data: order, error: orderError } = await admin
      .from('orders')
      .insert({
        customer_name: customerName,
        phone,
        whatsapp,
        email,
        city,
        delivery_address: deliveryAddress,
        order_notes: orderNotes,
        payment_method: paymentMethod,
        payment_status: paymentMethod === 'bank_transfer' ? 'awaiting_verification' : 'pending',
        order_status: 'order_placed',
        subtotal,
        delivery_charge: deliveryCharge,
        discount_amount: 0,
        total_amount: totalAmount,
        advance_payment_amount: advanceAmount,
        remaining_payment_amount: remainingAmount,
        advance_payment_received: false,
        terms_accepted_at: new Date().toISOString(),
        payment_reference: submissionKey ? `sub:${submissionKey}` : null,
        artwork_paths: orderArtworkPaths,
      })
      .select('id, order_number, subtotal, delivery_charge, total_amount, advance_payment_amount, remaining_payment_amount, advance_payment_received, payment_method')
      .single();

    if (orderError || !order) {
      if (orderError?.code === '23505') {
        const { data: existing } = await admin
          .from('orders')
          .select('id, order_number, subtotal, delivery_charge, total_amount, advance_payment_amount, remaining_payment_amount, advance_payment_received, payment_method')
          .eq('payment_reference', `sub:${submissionKey}`)
          .maybeSingle();
        if (existing) {
          return new Response(
            JSON.stringify({
              ...buildOrderResponse(existing),
              duplicatePrevented: true,
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
      console.error('Order insert error:', orderError);
      throw new Error('Failed to save order. Please try again.');
    }

    const itemsPayload = orderItemsToInsert.map((item) => ({ ...item, order_id: order.id }));
    const { error: itemsError } = await admin.from('order_items').insert(itemsPayload);

    if (itemsError) {
      console.error('Order items insert error:', itemsError);
      // Roll back parent order if line items fail
      await admin.from('orders').delete().eq('id', order.id);
      throw new Error('Failed to save order items. Please try again.');
    }

    return new Response(
      JSON.stringify({
        ...buildOrderResponse(order),
        bankDetails: paymentMethod === 'bank_transfer' ? paymentConfig?.bank_transfer || null : null,
      }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unable to process order.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
