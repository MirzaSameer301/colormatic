import { supabase } from '@/lib/supabase';

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function getAdminCategories({ search = '', page = 1, pageSize = 20 } = {}) {
  const db = requireSupabase();
  let query = db.from('categories').select('*', { count: 'exact' });
  if (search.trim()) query = query.or(`name.ilike.%${search.trim()}%,slug.ilike.%${search.trim()}%`);
  const from = (page - 1) * pageSize;
  query = query.order('display_order', { ascending: true }).order('name', { ascending: true }).range(from, from + pageSize - 1);
  const { data, error, count } = await query;
  if (error) throw error;
  return { items: data || [], totalCount: count || 0 };
}

export async function saveCategory(payload, id = null) {
  const db = requireSupabase();
  const values = {
    name: payload.name.trim(), slug: slugify(payload.slug || payload.name), description: payload.description || null,
    image_path: payload.image_path || null, display_order: Number(payload.display_order) || 0,
    is_active: Boolean(payload.is_active), seo_title: payload.seo_title || null, seo_description: payload.seo_description || null,
  };
  const query = id
    ? db.from('categories').update(values).eq('id', id).select().single()
    : db.from('categories').insert(values).select().single();
  const { data, error } = await query;
  if (error) throw error;
  await logAdminAction('category_saved', 'category', data.id, { action: id ? 'update' : 'create', name: data.name });
  return data;
}

export async function deleteCategory(id) {
  const db = requireSupabase();
  const { count, error: countError } = await db.from('products').select('id', { count: 'exact', head: true }).eq('category_id', id);
  if (countError) throw countError;
  if ((count || 0) > 0) throw new Error('This category contains products. Move or remove those products before deleting it.');
  const { error } = await db.from('categories').delete().eq('id', id);
  if (error) throw error;
  await logAdminAction('category_deleted', 'category', id, {});
}

export async function getAdminProducts({ search = '', categoryId = '', status = 'all', page = 1, pageSize = 20 } = {}) {
  const db = requireSupabase();
  let query = db.from('products').select(`*,category:categories(id,name),product_images(*),product_variants(*),product_customization_options(*)`, { count: 'exact' });
  if (search.trim()) query = query.or(`name.ilike.%${search.trim()}%,sku.ilike.%${search.trim()}%,slug.ilike.%${search.trim()}%`);
  if (categoryId) query = query.eq('category_id', categoryId);
  if (status !== 'all') query = status === 'inactive' ? query.eq('is_active', false) : query.eq('is_active', true);
  const from = (page - 1) * pageSize;
  query = query.order('created_at', { ascending: false }).range(from, from + pageSize - 1);
  const { data, error, count } = await query;
  if (error) throw error;

  const products = data || [];
  const productIds = products.map((p) => p.id);
  const costMap = new Map();
  if (productIds.length > 0) {
    const { data: costs, error: costErr } = await db
      .from('product_costs')
      .select('product_id, cost_price')
      .in('product_id', productIds);
    if (!costErr && Array.isArray(costs)) {
      costs.forEach((row) => costMap.set(row.product_id, row.cost_price));
    }
  }

  return {
    items: products.map((p) => ({
      ...p,
      cost_price: costMap.has(p.id) ? costMap.get(p.id) : null,
    })),
    totalCount: count || 0,
  };
}

