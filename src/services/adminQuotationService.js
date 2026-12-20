import { supabase } from '@/lib/supabase';

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

export async function getAdminQuotations({
  search = '',
  status = 'all',
  dateFrom = '',
  dateTo = '',
  page = 1,
  pageSize = 20,
} = {}) {
  const db = requireSupabase();
  let query = db
    .from('quotations')
    .select(
      '*, quotation_items(id, product_name_snapshot, quantity, proposed_line_total)',
      { count: 'exact' }
    );

  if (search.trim()) {
    const term = search.trim();
    query = query.or(
      `quote_number.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%`
    );
  }
  if (status !== 'all') {
    query = query.eq('status', status);
  }
  if (dateFrom) query = query.gte('created_at', `${dateFrom}T00:00:00Z`);
  if (dateTo) query = query.lte('created_at', `${dateTo}T23:59:59Z`);

  const from = (page - 1) * pageSize;
  query = query.order('created_at', { ascending: false }).range(from, from + pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw error;
  return { items: data || [], totalCount: count || 0 };
}

export async function getNewQuotationCount() {
  const db = requireSupabase();
  const { count, error } = await db
    .from('quotations')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'new');
  if (error) throw error;
  return count || 0;
}

export async function getNeedsAttentionQuotations(limit = 5) {
  const db = requireSupabase();
  const { data, error } = await db
    .from('quotations')
    .select('id, quote_number, customer_name, phone, status, created_at')
    .eq('status', 'new')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export function subscribeToAdminQuotations(callback) {
  const db = requireSupabase();
  return db
    .channel('admin-quotation-events')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quotations' }, callback)
    .subscribe();
}

export async function getAdminQuotation(id) {
  const db = requireSupabase();
  const [quoteRes, itemsRes, historyRes, logsRes] = await Promise.all([
    db.from('quotations').select('*').eq('id', id).single(),
    db.from('quotation_items').select('*').eq('quotation_id', id).order('created_at', { ascending: true }),
    db.from('quotation_status_history').select('*').eq('quotation_id', id).order('created_at', { ascending: false }),
    db.from('admin_quotation_message_logs').select('id, template_type, message_snapshot, marked_by, created_at').eq('quotation_id', id).order('created_at', { ascending: false }),
  ]);

  if (quoteRes.error) throw quoteRes.error;
  if (itemsRes.error) throw itemsRes.error;

  return {
    quotation: quoteRes.data,
    items: itemsRes.data || [],
    history: historyRes.error ? [] : historyRes.data || [],
    messageLogs: logsRes.error ? [] : logsRes.data || [],
  };
}

export async function saveQuotationPricing({
  quotationId,
  items,
  deliveryFee,
  validUntil,
  estimatedTurnaround,
  quoteTerms,
  markQuoted = false,
}) {
  const db = requireSupabase();
  const { data, error } = await db.rpc('save_quotation_pricing', {
    p_quotation_id: quotationId,
    p_items: items.map((item) => ({
      id: item.id,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
    })),
    p_delivery_fee: Number(deliveryFee) || 0,
    p_valid_until: validUntil || null,
    p_estimated_turnaround: estimatedTurnaround || null,
    p_quote_terms: quoteTerms || null,
    p_mark_quoted: Boolean(markQuoted),
  });
  if (error) throw error;
  return data;
}

export async function updateQuotationStatus(quotationId, nextStatus, note = '') {
  const db = requireSupabase();
  const { data, error } = await db.rpc('update_quotation_status', {
    p_quotation_id: quotationId,
    p_next_status: nextStatus,
    p_note: note || null,
  });
  if (error) throw error;
  return data;
}

export async function saveQuotationAdminNotes(quotationId, adminNotes) {
  const db = requireSupabase();
  const { data: auth } = await db.auth.getUser();
  const { data, error } = await db
    .from('quotations')
    .update({ admin_notes: adminNotes || null, handled_by: auth?.user?.id || null })
    .eq('id', quotationId)
    .select('id, admin_notes, updated_at')
    .single();
  if (error) throw error;

  if (auth?.user?.id) {
    await db.from('admin_activity_logs').insert({
      actor_id: auth.user.id,
      action: 'quotation_notes_updated',
      entity_type: 'quotation',
      entity_id: quotationId,
      metadata: { changed_fields: ['admin_notes'] },
    });
  }
  return data;
}

export async function markQuotationMessageMessaged(quotationId, messageSnapshot) {
  const db = requireSupabase();
  const { data, error } = await db.rpc('mark_quotation_message_messaged', {
    p_quotation_id: quotationId,
    p_message_snapshot: messageSnapshot,
  });
  if (error) throw error;
  return data;
}

/**
 * Generates a short-lived signed URL for private customer-artwork files.
 * NEVER uses public URLs.
 */
export async function createSignedArtworkUrl(storagePath, expiresInSeconds = 300) {
  const db = requireSupabase();
  if (!storagePath || typeof storagePath !== 'string') {
    throw new Error('Artwork path is missing.');
  }
  const { data, error } = await db.storage
    .from('customer-artwork')
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate artwork access link.');
  }
  return data.signedUrl;
}
