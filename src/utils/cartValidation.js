export function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ''));
}

export async function validatePersistedCartItems(items, supabase) {
  const sourceItems = Array.isArray(items) ? items : [];
  if (!sourceItems.length) return { validItems: [], removedCount: 0 };
  if (!supabase) return { validItems: [], removedCount: sourceItems.length };

  const productIds = [...new Set(sourceItems
    .map((item) => item.productId)
    .filter(isUuid))];
  if (!productIds.length) return { validItems: [], removedCount: sourceItems.length };

  const { data, error } = await supabase
    .from('products')
    .select('id, pricing_mode, is_active, availability_status, product_variants(id, is_active)')
    .in('id', productIds);

  if (error) throw error;

  const productsById = new Map((data || []).map((product) => [product.id, product]));
  const validItems = sourceItems.filter((item) => {
    if (!isUuid(item.productId)) return false;
    const product = productsById.get(item.productId);
    if (!product || product.is_active !== true) return false;
    if (product.pricing_mode !== 'fixed') return false;

    if (item.variantId) {
      if (!isUuid(item.variantId)) return false;
      const variants = (product.product_variants || []).filter((variant) => variant.is_active !== false);
      if (!variants.some((variant) => variant.id === item.variantId)) return false;
    }

    return true;
  });

  return {
    validItems,
    removedCount: sourceItems.length - validItems.length,
  };
}