export async function getAdminProduct(id) {
  const db = requireSupabase();
  const { data, error } = await db.from('products').select(`*,category:categories(id,name),product_images(*),product_variants(*),product_customization_options(*)`).eq('id', id).single();
  if (error) throw error;

  let productCost = null;
  const variantCostMap = new Map();

  const variantIds = (data.product_variants || []).map((v) => v.id).filter(Boolean);
  const [prodCostRes, varCostRes] = await Promise.all([
    db.from('product_costs').select('cost_price').eq('product_id', id).maybeSingle(),
    variantIds.length > 0
      ? db.from('variant_costs').select('variant_id, cost_price').in('variant_id', variantIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (!prodCostRes.error && prodCostRes.data) {
    productCost = prodCostRes.data.cost_price;
  }
  if (!varCostRes.error && Array.isArray(varCostRes.data)) {
    varCostRes.data.forEach((row) => variantCostMap.set(row.variant_id, row.cost_price));
  }

  return {
    ...data,
    cost_price: productCost,
    product_variants: (data.product_variants || []).map((v) => ({
      ...v,
      cost_price: variantCostMap.has(v.id) ? variantCostMap.get(v.id) : null,
    })),
  };
}

export async function saveProduct(payload, id = null) {
  const db = requireSupabase();
  const values = {
    name: payload.name.trim(), slug: slugify(payload.slug || payload.name), sku: payload.sku.trim(), category_id: payload.category_id || null,
    short_description: payload.short_description || null, description: payload.description || null,
    pricing_mode: payload.pricing_mode, base_price: payload.pricing_mode === 'fixed' ? Number(payload.base_price) : null,
    sale_price: payload.sale_price === '' || payload.pricing_mode === 'quotation' ? null : Number(payload.sale_price),
    min_order_quantity: Number(payload.min_order_quantity) || 1, quantity_step: Number(payload.quantity_step) || 1,
    availability_status: payload.availability_status, requires_artwork: Boolean(payload.requires_artwork),
    is_featured: Boolean(payload.is_featured), is_best_seller: Boolean(payload.is_best_seller), is_new_arrival: Boolean(payload.is_new_arrival),
    is_active: Boolean(payload.is_active), badges: payload.badges || [], specs: payload.specs || {},
    seo_title: payload.seo_title || null, seo_description: payload.seo_description || null,
  };
  if (values.pricing_mode === 'fixed' && (!Number.isFinite(values.base_price) || values.base_price < 0)) {
    throw new Error('Fixed-price products require a valid base price.');
  }

  const hasProductCost = payload.cost_price !== '' && payload.cost_price !== null && payload.cost_price !== undefined;
  const parsedProductCost = hasProductCost ? Number(payload.cost_price) : 0;
  if (hasProductCost && (!Number.isFinite(parsedProductCost) || parsedProductCost < 0)) {
    throw new Error('Actual product cost must be 0 or greater.');
  }

  const query = id
    ? db.from('products').update(values).eq('id', id).select().single()
    : db.from('products').insert(values).select().single();
  const { data: product, error } = await query;
  if (error) throw error;

  if (hasProductCost || id) {
    const { error: costErr } = await db
      .from('product_costs')
      .upsert({ product_id: product.id, cost_price: hasProductCost ? parsedProductCost : 0 }, { onConflict: 'product_id' });
    if (costErr && !String(costErr.message || '').includes('does not exist') && costErr.code !== '42P01') {
      throw costErr;
    }
  }

  await replaceVariants(product.id, payload.variants || []);
  await replaceCustomizationOptions(product.id, payload.customization_options || []);
  await replaceProductImages(product.id, payload.images || []);
  await logAdminAction(id ? 'product_updated' : 'product_created', 'product', product.id, {
    name: product.name,
    sku: product.sku,
    previous_base_price: payload.previous_base_price ?? null,
    base_price: values.base_price,
    has_cost_price: hasProductCost,
  });
  return product;
}

async function replaceVariants(productId, variants) {
  const db = requireSupabase();
  await db.from('product_variants').delete().eq('product_id', productId);
  if (!variants.length) return;
  const filtered = variants.filter((v) => v.label?.trim());
  const rows = filtered.map((v, index) => ({
    product_id: productId, label: v.label.trim(), sku: v.sku?.trim() || null, size: v.size?.trim() || null,
    material: v.material?.trim() || null, price: Number(v.price), sale_price: v.sale_price === '' || v.sale_price === null ? null : Number(v.sale_price),
    tier_pricing: v.tier_pricing || [], is_default: index === 0 ? true : Boolean(v.is_default), is_active: v.is_active !== false,
    display_order: index,
  }));
  if (rows.length) {
    const { data: inserted, error } = await db.from('product_variants').insert(rows).select('id, display_order');
    if (error) throw error;

    const costRows = (inserted || [])
      .map((row) => {
        const source = filtered[row.display_order];
        const rawCost = source?.cost_price;
        if (rawCost === '' || rawCost === null || rawCost === undefined) return null;
        const parsed = Number(rawCost);
        if (!Number.isFinite(parsed) || parsed < 0) {
          throw new Error(`Actual cost for variant "${source.label}" must be 0 or greater.`);
        }
        return { variant_id: row.id, cost_price: parsed };
      })
      .filter(Boolean);

    if (costRows.length > 0) {
      const { error: varCostErr } = await db
        .from('variant_costs')
        .upsert(costRows, { onConflict: 'variant_id' });
      if (varCostErr && !String(varCostErr.message || '').includes('does not exist') && varCostErr.code !== '42P01') {
        throw varCostErr;
      }
    }
  }
}

async function replaceCustomizationOptions(productId, options) {
  const db = requireSupabase();
  await db.from('product_customization_options').delete().eq('product_id', productId);
  if (!options.length) return;
  const rows = options.filter((o) => o.option_key?.trim() && o.label?.trim()).map((o, index) => ({
    product_id: productId, option_key: o.option_key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
    label: o.label.trim(), input_type: o.input_type, choices: o.choices || [], is_required: Boolean(o.is_required),
    applies_to: o.applies_to || 'both', validation_rules: o.validation_rules || {}, display_order: index,
  }));
  if (rows.length) {
    const { error } = await db.from('product_customization_options').insert(rows);
    if (error) throw error;
  }
}

async function replaceProductImages(productId, images) {
  const db = requireSupabase();
  await db.from('product_images').delete().eq('product_id', productId);
  if (!images.length) return;
  const rows = images.filter((i) => i.storage_path).map((i, index) => ({
    product_id: productId, storage_path: i.storage_path, alt_text: i.alt_text || '', display_order: index, is_primary: index === 0,
  }));
  if (rows.length) {
    const { error } = await db.from('product_images').insert(rows);
    if (error) throw error;
  }
}

export async function deleteProduct(id) {
  const db = requireSupabase();
  const { error } = await db.from('products').delete().eq('id', id);
  if (error) throw error;
  await logAdminAction('product_deleted', 'product', id, {});
}

export async function getAdminOrders({ search = '', orderStatus = 'all', paymentStatus = 'all', dateFrom = '', dateTo = '', page = 1, pageSize = 20 } = {}) {
  const db = requireSupabase();
  let query = db.from('orders').select('*', { count: 'exact' });
  if (search.trim()) query = query.or(`order_number.ilike.%${search.trim()}%,customer_name.ilike.%${search.trim()}%,phone.ilike.%${search.trim()}%`);
  if (orderStatus === 'awaiting_confirmation') query = query.eq('order_status', 'order_placed');
  else if (orderStatus !== 'all') query = query.eq('order_status', orderStatus);
  if (paymentStatus !== 'all') query = query.eq('payment_status', paymentStatus);
  if (dateFrom) query = query.gte('created_at', `${dateFrom}T00:00:00Z`);
  if (dateTo) query = query.lte('created_at', `${dateTo}T23:59:59Z`);
  const from = (page - 1) * pageSize;
  query = query.order('created_at', { ascending: false }).range(from, from + pageSize - 1);
  const { data, error, count } = await query;
  if (error) throw error;
  return { items: data || [], totalCount: count || 0 };
}

export async function getAwaitingConfirmationCount() {
  const db = requireSupabase();
  const { count, error } = await db
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('order_status', 'order_placed');
  if (error) throw error;
  return count || 0;
}

export async function getNeedsConfirmationOrders(limit = 5) {
  const db = requireSupabase();
  const { data, error } = await db
    .from('orders')
    .select('id, order_number, customer_name, phone, total_amount, created_at')
    .eq('order_status', 'order_placed')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export function subscribeToAdminOrders(callback) {
  const db = requireSupabase();
  return db
    .channel('admin-order-events')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, callback)
    .subscribe();
}

export async function confirmAwaitingOrder(orderId) {
  const db = requireSupabase();
  const { data, error } = await db.rpc('confirm_order_for_admin', { p_order_id: orderId });
  if (error) throw error;
  return data;
}

export async function cancelAwaitingOrder(orderId, reason) {
  const db = requireSupabase();
  const { data, error } = await db.rpc('cancel_order_for_admin', {
    p_order_id: orderId,
    p_reason: reason,
  });
  if (error) throw error;
  return data;
}

export async function markOrderAdvanceReceived(orderId, received, startProcessing = true) {
  const db = requireSupabase();
  const { data, error } = await db.rpc('mark_order_advance_received_for_admin', {
    p_order_id: orderId,
    p_received: Boolean(received),
    p_start_processing: Boolean(startProcessing),
  });
  if (error) throw error;
  return data;
}

export async function markOrderMessageMessaged(orderId, templateType, messageSnapshot) {
  const db = requireSupabase();
  const { data, error } = await db.rpc('mark_order_message_messaged', {
    p_order_id: orderId,
    p_template_type: templateType,
    p_message_snapshot: messageSnapshot,
  });
  if (error) throw error;
  return data;
}

export async function getOrderMessageLogs(orderId) {
  const db = requireSupabase();
  const { data, error } = await db
    .from('admin_order_message_logs')
    .select('id, template_type, message_snapshot, marked_by, created_at')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getAdminOrder(id) {
  const db = requireSupabase();
  const [orderResult, itemsResult, historyResult] = await Promise.all([
    db.from('orders').select('*').eq('id', id).single(),
    db.from('order_items').select('*').eq('order_id', id).order('created_at', { ascending: true }),
    db.from('order_status_history').select('*').eq('order_id', id).order('created_at', { ascending: false }),
  ]);
  if (orderResult.error) throw orderResult.error;
  if (itemsResult.error) throw itemsResult.error;
  if (historyResult.error) throw historyResult.error;
  return { order: orderResult.data, items: itemsResult.data || [], history: historyResult.data || [] };
}

export async function updateAdminOrder(id, payload) {
  const db = requireSupabase();
  const values = {};
  if (payload.order_status) values.order_status = payload.order_status;
  if (payload.payment_status) values.payment_status = payload.payment_status;
  if (payload.internal_notes !== undefined) values.internal_notes = payload.internal_notes;
  if (payload.handled_by) values.handled_by = payload.handled_by;
  const { data, error } = await db.from('orders').update(values).eq('id', id).select().single();
  if (error) throw error;
  await logAdminAction('order_updated', 'order', id, values);

  return data;
}

export async function logAdminAction(action, entityType, entityId, metadata = {}) {
  const db = requireSupabase();
  const { data: auth } = await db.auth.getUser();
  if (!auth?.user) return;
  await db.from('admin_activity_logs').insert({
    actor_id: auth.user.id, action, entity_type: entityType, entity_id: entityId, metadata,
  });
}
