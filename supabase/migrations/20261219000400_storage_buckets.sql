-- =============================================================================
-- ColorMatic — Phase 2 Migration 04: Storage Buckets & Storage RLS Policies
-- =============================================================================
-- 1. catalog-media (PUBLIC): Category and product images managed by admins.
-- 2. customer-artwork (PRIVATE): Customer print files. NEVER publicly readable
--    or listable. Uploads are issued via signed URLs in Edge Functions (Phase 4/5).

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'catalog-media',
    'catalog-media',
    true,
    5242880, -- 5 MB
    ARRAY[
      'image/webp',
      'image/jpeg',
      'image/png',
      'image/svg+xml'
    ]
  ),
  (
    'customer-artwork',
    'customer-artwork',
    false, -- PRIVATE bucket
    26214400, -- 25 MB
    ARRAY[
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/svg+xml',
      'application/postscript',
      'application/eps',
      'application/zip'
    ]
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- catalog-media policies (public SELECT; admin-only write/delete)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS catalog_media_public_read ON storage.objects;
CREATE POLICY catalog_media_public_read
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'catalog-media');

DROP POLICY IF EXISTS catalog_media_admin_insert ON storage.objects;
CREATE POLICY catalog_media_admin_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'catalog-media' AND public.is_admin());

DROP POLICY IF EXISTS catalog_media_admin_update ON storage.objects;
CREATE POLICY catalog_media_admin_update
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'catalog-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'catalog-media' AND public.is_admin());

DROP POLICY IF EXISTS catalog_media_admin_delete ON storage.objects;
CREATE POLICY catalog_media_admin_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'catalog-media' AND public.is_admin());

-- -----------------------------------------------------------------------------
-- customer-artwork policies (STRICTLY PRIVATE — admin access only via RLS;
-- customer uploads use server-issued signed upload URLs via service role)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS customer_artwork_admin_read ON storage.objects;
CREATE POLICY customer_artwork_admin_read
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'customer-artwork' AND public.is_admin());

DROP POLICY IF EXISTS customer_artwork_admin_insert ON storage.objects;
CREATE POLICY customer_artwork_admin_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'customer-artwork' AND public.is_admin());

DROP POLICY IF EXISTS customer_artwork_admin_update ON storage.objects;
CREATE POLICY customer_artwork_admin_update
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'customer-artwork' AND public.is_admin())
  WITH CHECK (bucket_id = 'customer-artwork' AND public.is_admin());

DROP POLICY IF EXISTS customer_artwork_admin_delete ON storage.objects;
CREATE POLICY customer_artwork_admin_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'customer-artwork' AND public.is_admin());
