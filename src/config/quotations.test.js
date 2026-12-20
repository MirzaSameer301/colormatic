import { describe, expect, it } from 'vitest';
import {
  canTransitionQuotationStatus,
  computeQuotationTotals,
  getAllowedNextQuotationStatuses,
  isQuotationFinal,
  quotePricingSchema,
} from './quotations.js';

describe('quotation status transitions', () => {
  it('allows new -> in_review -> quoted -> accepted/rejected/expired', () => {
    expect(canTransitionQuotationStatus('new', 'in_review')).toBe(true);
    expect(canTransitionQuotationStatus('new', 'quoted')).toBe(false);
    expect(canTransitionQuotationStatus('in_review', 'quoted')).toBe(true);
    expect(canTransitionQuotationStatus('quoted', 'accepted')).toBe(true);
    expect(canTransitionQuotationStatus('quoted', 'rejected')).toBe(true);
    expect(canTransitionQuotationStatus('quoted', 'expired')).toBe(true);
  });

  it('allows cancelling from non-final states and blocks leaving final states', () => {
    expect(canTransitionQuotationStatus('new', 'cancelled')).toBe(true);
    expect(canTransitionQuotationStatus('in_review', 'cancelled')).toBe(true);
    expect(canTransitionQuotationStatus('quoted', 'cancelled')).toBe(true);

    for (const status of ['accepted', 'rejected', 'expired', 'converted', 'cancelled']) {
      expect(isQuotationFinal(status)).toBe(true);
      expect(getAllowedNextQuotationStatuses(status)).toEqual([]);
    }
  });
});

describe('quotation pricing calculation & validation', () => {
  it('computes subtotal, delivery fee, and grand total accurately', () => {
    expect(
      computeQuotationTotals(
        [
          { quantity: 200, unit_price: 85.5 },
          { quantity: 100, unit_price: 12 },
        ],
        450
      )
    ).toEqual({
      subtotal: 18300,
      deliveryFee: 450,
      total: 18750,
    });
  });

  it('rejects negative prices or zero quantities', () => {
    const parsed = quotePricingSchema.safeParse({
      items: [{ id: '11111111-1111-1111-1111-111111111111', quantity: 0, unit_price: -5 }],
      delivery_fee: -10,
      valid_until: '',
      estimated_turnaround: '',
      quote_terms: '',
    });
    expect(parsed.success).toBe(false);
  });
});
