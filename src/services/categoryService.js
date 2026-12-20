import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const CATEGORY_SELECT =
  'id, parent_id, name, slug, description, image_path, display_order, is_active, seo_title, seo_description';

/** Fetches active categories from Supabase. */
export async function getActiveCategories() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: [], source: 'supabase', error: 'Supabase is not configured.' };
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select(CATEGORY_SELECT)
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      console.error('Unable to load storefront categories:', error);
      return { data: [], source: 'supabase', error: error.message };
    }

    return { data: data || [], source: 'supabase', error: null };
  } catch (err) {
    console.error('Unable to load storefront categories:', err);
    return { data: [], source: 'supabase', error: err?.message || 'Unable to load categories.' };
  }
}

export async function getCategoryBySlug(slug) {
  if (!slug) return { data: null, source: 'supabase', error: 'Missing category slug' };

  if (!isSupabaseConfigured || !supabase) {
    return { data: null, source: 'supabase', error: 'Supabase is not configured.' };
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select(CATEGORY_SELECT)
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      console.error('Unable to load category:', error);
      return { data: null, source: 'supabase', error: error.message };
    }
    if (!data) return { data: null, source: 'supabase', error: null };

    return { data, source: 'supabase', error: null };
  } catch (err) {
    console.error('Unable to load category:', err);
    return { data: null, source: 'supabase', error: err?.message || 'Unable to load category.' };
  }
}
