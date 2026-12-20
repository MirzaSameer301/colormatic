import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MESSAGE_TEMPLATES,
  getChangedFieldNames,
  getSettingsCompleteness,
  isValidPakistaniIban,
  messageTemplatesSchema,
  paymentMethodsSchema,
} from './settings.js';

describe('site settings validation', () => {
  it('validates Pakistani IBAN format with or without spaces', () => {
    expect(isValidPakistaniIban('PK36SCBL0000001123456702')).toBe(true);
    expect(isValidPakistaniIban('pk36 scbl 0000 0011 2345 6702')).toBe(true);
    expect(isValidPakistaniIban('PK00EXAMPLE')).toBe(false);
    expect(isValidPakistaniIban('GB82WEST12345698765432')).toBe(false);
  });

  it('rejects enabling bank transfer when bank details are incomplete or IBAN is invalid', () => {
    const missing = paymentMethodsSchema.safeParse({
      cod: { enabled: true, label: 'Cash on Delivery' },
      bank_transfer: {
        enabled: true,
        label: 'Direct Bank Transfer',
        bank_name: 'Meezan Bank',
        account_title: '',
        account_number: '12345',
        iban: 'PK00BAD',
        instructions: '',
      },
    });
    expect(missing.success).toBe(false);

    const valid = paymentMethodsSchema.safeParse({
      cod: { enabled: true, label: 'Cash on Delivery' },
      bank_transfer: {
        enabled: true,
        label: 'Direct Bank Transfer',
        bank_name: 'Meezan Bank',
        account_title: 'ColorMatic Studio',
        account_number: '01010101234567',
        iban: 'PK36 SCBL 0000 0011 2345 6702',
        instructions: 'Share receipt on WhatsApp.',
      },
    });
    expect(valid.success).toBe(true);
  });

  it('rejects unknown placeholders in message templates', () => {
    const bad = messageTemplatesSchema.safeParse({
      ...DEFAULT_MESSAGE_TEMPLATES,
      order_confirmed: 'Hello {customer_name}, secret {not_allowed}!',
    });
    expect(bad.success).toBe(false);

    const ok = messageTemplatesSchema.safeParse(DEFAULT_MESSAGE_TEMPLATES);
    expect(ok.success).toBe(true);
  });

  it('reports missing required fields in completeness panel', () => {
    const missing = getSettingsCompleteness({
      store_info: { phone: '', whatsapp: '', email: '', address: '' },
      payment_methods: { cod: { enabled: false }, bank_transfer: { enabled: false } },
    });
    expect(missing.map((item) => item.field)).toEqual([
      'phone',
      'whatsapp',
      'email',
      'address',
      'payment',
    ]);
  });

  it('returns only changed field names and never field values', () => {
    const prev = {
      bank_transfer: { bank_name: 'Old Bank', account_number: '111111', iban: 'PK11AAAA0000000000000001' },
    };
    const next = {
      bank_transfer: { bank_name: 'Old Bank', account_number: '999999', iban: 'PK22BBBB0000000000000002' },
    };
    const changed = getChangedFieldNames(prev, next);
    expect(changed).toEqual(['bank_transfer.account_number', 'bank_transfer.iban']);
    expect(changed.join(',')).not.toContain('999999');
    expect(changed.join(',')).not.toContain('PK22BBBB');
  });
});
