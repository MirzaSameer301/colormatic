/**
 * Pure pricing & quantity calculation engine for ColorMatic products.
 * Used for instant UI previews AND mirrored server-side in Supabase Edge Functions
 * (browser-calculated prices are NEVER trusted during checkout).
 */

export function roundMoney(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round((numeric + Number.EPSILON) * 100) / 100;
}

export function getPrimaryImage(product) {
  const images = product?.product_images || [];
  if (!images.length) return null;
  return (
    images.find((img) => img.is_primary) ||
    [...images].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))[0]
  );
}

export function getDefaultVariant(product) {
  const variants = (product?.product_variants || []).filter((v) => v.is_active !== false);
  if (!variants.length) return null;
  return variants.find((v) => v.is_default) || variants[0];
}

export function getDisplayStartingPrice(product) {
  if (!product || product.pricing_mode === 'quotation') return null;

  const variants = (product.product_variants || []).filter((v) => v.is_active !== false);
  if (variants.length > 0) {
    const prices = variants
      .map((v) => Number(v.sale_price ?? v.price))
      .filter((n) => Number.isFinite(n));
    const originalPrices = variants
      .map((v) => Number(v.price))
      .filter((n) => Number.isFinite(n));
    const minEffective = Math.min(...prices);
    const minOriginal = Math.min(...originalPrices);
    return {
      price: minEffective,
      compareAtPrice: minOriginal > minEffective ? minOriginal : null,
      isRange: new Set(prices).size > 1,
    };
  }

  const effective = Number(product.sale_price ?? product.base_price);
  const original = Number(product.base_price);
  if (!Number.isFinite(effective)) return null;

  return {
    price: effective,
    compareAtPrice: Number.isFinite(original) && original > effective ? original : null,
    isRange: false,
  };
}

export function clampQuantity(rawQuantity, product) {
  const min = Math.max(1, Number(product?.min_order_quantity) || 1);
  const step = Math.max(1, Number(product?.quantity_step) || 1);
  const parsed = Number(rawQuantity);
  if (!Number.isFinite(parsed) || parsed < min) return min;
  if (step === 1) return Math.round(parsed);
  const offset = Math.round((parsed - min) / step) * step;
  return Math.max(min, min + offset);
}

function getTieredBaseUnitPrice(baseUnitPrice, tierPricing, quantity) {
  if (!Array.isArray(tierPricing) || tierPricing.length === 0) {
    return baseUnitPrice;
  }

  const matched = [...tierPricing]
    .filter((tier) => Number(tier?.min_qty) <= quantity && Number.isFinite(Number(tier?.unit_price)))
    .sort((a, b) => Number(b.min_qty) - Number(a.min_qty))[0];

  return matched ? Math.min(baseUnitPrice, Number(matched.unit_price)) : baseUnitPrice;
}

/**
 * Calculates unit price, option adjustments, flat fees, and line total.
 */
export function calculateLinePricing({
  product,
  variant = null,
  selectedOptions = {},
  quantity = 1,
}) {
  if (!product || product.pricing_mode === 'quotation') {
    return {
      isQuotation: true,
      quantity: Math.max(1, Number(quantity) || 1),
      baseUnitPrice: 0,
      effectiveUnitPrice: 0,
      flatAdjustments: 0,
      lineTotal: 0,
      tierApplied: false,
      optionSummary: [],
    };
  }

  const safeQty = Math.max(1, Number(quantity) || Number(product.min_order_quantity) || 1);
  const activeVariant = variant || getDefaultVariant(product);
  const rawBase = activeVariant
    ? Number(activeVariant.sale_price ?? activeVariant.price)
    : Number(product.sale_price ?? product.base_price);

  const baseUnitPrice = Number.isFinite(rawBase) ? rawBase : 0;
  const tieredUnitPrice = getTieredBaseUnitPrice(
    baseUnitPrice,
    activeVariant?.tier_pricing,
    safeQty
  );
  const tierApplied = tieredUnitPrice < baseUnitPrice;

  let perUnitAdjustment = 0;
  let percentAdjustment = 0;
  let flatAdjustments = 0;
  const optionSummary = [];

  const options = (product.product_customization_options || []).filter(
    (opt) => opt.applies_to === 'both' || opt.applies_to === 'fixed'
  );

  for (const option of options) {
    const selectedValue = selectedOptions[option.option_key];
    if (selectedValue === undefined || selectedValue === null || selectedValue === '' || selectedValue === false) {
      continue;
    }

    const choices = Array.isArray(option.choices) ? option.choices : [];

    if (option.input_type === 'checkbox') {
      const choice = choices[0];
      if (selectedValue === true && choice) {
        const mod = Number(choice.price_modifier) || 0;
        if (choice.modifier_type === 'per_unit') perUnitAdjustment += mod;
        else if (choice.modifier_type === 'percent') percentAdjustment += mod;
        else flatAdjustments += mod;
        optionSummary.push({ key: option.option_key, label: option.label, value: choice.label });
      }
      continue;
    }

    if (choices.length > 0) {
      const choice = choices.find((c) => String(c.value) === String(selectedValue));
      if (choice) {
        const mod = Number(choice.price_modifier) || 0;
        if (choice.modifier_type === 'per_unit') perUnitAdjustment += mod;
        else if (choice.modifier_type === 'percent') percentAdjustment += mod;
        else flatAdjustments += mod;
        optionSummary.push({ key: option.option_key, label: option.label, value: choice.label });
      }
    } else {
      optionSummary.push({
        key: option.option_key,
        label: option.label,
        value: typeof selectedValue === 'object' ? JSON.stringify(selectedValue) : String(selectedValue),
      });
    }
  }

  const unitAfterPercent = tieredUnitPrice * (1 + percentAdjustment / 100);
  const effectiveUnitPrice = roundMoney(Math.max(0, unitAfterPercent + perUnitAdjustment));
  const lineTotal = roundMoney(Math.max(0, effectiveUnitPrice * safeQty + flatAdjustments));

  return {
    isQuotation: false,
    quantity: safeQty,
    baseUnitPrice: roundMoney(baseUnitPrice),
    effectiveUnitPrice,
    flatAdjustments: roundMoney(flatAdjustments),
    lineTotal,
    tierApplied,
    optionSummary,
  };
}

