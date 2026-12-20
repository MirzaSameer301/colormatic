import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const PRODUCT_LIST_SELECT = `
  id,
  category_id,
  name,
  slug,
  sku,
  short_description,
  pricing_mode,
  base_price,
  sale_price,
  min_order_quantity,
  quantity_step,
  availability_status,
  requires_artwork,
  is_featured,
  is_best_seller,
  is_new_arrival,
  is_active,
  badges,
  created_at,
  category:categories(id, name, slug),
  product_images(id, storage_path, alt_text, display_order, is_primary),
  product_variants(id, label, size, material, price, sale_price, tier_pricing, is_default, is_active, display_order)
`;

const PRODUCT_DETAIL_SELECT = `
  ${PRODUCT_LIST_SELECT},
  description,
  specs,
  seo_title,
  seo_description,
  product_customization_options(id, option_key, label, input_type, choices, is_required, applies_to, validation_rules, display_order)
`;

export async function getProducts(filters = {}) {
  const {
    categorySlug,
    categoryId,
    search,
    pricingMode,
    availability,
    minPrice,
    maxPrice,
    sort = 'featured',
    page = 1,
    pageSize = 9,
  } = filters;

  if (!isSupabaseConfigured || !supabase) {
    return { items: [], totalCount: 0, page, pageSize, source: 'supabase', error: 'Supabase is not configured.' };
  }

  try {
    let query = supabase
      .from('products')
      .select(PRODUCT_LIST_SELECT, { count: 'exact' })
      .eq('is_active', true);

    if (categoryId) {
      query = query.eq('category_id', categoryId);
    } else if (categorySlug) {
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .eq('is_active', true)
        .maybeSingle();

      if (!cat) {
        return { items: [], totalCount: 0, page, pageSize, source: 'supabase', error: null };
      }
      query = query.eq('category_id', cat.id);
    }

    if (pricingMode && pricingMode !== 'all') {
      query = query.eq('pricing_mode', pricingMode);
    }
    if (availability && availability !== 'all') {
      query = query.eq('availability_status', availability);
    }
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[,%()]/g, '');
      query = query.or(`name.ilike.%${escaped}%,sku.ilike.%${escaped}%,short_description.ilike.%${escaped}%`);
    }
    if (minPrice !== '' && minPrice !== null && minPrice !== undefined && Number.isFinite(Number(minPrice))) {
      query = query.gte('base_price', Number(minPrice));
    }
    if (maxPrice !== '' && maxPrice !== null && maxPrice !== undefined && Number.isFinite(Number(maxPrice))) {
      query = query.lte('base_price', Number(maxPrice));
    }

    switch (sort) {
      case 'price_asc':
        query = query.order('base_price', { ascending: true, nullsFirst: false });
        break;
      case 'price_desc':
        query = query.order('base_price', { ascending: false, nullsFirst: false });
        break;
      case 'name_asc':
        query = query.order('name', { ascending: true });
        break;
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'featured':
      default:
        query = query
          .order('is_featured', { ascending: false })
          .order('is_best_seller', { ascending: false })
          .order('created_at', { ascending: false });
        break;
    }

    const from = (Math.max(1, page) - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error('Unable to load storefront products:', error);
      return { items: [], totalCount: 0, page, pageSize, source: 'supabase', error: error.message };
    }

    return {
      items: data || [],
      totalCount: count ?? data?.length ?? 0,
      page,
      pageSize,
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    console.error('Unable to load storefront products:', err);
    return { items: [], totalCount: 0, page, pageSize, source: 'supabase', error: err?.message || 'Unable to load products.' };
  }
}

export async function getHomeCollections() {
  if (!isSupabaseConfigured || !supabase) {
    return { featured: [], bestSellers: [], newArrivals: [], source: 'supabase', error: 'Supabase is not configured.' };
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_LIST_SELECT)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(24);

    if (error) {
      console.error('Unable to load homepage collections:', error);
      return { featured: [], bestSellers: [], newArrivals: [], source: 'supabase', error: error.message };
    }
    if (!data || data.length === 0) {
      return { featured: [], bestSellers: [], newArrivals: [], source: 'supabase', error: null };
    }

    return {
      featured: data.filter((p) => p.is_featured).slice(0, 4),
      bestSellers: data.filter((p) => p.is_best_seller).slice(0, 4),
      newArrivals: data.filter((p) => p.is_new_arrival).slice(0, 4),
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    console.error('Unable to load homepage collections:', err);
    return { featured: [], bestSellers: [], newArrivals: [], source: 'supabase', error: err?.message || 'Unable to load products.' };
  }
}

export async function getProductBySlug(slug) {
  if (!slug) return { data: null, related: [], source: 'supabase', error: 'Missing slug' };

  if (!isSupabaseConfigured || !supabase) {
    return { data: null, related: [], source: 'supabase', error: 'Supabase is not configured.' };
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_DETAIL_SELECT)
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      console.error('Unable to load product detail:', error);
      return { data: null, related: [], source: 'supabase', error: error.message };
    }
    if (!data) {
      return { data: null, related: [], source: 'supabase', error: null };
    }

    const sortedOptions = [...(data.product_customization_options || [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );
    const sortedImages = [...(data.product_images || [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );
    const sortedVariants = [...(data.product_variants || [])]
      .filter((v) => v.is_active !== false)
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

    let related = [];
    if (data.category_id) {
      const { data: relData } = await supabase
        .from('products')
        .select(PRODUCT_LIST_SELECT)
        .eq('is_active', true)
        .eq('category_id', data.category_id)
        .neq('id', data.id)
        .limit(4);
      related = relData || [];
    }

    return {
      data: {
        ...data,
        product_images: sortedImages,
        product_variants: sortedVariants,
        product_customization_options: sortedOptions,
      },
      related,
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    console.error('Unable to load product detail:', err);
    return { data: null, related: [], source: 'supabase', error: err?.message || 'Unable to load product detail.' };
  }
}
