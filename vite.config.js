import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import nodeProcess from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CANONICAL_SITE_URL = 'https://colormatic.vercel.app';

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function createSeoAssetsPlugin(rawSiteUrl) {
  const siteUrl = String(rawSiteUrl || '').trim().replace(/\/+$/, '') || CANONICAL_SITE_URL;
  const isValidOrigin = /^https?:\/\/[^/\s]+/i.test(siteUrl);

  return {
    name: 'colormatic-seo-assets',
    transformIndexHtml(html) {
      if (!isValidOrigin) return html;
      return html.replaceAll(
        'content="/images/og-default.jpg"',
        `content="${escapeXml(`${siteUrl}/images/og-default.jpg`)}"`
      );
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
