import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/**
 * Generates a unique client submission identifier to prevent duplicate order
 * creation on double-clicks or transient network retries.
 */
export function createSubmissionKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Places an order strictly via the server-side `create-order` Edge Function.
 * Browser-calculated prices are intentionally omitted/ignored — the server
 * fetches authoritative product/variant/option/delivery records from PostgreSQL.
 */
export async function createOrder(payload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured yet. Configure environment variables and deploy the create-order Edge Function to accept real orders.'
    );
  }

  const { data, error } = await supabase.functions.invoke('create-order', {
    body: payload,
  });

  if (error) {
    throw new Error(
      error.message ||
        'Could not reach the secure order service. Please verify the create-order Edge Function is deployed.'
    );
  }

  if (!data?.orderNumber) {
    throw new Error(data?.error || 'Order creation was not confirmed by the server.');
  }

  return data;
}

export async function getConfirmedOrder(submissionKey) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  if (!submissionKey) {
    throw new Error('Order confirmation key is missing.');
  }

  const { data, error } = await supabase.functions.invoke('create-order', {
    body: {
      action: 'get-confirmation',
      submission_key: submissionKey,
    },
  });

  if (error) {
    throw new Error(error.message || 'Could not confirm the order.');
  }
  if (!data?.orderNumber) {
    throw new Error(data?.error || 'Order confirmation was not found.');
  }
  return data;
}
