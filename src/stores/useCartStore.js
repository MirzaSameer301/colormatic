import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { calculateLinePricing, clampQuantity, getPrimaryImage, roundMoney } from '@/lib/pricingEngine';
import { isUuid, validatePersistedCartItems } from '@/utils/cartValidation';
import { supabase } from '@/lib/supabase';

function buildCartItemKey({ productId, variantId, selectedOptions, artworkPath }) {
  const sortedOptions = Object.keys(selectedOptions || {})
    .sort()
    .reduce((acc, key) => {
      acc[key] = selectedOptions[key];
      return acc;
    }, {});
  return JSON.stringify({
    p: productId,
    v: variantId || null,
    o: sortedOptions,
    a: artworkPath || null,
  });
}

/**
 * Persistent Zustand cart store for FIXED-PRICE products only.
 * Quotation-based products are explicitly rejected here and routed through QuotationRequestForm.
 * Stored prices are strictly UI estimates — the server recomputes authoritative pricing on checkout.
 */
export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: ({ product, variant, selectedOptions = {}, quantity, artwork = null }) => {
        if (!isUuid(product?.id) || (variant?.id && !isUuid(variant.id))) {
          return { ok: false, error: 'This item is from an unavailable preview catalogue. Please refresh and choose a live product.' };
        }
        if (!product || product.pricing_mode === 'quotation') {
          return { ok: false, error: 'Quotation-only products cannot be added to the cart.' };
        }
        if (product.availability_status === 'out_of_stock') {
          return { ok: false, error: 'This product is currently out of stock.' };
        }

        const safeQty = clampQuantity(quantity ?? product.min_order_quantity ?? 1, product);
        const primaryImage = getPrimaryImage(product);
        const itemKey = buildCartItemKey({
          productId: product.id,
          variantId: variant?.id || null,
          selectedOptions,
          artworkPath: artwork?.path || null,
        });

        const existing = get().items.find((item) => item.key === itemKey);
        const nextQty = existing ? existing.quantity + safeQty : safeQty;

        const computed = calculateLinePricing({
          product,
          variant,
          selectedOptions,
          quantity: nextQty,
        });

        const newItem = {
          key: itemKey,
          productId: product.id,
          productSlug: product.slug,
          productName: product.name,
          sku: variant?.sku || product.sku,
          imagePath: primaryImage?.storage_path || null,
          minOrderQuantity: Math.max(1, Number(product.min_order_quantity) || 1),
          quantityStep: Math.max(1, Number(product.quantity_step) || 1),
          variantId: variant?.id || null,
          variantLabel: variant?.label || null,
          selectedOptions,
          optionSummary: computed.optionSummary,
          artwork: artwork
            ? { path: artwork.path, fileName: artwork.fileName, size: artwork.size }
            : null,
          quantity: nextQty,
          estimatedUnitPrice: computed.effectiveUnitPrice,
          estimatedFlatAdjustments: computed.flatAdjustments,
          estimatedLineTotal: computed.lineTotal,
          tierApplied: computed.tierApplied,
          // Minimal snapshot to recompute estimate when quantity changes in cart
          _pricingSnapshot: {
            pricing_mode: 'fixed',
            base_price: product.base_price,
            sale_price: product.sale_price,
            min_order_quantity: product.min_order_quantity,
            quantity_step: product.quantity_step,
            product_variants: variant ? [variant] : [],
            product_customization_options: product.product_customization_options || [],
          },
        };

        set((state) => ({
          items: existing
            ? state.items.map((item) => (item.key === itemKey ? newItem : item))
            : [...state.items, newItem],
        }));

        return { ok: true, item: newItem };
      },

      updateQuantity: (itemKey, rawQuantity) => {
        set((state) => ({
          items: state.items.map((item) => {
            if (item.key !== itemKey) return item;
            const safeQty = clampQuantity(rawQuantity, {
              min_order_quantity: item.minOrderQuantity,
              quantity_step: item.quantityStep,
            });
            const computed = calculateLinePricing({
              product: item._pricingSnapshot,
              variant: item._pricingSnapshot?.product_variants?.[0] || null,
              selectedOptions: item.selectedOptions,
              quantity: safeQty,
            });
            return {
              ...item,
              quantity: safeQty,
              estimatedUnitPrice: computed.effectiveUnitPrice,
              estimatedFlatAdjustments: computed.flatAdjustments,
              estimatedLineTotal: computed.lineTotal,
              tierApplied: computed.tierApplied,
            };
          }),
        }));
      },

      updateItemCustomization: (itemKey, { selectedOptions, artwork }) => {
        set((state) => {
          const sourceItem = state.items.find((item) => item.key === itemKey);
          if (!sourceItem) return state;

          const nextOptions = selectedOptions ?? sourceItem.selectedOptions;
          const nextArtwork = artwork !== undefined ? artwork : sourceItem.artwork;
          const nextKey = buildCartItemKey({
            productId: sourceItem.productId,
            variantId: sourceItem.variantId,
            selectedOptions: nextOptions,
            artworkPath: nextArtwork?.path || null,
          });
          const computed = calculateLinePricing({
            product: sourceItem._pricingSnapshot,
            variant: sourceItem._pricingSnapshot?.product_variants?.[0] || null,
            selectedOptions: nextOptions,
            quantity: sourceItem.quantity,
          });

          const updatedItem = {
            ...sourceItem,
            key: nextKey,
            selectedOptions: nextOptions,
            optionSummary: computed.optionSummary,
            artwork: nextArtwork,
            estimatedUnitPrice: computed.effectiveUnitPrice,
            estimatedFlatAdjustments: computed.flatAdjustments,
            estimatedLineTotal: computed.lineTotal,
            tierApplied: computed.tierApplied,
          };

          const remaining = state.items.filter((item) => item.key !== itemKey);
          const duplicateIndex = remaining.findIndex((item) => item.key === nextKey);

          if (duplicateIndex >= 0) {
            const duplicate = remaining[duplicateIndex];
            const combinedQuantity = duplicate.quantity + updatedItem.quantity;
            const combinedPricing = calculateLinePricing({
              product: duplicate._pricingSnapshot,
              variant: duplicate._pricingSnapshot?.product_variants?.[0] || null,
              selectedOptions: duplicate.selectedOptions,
              quantity: combinedQuantity,
            });
            remaining[duplicateIndex] = {
              ...duplicate,
              quantity: combinedQuantity,
              estimatedUnitPrice: combinedPricing.effectiveUnitPrice,
              estimatedFlatAdjustments: combinedPricing.flatAdjustments,
              estimatedLineTotal: combinedPricing.lineTotal,
              tierApplied: combinedPricing.tierApplied,
            };
            return { items: remaining };
          }

          return { items: [...remaining, updatedItem] };
        });
      },

      removeItem: (itemKey) => {
        set((state) => ({
          items: state.items.filter((item) => item.key !== itemKey),
        }));
      },

      clearCart: () => set({ items: [] }),

      validatePersistedCart: async () => {
        const result = await validatePersistedCartItems(get().items, supabase);
        set({ items: result.validItems });
        return result;
      },

      getSubtotal: () =>
        roundMoney(
          get().items.reduce((sum, item) => sum + (Number(item.estimatedLineTotal) || 0), 0)
        ),

      getItemCount: () =>
        get().items.reduce((count, item) => count + (Number(item.quantity) || 0), 0),
    }),
    {
      name: 'colormatic-cart-v1',
      version: 1,
    }
  )
);
