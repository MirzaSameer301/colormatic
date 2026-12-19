import { PREVIEW_PRODUCTS } from '@/data/previewCatalog';
import { getDisplayStartingPrice } from '@/lib/pricingEngine';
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

function filterSortPaginatePreview({
  categorySlug,
  search,
  pricingMode,
  availability,
  minPrice,
  maxPrice,
  sort = 'featured',
  page = 1,
  pageSize = 9,
}) {
  let list = PREVIEW_PRODUCTS.filter((p) => p.is_active);

  if (categorySlug) {
    list = list.filter((p) => p.category?.slug === categorySlug);
  }
  if (pricingMode && pricingMode !== 'all') {
    list = list.filter((p) => p.pricing_mode === pricingMode);
  }
  if (availability && availability !== 'all') {
    list = list.filter((p) => p.availability_status === availability);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.short_description || '').toLowerCase().includes(q) ||
        (p.category?.name || '').toLowerCase().includes(q)
    );
  }

  const parsedMin = minPrice !== '' && minPrice !== null && minPrice !== undefined ? Number(minPrice) : null;
  const parsedMax = maxPrice !== '' && maxPrice !== null && maxPrice !== undefined ? Number(maxPrice) : null;

  if (Number.isFinite(parsedMin) || Number.isFinite(parsedMax)) {
    list = list.filter((p) => {
      const display = getDisplayStartingPrice(p);
      if (!display) return false;
      if (Number.isFinite(parsedMin) && display.price < parsedMin) return false;
      if (Number.isFinite(parsedMax) && display.price > parsedMax) return false;
      return true;
    });
  }

  const sorted = [...list].sort((a, b) => {
    switch (sort) {
      case 'price_asc': {
        const pa = getDisplayStartingPrice(a)?.price ?? Number.MAX_SAFE_INTEGER;
        const pb = getDisplayStartingPrice(b)?.price ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      case 'price_desc': {
        const pa = getDisplayStartingPrice(a)?.price ?? -1;
        const pb = getDisplayStartingPrice(b)?.price ?? -1;
        return pb - pa;
      }
      case 'name_asc':
        return a.name.localeCompare(b.name);
      case 'newest':
        return Number(b.is_new_arrival) - Number(a.is_new_arrival);
      case 'featured':
      default:
        return (
          Number(b.is_featured) - Number(a.is_featured) ||
          Number(b.is_best_seller) - Number(a.is_best_seller)
        );
    }
  });

  const totalCount = sorted.length;
  const safePage = Math.max(1, Number(page) || 1);
  const start = (safePage - 1) * pageSize;
  const items = sorted.slice(start, start + pageSize);

  return { items, totalCount, page: safePage, pageSize };
}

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
    const result = filterSortPaginatePreview(filters);
    return { ...result, source: 'preview', error: null };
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
        // Fallback to preview only when live catalog appears empty
        const { count: liveCount } = await supabase
          .from('products')
          .select('id', { count: 'exact', head: true });
        if (!liveCount) {
          return { ...filterSortPaginatePreview(filters), source: 'preview', error: null };
        }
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
      return {
        ...filterSortPaginatePreview(filters),
        source: 'preview',
        error: error.message,
      };
    }

    const hasActiveFilter = Boolean(
      categorySlug ||
        categoryId ||
        (search && search.trim()) ||
        (pricingMode && pricingMode !== 'all') ||
        (availability && availability !== 'all') ||
        minPrice ||
        maxPrice
    );

    if ((!data || data.length === 0) && !hasActiveFilter) {
      return { ...filterSortPaginatePreview(filters), source: 'preview', error: null };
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
    return {
      ...filterSortPaginatePreview(filters),
      source: 'preview',
      error: err?.message || 'Unable to load products.',
    };
  }
}

export async function getHomeCollections() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      featured: PREVIEW_PRODUCTS.filter((p) => p.is_featured).slice(0, 4),
      bestSellers: PREVIEW_PRODUCTS.filter((p) => p.is_best_seller).slice(0, 4),
      newArrivals: PREVIEW_PRODUCTS.filter((p) => p.is_new_arrival).slice(0, 4),
      source: 'preview',
      error: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_LIST_SELECT)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(24);

    if (error || !data || data.length === 0) {
      return {
        featured: PREVIEW_PRODUCTS.filter((p) => p.is_featured).slice(0, 4),
        bestSellers: PREVIEW_PRODUCTS.filter((p) => p.is_best_seller).slice(0, 4),
        newArrivals: PREVIEW_PRODUCTS.filter((p) => p.is_new_arrival).slice(0, 4),
        source: 'preview',
        error: error?.message || null,
      };
    }

    return {
      featured: data.filter((p) => p.is_featured).slice(0, 4),
      bestSellers: data.filter((p) => p.is_best_seller).slice(0, 4),
      newArrivals: data.filter((p) => p.is_new_arrival).slice(0, 4),
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      featured: PREVIEW_PRODUCTS.filter((p) => p.is_featured).slice(0, 4),
      bestSellers: PREVIEW_PRODUCTS.filter((p) => p.is_best_seller).slice(0, 4),
      newArrivals: PREVIEW_PRODUCTS.filter((p) => p.is_new_arrival).slice(0, 4),
      source: 'preview',
      error: err?.message || null,
    };
  }
}

export async function getProductBySlug(slug) {
  if (!slug) return { data: null, related: [], source: 'preview', error: 'Missing slug' };

  const getPreviewDetail = () => {
    const match = PREVIEW_PRODUCTS.find((p) => p.slug === slug) || null;
    const related = match
      ? PREVIEW_PRODUCTS.filter(
          (p) => p.id !== match.id && p.category_id === match.category_id
        ).slice(0, 4)
      : [];
    const fallbackRelated =
      related.length < 3 && match
        ? [
            ...related,
            ...PREVIEW_PRODUCTS.filter(
              (p) => p.id !== match.id && !related.some((r) => r.id === p.id)
            ),
          ].slice(0, 4)
        : related;
    return { data: match, related: fallbackRelated, source: 'preview', error: null };
  };

  if (!isSupabaseConfigured || !supabase) {
    return getPreviewDetail();
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_DETAIL_SELECT)
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      const preview = getPreviewDetail();
      if (!data && preview.data) {
        return { ...preview, error: error?.message || null };
      }
      return { data: null, related: [], source: 'supabase', error: error?.message || null };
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
    const preview = getPreviewDetail();
    return { ...preview, error: err?.message || null };
  }
}
