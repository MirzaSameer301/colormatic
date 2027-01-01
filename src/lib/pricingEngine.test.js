import { describe, expect, it } from 'vitest';
import {
  ADVANCE_PAYMENT_RATE,
  calculateAdvancePayment,
  getOrderPaymentBreakdown,
} from './pricingEngine.js';

describe('advance payment calculation', () => {
  it('defaults to 30% advance and 70% remaining', () => {
    expect(ADVANCE_PAYMENT_RATE).toBe(0.3);
    expect(calculateAdvancePayment(1000)).toEqual({
      advanceRate: 0.3,
      advanceAmount: 300,
      remainingAmount: 700,
    });
  });

  it('prevents rounding drift on fractional totals', () => {
    const split = calculateAdvancePayment(100.01);
    expect(split.advanceAmount).toBe(30);
    expect(split.remainingAmount).toBe(70.01);
    expect(Math.round((split.advanceAmount + split.remainingAmount) * 100) / 100).toBe(100.01);
  });

  it('handles zero and negative totals safely', () => {
    expect(calculateAdvancePayment(0)).toEqual({
      advanceRate: 0.3,
      advanceAmount: 0,
      remainingAmount: 0,
    });
    expect(calculateAdvancePayment(-500)).toEqual({
      advanceRate: 0.3,
      advanceAmount: 0,
      remainingAmount: 0,
    });
  });

  it('uses stored DB split when available and falls back otherwise', () => {
    expect(
      getOrderPaymentBreakdown({
        subtotal: 2000,
        delivery_charge: 350,
        total_amount: 2350,
        advance_payment_amount: 705,
        remaining_payment_amount: 1645,
        advance_payment_received: true,
        advance_payment_received_at: '2026-12-31T10:00:00Z',
      })
    ).toEqual({
      subtotal: 2000,
      delivery: 350,
      discount: 0,
      total: 2350,
      advanceAmount: 705,
      remainingAmount: 1645,
      advanceReceived: true,
      advanceReceivedAt: '2026-12-31T10:00:00Z',
    });

    const fallback = getOrderPaymentBreakdown({
      subtotal: 1000,
      deliveryCharge: 350,
      totalAmount: 1350,
    });
    expect(fallback.advanceAmount).toBe(405);
    expect(fallback.remainingAmount).toBe(945);
    expect(fallback.advanceReceived).toBe(false);
  });
});
