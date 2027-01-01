export const COMMON_ORDER_PLACEHOLDERS = [
  'customer_name',
  'order_number',
  'status',
  'total',
  'advance_payment',
  'remaining_payment',
  'items',
  'address',
  'city',
  'store_name',
  'store_phone',
  'store_whatsapp',
  'bank_details',
  'reason',
];

export const QUOTATION_PLACEHOLDERS = [
  'customer_name',
  'quote_number',
  'items',
  'delivery_fee',
  'total',
  'turnaround',
  'valid_until',
  'store_name',
  'store_phone',
  'store_whatsapp',
];

export const DEFAULT_MESSAGE_TEMPLATES = {
  order_confirmed: [
    'Assalam-o-Alaikum {customer_name},',
    '',
    'Your order {order_number} has been confirmed.',
    'Next step: our team will prepare the design for approval.',
    '',
    'Order items:',
    '{items}',
    '',
    'Total: {total}',
    'Delivery address: {address}',
    '',
    'Thank you,',
    '{store_name} | {store_phone}',
  ].join('\n'),
  payment_instructions: [
    'Assalam-o-Alaikum {customer_name},',
    '',
    'Payment information for order {order_number}:',
    '{bank_details}',
    'Order total: {total}',
    '30% advance required to start processing: {advance_payment}',
    'Remaining balance (70%): {remaining_payment}',
    '',
    'Order items:',
    '{items}',
    '',
    'Please share confirmation once the 30% advance payment is sent so we can start processing your order.',
    '',
    'Thank you,',
    '{store_name} | {store_phone}',
  ].join('\n'),
  design_approval: [
    'Assalam-o-Alaikum {customer_name},',
    '',
    'Update for order {order_number}:',
    'Current status: {status}.',
    'Please review and approve your artwork before production begins.',
    '',
    'Order items:',
    '{items}',
    '',
    'Thank you,',
    '{store_name} | {store_phone}',
  ].join('\n'),
  printing: [
    'Assalam-o-Alaikum {customer_name},',
    '',
    'Update for order {order_number}:',
    'Current status: {status}.',
    'Your order is currently in printing.',
    '',
    'Order items:',
    '{items}',
    '',
    'Total: {total}',
    '',
    'Thank you,',
    '{store_name} | {store_phone}',
  ].join('\n'),
  dispatched: [
    'Assalam-o-Alaikum {customer_name},',
    '',
    'Update for order {order_number}:',
    'Your order has been dispatched for delivery.',
    '',
    'Order items:',
    '{items}',
    '',
    'Total: {total}',
    'Delivery address: {address}',
    '',
    'Thank you,',
    '{store_name} | {store_phone}',
  ].join('\n'),
  delivered: [
    'Assalam-o-Alaikum {customer_name},',
    '',
    'Your order {order_number} has been delivered.',
    'Thank you for choosing {store_name}!',
    '',
    'Order items:',
    '{items}',
    '',
    'Total: {total}',
    '',
    '{store_name} | {store_phone}',
  ].join('\n'),
  cancelled: [
    'Assalam-o-Alaikum {customer_name},',
    '',
    'Your order {order_number} has been cancelled.',
    'Reason: {reason}',
    '',
    'Please contact us if you have any questions.',
    '',
    'Thank you,',
    '{store_name} | {store_phone}',
  ].join('\n'),
  quotation: [
    'Assalam-o-Alaikum {customer_name},',
    '',
    'Thank you for your inquiry. Here is your custom quotation {quote_number}:',
    '',
    'Items:',
    '{items}',
    '',
    'Delivery fee: {delivery_fee}',
    'Quoted total: {total}',
    'Estimated turnaround: {turnaround}',
    'Valid until: {valid_until}',
    '',
    'Reply to confirm or request adjustments.',
    '',
    'Thank you,',
    '{store_name} | {store_phone}',
  ].join('\n'),
};

export function sanitizeWhatsAppText(value) {
  const cleaned = String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim();
  return [...cleaned]
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .trim();
}

export function normalizePakistaniWhatsAppNumber(value) {
  if (!value) return null;
  let digits = String(value).replace(/[^0-9]/g, '');
  if (!digits) return null;

  if (digits.startsWith('0092') && digits.length === 14) digits = digits.slice(2);
  if (digits.startsWith('92') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `92${digits.slice(1)}`;
  if (digits.length === 10 && /^[1-9][0-9]{9}$/.test(digits)) return `92${digits}`;

  if (/^923[0-9]{9}$/.test(digits)) return digits;
  return null;
}

export function findUnknownPlaceholders(templateText, allowedPlaceholders = COMMON_ORDER_PLACEHOLDERS) {
  const allowed = new Set(allowedPlaceholders);
  const found = new Set();
  const text = String(templateText || '');
  const regex = /\{([^{}]+)\}/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const token = match[1].trim();
    if (!allowed.has(token)) {
      found.add(`{${token}}`);
    }
  }
  return [...found];
}

