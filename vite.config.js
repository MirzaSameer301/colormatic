import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import nodeProcess from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SITEMAP_PATHS = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/products', priority: '0.9', changefreq: 'daily' },
  { path: '/products/category/apparel-fashion', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/mugs-drinkware', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/gifts-accessories', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/wedding-invitations', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/business-stationery', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/packaging-labels', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/signs-displays', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/photo-personalized', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/stamps-office-seals', priority: '0.8', changefreq: 'weekly' },
  { path: '/products/category/branding-design', priority: '0.8', changefreq: 'weekly' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly' },
  { path: '/faq', priority: '0.6', changefreq: 'monthly' },
  { path: '/privacy-policy', priority: '0.3', changefreq: 'yearly' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly' },
];

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function createSeoAssetsPlugin(rawSiteUrl) {
  const siteUrl = String(rawSiteUrl || '').trim().replace(/\/+$/, '');
  const isValidOrigin = /^https?:\/\/[^/\s]+/i.test(siteUrl);
  let resolvedOutDir = path.resolve(__dirname, 'dist');

  return {
    name: 'colormatic-seo-assets',
    configResolved(config) {
      resolvedOutDir = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml(html) {
      if (!isValidOrigin) return html;
      return html.replaceAll(
        'content="/images/og-default.jpg"',
        `content="${escapeXml(`${siteUrl}/images/og-default.jpg`)}"`
      );
    },
    closeBundle() {
      if (!fs.existsSync(resolvedOutDir) || !isValidOrigin) return;

      const lastmod = new Date().toISOString().slice(0, 10);
      const urls = SITEMAP_PATHS.map(
        (entry) =>
          `  <url>\n    <loc>${escapeXml(`${siteUrl}${entry.path}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
      ).join('\n');

      const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
      fs.writeFileSync(path.join(resolvedOutDir, 'sitemap.xml'), sitemapXml, 'utf8');

      const robotsTxt = [
        'User-agent: *',
        'Allow: /',
        '',
        'Disallow: /admin/',
        'Disallow: /cart',
        'Disallow: /checkout',
        'Disallow: /order-success',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
        '',
      ].join('\n');
      fs.writeFileSync(path.join(resolvedOutDir, 'robots.txt'), robotsTxt, 'utf8');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, 'VITE_');
  const siteUrl = nodeProcess.env.VITE_SITE_URL || env.VITE_SITE_URL || '';

  return {
    plugins: [react(), createSeoAssetsPlugin(siteUrl)],
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      target: 'es2020',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'supabase-vendor': ['@supabase/supabase-js'],
          },
        },
      },
    },
  };
});
