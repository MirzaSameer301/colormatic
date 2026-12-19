import { SITE_CONFIG } from '@/config/site';

/**
 * Builds an encoded WhatsApp click-to-chat URL using the configured business number.
 */
export function buildWhatsAppUrl(message, overrideNumber) {
  const digits = String(overrideNumber || SITE_CONFIG.whatsappNumber || '').replace(/\D/g, '');
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
