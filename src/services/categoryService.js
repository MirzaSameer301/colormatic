import { PREVIEW_CATEGORIES, PREVIEW_PRODUCTS } from '@/data/previewCatalog';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const CATEGORY_SELECT =
  'id, parent_id, name, slug, description, image_path, display_order, is_active, seo_title, seo_description';

/**
 * Fetches active categories from Supabase when configured and populated;
 * transparently falls back to clearly marked preview data otherwise.
 */
export async function getActiveCategories() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: PREVIEW_CATEGORIES, source: 'preview', error: null };
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select(CATEGORY_SELECT)
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      return {
        data: PREVIEW_CATEGORIES,
        source: 'preview',
        error: error.message,
      };
    }

    if (!data || data.length === 0) {
      return { data: PREVIEW_CATEGORIES, source: 'preview', error: null };
    }

    return { data, source: 'supabase', error: null };
  } catch (err) {
    return {
      data: PREVIEW_CATEGORIES,
      source: 'preview',
      error: err?.message || 'Unable to load categories.',
    };
  }
}

export async function getCategoryBySlug(slug) {
  if (!slug) return { data: null, source: 'preview', error: 'Missing category slug' };

  if (!isSupabaseConfigured || !supabase) {
    const match = PREVIEW_CATEGORIES.find((cat) => cat.slug === slug) || null;
    return { data: match, source: 'preview', error: null };
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select(CATEGORY_SELECT)
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      const previewMatch = PREVIEW_CATEGORIES.find((cat) => cat.slug === slug) || null;
      if (!data && previewMatch) {
        return { data: previewMatch, source: 'preview', error: error?.message || null };
      }
      return { data: null, source: 'supabase', error: error?.message || null };
    }

    return { data, source: 'supabase', error: null };
  } catch (err) {
    const previewMatch = PREVIEW_CATEGORIES.find((cat) => cat.slug === slug) || null;
    return { data: previewMatch, source: 'preview', error: err?.message || null };
  }
}

export function getPreviewProductCountByCategory(categorySlug) {
  return PREVIEW_PRODUCTS.filter((p) => p.category?.slug === categorySlug && p.is_active).length;
}
