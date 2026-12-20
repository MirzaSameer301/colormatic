/**
 * Builds an encoded WhatsApp click-to-chat URL using the supplied number or VITE_WHATSAPP_NUMBER.
 */
export function buildWhatsAppUrl(message, overrideNumber) {
  const digits = String(overrideNumber || import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  if (!digits) return null;
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
