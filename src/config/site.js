const CANONICAL_SITE_URL = 'https://colormatic.vercel.app';

export function resolveSiteUrl() {
  const configured = String(import.meta.env.VITE_SITE_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return CANONICAL_SITE_URL;
}

export function resolveAbsoluteUrl(path = '') {
  if (!path) return resolveSiteUrl();
  if (/^https?:\/\//i.test(path)) return path;
  const origin = resolveSiteUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return origin ? `${origin}${normalizedPath}` : normalizedPath;
}

export const SITE_CONFIG = {
  name: import.meta.env.VITE_SITE_NAME || 'ColorMatic',
  tagline: 'Precision Printing & Custom Branding for Pakistan',
  description:
    'Modern online printing studio offering custom apparel, mugs, wedding cards, stationery, packaging, signage, and personalized gifts across Pakistan.',
  get siteUrl() {
    return resolveSiteUrl();
  },
  currency: 'PKR',
};