export function renderMessageTemplate(templateText, values = {}) {
  return String(templateText || '')
    .replace(/\{([^{}]+)\}/g, (match, rawKey) => {
      const key = rawKey.trim();
      if (!(key in values)) return match;
      return String(values[key] ?? '');
    })
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatItems(items = []) {
  if (!items.length) return '- No item details available';
  return items
    .map((item) => {
      const name = sanitizeWhatsAppText(item.product_name_snapshot || item.productName || 'Product');
      const quantity = Number(item.quantity) || 1;
      const customization = item.customization_snapshot || item.customizationSnapshot || {};
      const details = Object.values(customization)
        .map((value) => {
          if (typeof value === 'object' && value !== null) {
            return sanitizeWhatsAppText(value.value || value.label || '');
          }
          return sanitizeWhatsAppText(value);
        })
        .filter(Boolean);
      return `- ${name} x${quantity}${details.length ? ` (${details.join(', ')})` : ''}`;
    })
    .join('\n');
}

function formatPkr(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return 'PKR 0';
  return `PKR ${Math.round(numeric).toLocaleString('en-PK')}`;
}

function formatBankDetails(order, settings) {
  if (order?.payment_method === 'cod') {
    return 'Payment method: Cash on Delivery.\nPlease keep the exact amount ready when your order arrives.';
  }

  const bank = settings?.payment_methods?.bank_transfer;
  const lines = ['Payment method: Direct Bank Transfer.'];
  if (bank?.configured || (bank?.bank_name && bank?.account_number)) {
    if (bank.bank_name) lines.push(`Bank: ${sanitizeWhatsAppText(bank.bank_name)}`);
    if (bank.account_title) lines.push(`Account title: ${sanitizeWhatsAppText(bank.account_title)}`);
    if (bank.account_number) lines.push(`Account number: ${sanitizeWhatsAppText(bank.account_number)}`);
    if (bank.iban) lines.push(`IBAN: ${sanitizeWhatsAppText(bank.iban)}`);
    if (bank.instructions) lines.push(sanitizeWhatsAppText(bank.instructions));
  } else {
    lines.push('Our team will share the verified bank account details before payment is made.');
  }
  return lines.join('\n');
}

function resolveTemplateText(templateKey, settings) {
  const custom = settings?.message_templates?.[templateKey];
  if (typeof custom === 'string' && custom.trim().length > 0) {
    return custom;
  }
  return DEFAULT_MESSAGE_TEMPLATES[templateKey] || DEFAULT_MESSAGE_TEMPLATES.order_confirmed;
}

export function generateWhatsAppMessage({
  template = 'order_confirmed',
  order = {},
  quotation = null,
  items = [],
  settings = {},
  reason = '',
}) {
  const storeName = sanitizeWhatsAppText(settings.store_info?.name || 'ColorMatic');
  const storePhone = sanitizeWhatsAppText(settings.store_info?.phone || '');
  const storeWhatsapp = sanitizeWhatsAppText(settings.store_info?.whatsapp || '');

  if (template === 'quotation' || quotation) {
    const source = quotation || order || {};
    const templateText = resolveTemplateText('quotation', settings);
    const values = {
      customer_name: sanitizeWhatsAppText(source.customer_name || 'Customer'),
      quote_number: sanitizeWhatsAppText(source.quote_number || source.order_number || ''),
      items: formatItems(items),
      delivery_fee: formatPkr(source.delivery_fee ?? 0),
      total: formatPkr(source.proposed_total ?? source.total_amount ?? 0),
      turnaround: sanitizeWhatsAppText(source.estimated_turnaround || 'To be confirmed'),
      valid_until: sanitizeWhatsAppText(source.valid_until || 'To be confirmed'),
      store_name: storeName,
      store_phone: storePhone,
      store_whatsapp: storeWhatsapp,
    };

    const rendered = renderMessageTemplate(templateText, values)
      .replace(/\s*\|\s*$/gm, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return rendered;
  }

  const safeTemplateKey = DEFAULT_MESSAGE_TEMPLATES[template] ? template : 'order_confirmed';
  const templateText = resolveTemplateText(safeTemplateKey, settings);
  const safeReason = sanitizeWhatsAppText(reason);
  const totalNumeric = Number(order?.total_amount) || 0;
  const hasStoredAdvance =
    order?.advance_payment_amount !== undefined &&
    order?.advance_payment_amount !== null &&
    order?.remaining_payment_amount !== undefined &&
    order?.remaining_payment_amount !== null;
  const advanceNumeric = hasStoredAdvance
    ? Number(order.advance_payment_amount) || 0
    : Math.round((totalNumeric * 0.3 + Number.EPSILON) * 100) / 100;
  const remainingNumeric = hasStoredAdvance
    ? Number(order.remaining_payment_amount) || 0
    : Math.max(0, Math.round((totalNumeric - advanceNumeric + Number.EPSILON) * 100) / 100);
  const values = {
    customer_name: sanitizeWhatsAppText(order?.customer_name || 'Customer'),
    order_number: sanitizeWhatsAppText(order?.order_number || ''),
    status: sanitizeWhatsAppText(String(order?.order_status || 'updated').replaceAll('_', ' ')),
    total: formatPkr(totalNumeric),
    advance_payment: formatPkr(advanceNumeric),
    remaining_payment: formatPkr(remainingNumeric),
    items: formatItems(items),
    address: sanitizeWhatsAppText(order?.delivery_address || ''),
    city: sanitizeWhatsAppText(order?.city || ''),
    store_name: storeName,
    store_phone: storePhone,
    store_whatsapp: storeWhatsapp,
    bank_details: formatBankDetails(order, settings),
    reason: safeReason || 'Not specified',
  };

  return renderMessageTemplate(templateText, values)
    .replace(/\s*\|\s*$/gm, '')
    .replace(/^Delivery address:\s*$/gm, '')
    .replace(/^Reason:\s*Not specified$/gm, safeReason ? `Reason: ${safeReason}` : '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildWhatsAppUrl(number, message) {
  const normalized = normalizePakistaniWhatsAppNumber(number);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(String(message || ''))}`;
}
