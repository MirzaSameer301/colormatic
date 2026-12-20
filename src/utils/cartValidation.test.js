import { describe, expect, it, vi } from 'vitest';
import { isUuid, validatePersistedCartItems } from './cartValidation.js';

describe('isUuid', () => {
  it('accepts UUID identifiers', () => {
    expect(isUuid('11111111-1111-4111-8111-111111111111')).toBe(true);
  });

  it('rejects mock IDs', () => {
    expect(isUuid('prod-matte-cards')).toBe(false);
  });
});

describe('validatePersistedCartItems', () => {
  it('removes mock and unavailable items', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          in: vi.fn(async () => ({
            data: [{
              id: '11111111-1111-4111-8111-111111111111',
              pricing_mode: 'fixed',
              is_active: true,
              availability_status: 'made_to_order',
              product_variants: [{ id: '22222222-2222-4222-8222-222222222222', is_active: true }],
            }],
            error: null,
          })),
        })),
      })),
    };

    const result = await validatePersistedCartItems([
      { productId: '11111111-1111-4111-8111-111111111111', variantId: '22222222-2222-4222-8222-222222222222' },
      { productId: 'prod-matte-cards', variantId: null },
    ], supabase);

    expect(result.validItems).toHaveLength(1);
    expect(result.removedCount).toBe(1);
  });

  it('removes inactive, quotation, and mismatched variant items', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          in: vi.fn(async () => ({
            data: [
              { id: '11111111-1111-4111-8111-111111111111', pricing_mode: 'fixed', is_active: false, product_variants: [] },
              { id: '33333333-3333-4333-8333-333333333333', pricing_mode: 'quotation', is_active: true, product_variants: [] },
              { id: '44444444-4444-4444-8444-444444444444', pricing_mode: 'fixed', is_active: true, product_variants: [{ id: '55555555-5555-4555-8555-555555555555', is_active: true }] },
            ],
            error: null,
          })),
        })),
      })),
    };

    const result = await validatePersistedCartItems([
      { productId: '11111111-1111-4111-8111-111111111111' },
      { productId: '33333333-3333-4333-8333-333333333333' },
      { productId: '44444444-4444-4444-8444-444444444444', variantId: '66666666-6666-4666-8666-666666666666' },
    ], supabase);

    expect(result.validItems).toHaveLength(0);
    expect(result.removedCount).toBe(3);
  });
});