export function calculateDeliveryFee(subtotal, deliverySettings) {
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  if (safeSubtotal === 0) return 0;

  const flatFee = Number(deliverySettings?.flat_fee_pkr ?? 350);
  const freeThreshold = Number(deliverySettings?.free_delivery_threshold_pkr ?? 10000);

  if (freeThreshold > 0 && safeSubtotal >= freeThreshold) {
    return 0;
  }
  return roundMoney(Math.max(0, flatFee));
}

export const ADVANCE_PAYMENT_RATE = 0.3;

export function calculateAdvancePayment(totalAmount, rate = ADVANCE_PAYMENT_RATE) {
  const safeTotal = roundMoney(Math.max(0, Number(totalAmount) || 0));
  const numericRate = Number(rate);
  const safeRate =
    Number.isFinite(numericRate) && numericRate >= 0 && numericRate <= 1
      ? numericRate
      : ADVANCE_PAYMENT_RATE;
  const advanceAmount = roundMoney(safeTotal * safeRate);
  const remainingAmount = roundMoney(Math.max(0, safeTotal - advanceAmount));

  return {
    advanceRate: safeRate,
    advanceAmount,
    remainingAmount,
  };
}

export function getOrderPaymentBreakdown(order) {
  const subtotal = roundMoney(Math.max(0, Number(order?.subtotal) || 0));
  const delivery = roundMoney(
    Math.max(0, Number(order?.delivery_charge ?? order?.deliveryCharge) || 0)
  );
  const discount = roundMoney(
    Math.max(0, Number(order?.discount_amount ?? order?.discountAmount) || 0)
  );
  const rawTotal = order?.total_amount ?? order?.totalAmount;
  const total =
    rawTotal !== undefined && rawTotal !== null
      ? roundMoney(Math.max(0, Number(rawTotal) || 0))
      : roundMoney(Math.max(0, subtotal + delivery - discount));

  const fallback = calculateAdvancePayment(total);
  const rawAdvance = order?.advance_payment_amount ?? order?.advancePaymentAmount;
  const rawRemaining = order?.remaining_payment_amount ?? order?.remainingPaymentAmount;
  const hasStoredSplit =
    rawAdvance !== undefined &&
    rawAdvance !== null &&
    rawRemaining !== undefined &&
    rawRemaining !== null &&
    (Number(rawAdvance) > 0 || Number(rawRemaining) > 0 || total === 0);

  const advanceAmount = hasStoredSplit ? roundMoney(Math.max(0, Number(rawAdvance) || 0)) : fallback.advanceAmount;
  const remainingAmount = hasStoredSplit
    ? roundMoney(Math.max(0, Number(rawRemaining) || 0))
    : fallback.remainingAmount;

  const advanceReceived = Boolean(
    order?.advance_payment_received ??
      order?.advancePaymentReceived ??
      order?.payment_status === 'confirmed'
  );

  return {
    subtotal,
    delivery,
    discount,
    total,
    advanceAmount,
    remainingAmount,
    advanceReceived,
    advanceReceivedAt: order?.advance_payment_received_at ?? order?.advancePaymentReceivedAt ?? null,
  };
}

