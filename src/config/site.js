export const SITE_CONFIG = {
  name: import.meta.env.VITE_SITE_NAME || 'ColorMatic',
  tagline: 'Precision Printing & Custom Branding for Pakistan',
  description:
    'Modern online printing studio offering business stationery, packaging, apparel, large-format signage, and personalized promotional products across Pakistan.',
  siteUrl: (import.meta.env.VITE_SITE_URL || 'https://colormatic.pk').replace(/\/+$/, ''),
  currency: 'PKR',
};
