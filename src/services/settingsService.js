import { PREVIEW_SITE_SETTINGS } from '@/data/previewCatalog';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/**
 * Fetches public (is_public = true) site_settings rows and returns them as a keyed map.
 */
export async function getPublicSiteSettings() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: PREVIEW_SITE_SETTINGS, source: 'preview', error: null };
  }

  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('key, value')
      .eq('is_public', true);

    if (error || !data || data.length === 0) {
      return {
        data: PREVIEW_SITE_SETTINGS,
        source: 'preview',
        error: error?.message || null,
      };
    }

    const merged = { ...PREVIEW_SITE_SETTINGS };
    for (const row of data) {
      if (row.key && row.value) {
        merged[row.key] = { ...(merged[row.key] || {}), ...row.value };
      }
    }

    return { data: merged, source: 'supabase', error: null };
  } catch (err) {
    return {
      data: PREVIEW_SITE_SETTINGS,
      source: 'preview',
      error: err?.message || null,
    };
  }
}
