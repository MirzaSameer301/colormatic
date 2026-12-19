-- =============================================================================
-- ColorMatic — Phase 2 Verification Script (Read-Only)
-- =============================================================================
-- Run this in Supabase SQL Editor AFTER running migrations 01–05.

-- 1. Confirm all 14 tables exist and have RLS enabled
SELECT
  t.tablename,
  t.rowsecurity AS rls_enabled,
  COUNT(p.policyname) AS policy_count
FROM pg_tables t
LEFT JOIN pg_policies p
  ON p.schemaname = t.schemaname AND p.tablename = t.tablename
WHERE t.schemaname = 'public'
  AND t.tablename IN (
    'profiles',
    'categories',
    'products',
    'product_images',
    'product_variants',
    'product_customization_options',
    'orders',
    'order_items',
    'order_status_history',
    'quotations',
    'quotation_items',
    'site_settings',
    'notification_logs',
    'admin_activity_logs'
  )
GROUP BY t.tablename, t.rowsecurity
ORDER BY t.tablename;

-- 2. Confirm storage buckets (customer-artwork MUST show public = false)
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('catalog-media', 'customer-artwork')
ORDER BY id;

-- 3. Confirm storage policies
SELECT policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'storage' AND tablename = 'objects'
  AND (policyname LIKE 'catalog_media_%' OR policyname LIKE 'customer_artwork_%')
ORDER BY policyname;

-- 4. Confirm default site settings seeded (public flags checked)
SELECT key, is_public
FROM public.site_settings
ORDER BY key;

-- 5. Confirm anon cannot read private tables (should all return FALSE)
SELECT
  has_table_privilege('anon', 'public.profiles', 'SELECT') AS anon_profiles,
  has_table_privilege('anon', 'public.orders', 'SELECT') AS anon_orders,
  has_table_privilege('anon', 'public.order_items', 'SELECT') AS anon_order_items,
  has_table_privilege('anon', 'public.quotations', 'SELECT') AS anon_quotations,
  has_table_privilege('anon', 'public.notification_logs', 'SELECT') AS anon_notifications,
  has_table_privilege('anon', 'public.admin_activity_logs', 'SELECT') AS anon_admin_logs;
