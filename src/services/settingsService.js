import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/**
 * Fetches public (is_public = true) site_settings rows and returns them as a keyed map.
 */
export async function getPublicSiteSettings() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: {}, source: 'supabase', error: 'Supabase is not configured.' };
  }

  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('key, value')
      .eq('is_public', true);

    if (error) {
      console.error('Unable to load public site settings:', error);
      return { data: {}, source: 'supabase', error: error.message };
    }

    const merged = {};
    for (const row of data) {
      if (row.key && row.value) {
        merged[row.key] = { ...(merged[row.key] || {}), ...row.value };
      }
    }

    return { data: merged, source: 'supabase', error: null };
  } catch (err) {
    console.error('Unable to load public site settings:', err);
    return { data: {}, source: 'supabase', error: err?.message || 'Unable to load settings.' };
  }
}
