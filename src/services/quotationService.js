import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/**
 * Submits a quotation-only product inquiry through the server-side Edge Function.
 * Never writes directly to `quotations` from the browser (protected by RLS) and
 * never fabricates a successful submission when the Edge Function is unavailable.
 */
export async function submitQuotation(payload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured yet. Please configure your environment and deploy the submit-quotation Edge Function.'
    );
  }

  const { data, error } = await supabase.functions.invoke('submit-quotation', {
    body: payload,
  });

  if (error) {
    throw new Error(
      error.message ||
        'Could not submit quotation right now. Please ensure the submit-quotation Edge Function is deployed, or contact us via WhatsApp.'
    );
  }

  if (!data?.quoteNumber) {
    throw new Error(
      data?.error || 'Quotation submission could not be confirmed by the server.'
    );
  }

  return data;
}
