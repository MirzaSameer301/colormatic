import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppUrl,
  generateWhatsAppMessage,
  normalizePakistaniWhatsAppNumber,
  sanitizeWhatsAppText,
} from './whatsappMessage.js';

describe('normalizePakistaniWhatsAppNumber', () => {
  it.each([
    ['03001234567', '923001234567'],
    ['+92 300 1234567', '923001234567'],
    ['92-300-1234567', '923001234567'],
    ['923001234567', '923001234567'],
    ['0092 300 1234567', '923001234567'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizePakistaniWhatsAppNumber(input)).toBe(expected);
  });

  it.each(['', '123', 'phone', '+1 202 555 0143', '0300'])('rejects invalid number %s', (input) => {
    expect(normalizePakistaniWhatsAppNumber(input)).toBeNull();
  });
});

describe('WhatsApp message templates', () => {
  const baseOrder = {
    customer_name: 'Aisha Khan',
    order_number: 'CM-2026-0001',
    order_status: 'order_placed',
    payment_method: 'cod',
    delivery_address: 'House 12, Blue Area, Islamabad',
    total_amount: 2850,
  };
  const items = [{
    product_name_snapshot: 'Business Cards',
    quantity: 500,
    customization_snapshot: { finish: { label: 'Finish', value: 'Matte' } },
  }];
  const settings = {
    store_info: { name: 'ColorMatic', phone: '+92 300 0000000', whatsapp: '923000000000' },
    payment_methods: { bank_transfer: { configured: false } },
  };

  it('generates an order confirmation message', () => {
    const message = generateWhatsAppMessage({ template: 'order_confirmed', order: baseOrder, items, settings });
    expect(message).toContain('Aisha Khan');
    expect(message).toContain('CM-2026-0001');
    expect(message).toContain('Business Cards x500');
    expect(message).toContain('Matte');
    expect(message).toContain('PKR 2,850');
  });

  it('generates COD payment instructions', () => {
    const message = generateWhatsAppMessage({ template: 'payment_instructions', order: baseOrder, items, settings });
    expect(message).toContain('Cash on Delivery');
    expect(message).toContain('PKR 2,850');
  });

  it('uses configured bank details for transfer instructions', () => {
    const message = generateWhatsAppMessage({
      template: 'payment_instructions',
      order: { ...baseOrder, payment_method: 'bank_transfer' },
      items,
      settings: {
        ...settings,
        payment_methods: {
          bank_transfer: {
            configured: true,
            bank_name: 'Example Bank',
            account_title: 'ColorMatic',
            account_number: '123456789',
            iban: 'PK00EXAMPLE',
          },
        },
      },
    });
    expect(message).toContain('Example Bank');
    expect(message).toContain('123456789');
  });

  it('generates status and cancellation messages', () => {
    const dispatched = generateWhatsAppMessage({ template: 'dispatched', order: { ...baseOrder, order_status: 'dispatched' }, items, settings });
    const cancelled = generateWhatsAppMessage({ template: 'cancelled', order: baseOrder, items, settings, reason: 'Artwork could not be approved.' });
    expect(dispatched).toContain('dispatched');
    expect(cancelled).toContain('cancelled');
    expect(cancelled).toContain('Artwork could not be approved.');
  });

  it('sanitizes text and URL-encodes WhatsApp links', () => {
    expect(sanitizeWhatsAppText('<script>\naddress')).toBe('script address');
    const url = buildWhatsAppUrl('0300-123-4567', 'Hello & thank you');
    expect(url).toContain('https://wa.me/923001234567');
    expect(url).toContain('Hello%20%26%20thank%20you');
  });
});
