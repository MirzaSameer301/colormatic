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

function formatItems(items = []) {
  if (!items.length) return '- No item details available';
  return items.map((item) => {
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
  }).join('\n');
}

function formatPkr(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return 'PKR 0';
  return `PKR ${Math.round(numeric).toLocaleString('en-PK')}`;
}

function statusCopy(status) {
  const normalized = String(status || '').replaceAll('_', ' ');
  const copy = {
    'design preparation': 'Our team is preparing the final design and artwork.',
    'design approval': 'Please review and approve the artwork before production starts.',
    'payment confirmed': 'Payment is confirmed. Production preparation is next.',
    'printing in progress': 'Your order is currently in printing.',
    'quality check': 'Your order is in the final quality check.',
    dispatched: 'Your order has been dispatched for delivery.',
    delivered: 'Your order has been delivered.',
  };
  return copy[normalized] || 'Our team will continue to update you on your order.';
}

export function generateWhatsAppMessage({
  template = 'order_confirmed',
  order,
  items = [],
  settings = {},
  reason = '',
}) {
  const storeName = sanitizeWhatsAppText(settings.store_info?.name || 'PrintShop');
  const storePhone = sanitizeWhatsAppText(settings.store_info?.phone || '');
  const storeWhatsapp = sanitizeWhatsAppText(settings.store_info?.whatsapp || '');
  const customerName = sanitizeWhatsAppText(order?.customer_name || 'Customer');
  const orderReference = sanitizeWhatsAppText(order?.order_number || '');
  const address = sanitizeWhatsAppText(order?.delivery_address || '');
  const total = formatPkr(order?.total_amount);
  const itemText = formatItems(items);
  const status = sanitizeWhatsAppText(String(order?.order_status || '').replaceAll('_', ' '));

  const lines = [`Assalam-o-Alaikum ${customerName},`, ''];

  if (template === 'cancelled') {
    lines.push(`Your order ${orderReference} has been cancelled.`);
    const safeReason = sanitizeWhatsAppText(reason);
    if (safeReason) lines.push(`Reason: ${safeReason}`);
    lines.push('', 'Please contact us if you have questions.');
  } else if (template === 'payment_instructions') {
    lines.push(`Payment information for order ${orderReference}:`);
    if (order?.payment_method === 'cod') {
      lines.push('Payment method: Cash on Delivery.', `Please keep ${total} ready when your order arrives.`);
    } else {
      const bank = settings.payment_methods?.bank_transfer;
      lines.push('Payment method: Direct Bank Transfer.');
      if (bank?.configured) {
        if (bank.bank_name) lines.push(`Bank: ${sanitizeWhatsAppText(bank.bank_name)}`);
        if (bank.account_title) lines.push(`Account title: ${sanitizeWhatsAppText(bank.account_title)}`);
        if (bank.account_number) lines.push(`Account number: ${sanitizeWhatsAppText(bank.account_number)}`);
        if (bank.iban) lines.push(`IBAN: ${sanitizeWhatsAppText(bank.iban)}`);
      } else {
        lines.push('Our team will share the verified bank account details before payment is made.');
      }
      lines.push(`Amount: ${total}`);
    }
  } else {
    if (template === 'order_confirmed') {
      lines.push(`Your order ${orderReference} has been confirmed.`);
      lines.push('Next step: our team will prepare the design for approval.');
    } else {
      lines.push(`Update for order ${orderReference}:`);
      lines.push(`Current status: ${status || 'updated'}.`);
      lines.push(statusCopy(order?.order_status));
    }
  }

  lines.push('', 'Order items:', itemText, '', `Total: ${total}`);
  if (address) lines.push(`Delivery address: ${address}`);
  lines.push('', `Thank you,`, `${storeName}${storePhone ? ` | ${storePhone}` : ''}${storeWhatsapp ? ` | WhatsApp ${storeWhatsapp}` : ''}`);

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function buildWhatsAppUrl(number, message) {
  const normalized = normalizePakistaniWhatsAppNumber(number);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(String(message || ''))}`;
}
