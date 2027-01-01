-- =============================================================================
-- ColorMatic — Product Reviews, Received Photos & Rating Summaries
-- =============================================================================
-- Security model:
-- - Customers submit reviews & photos exclusively via Edge Functions
--   (`create-review-media-upload-url` + `submit-review`) using service role.
-- - Direct anon/customer INSERT, UPDATE, DELETE are denied by RLS & grants.
-- - `review-media` bucket is PUBLIC read-only for raster images (JPEG/PNG/WebP
--   only — SVG is disallowed to eliminate embedded-script risks). Max 5 MB.
-- - `review_rate_limits` stores salted IP hashes strictly for Edge Function
--   abuse prevention (RLS enabled, no public or authenticated policies).
-- - Newly submitted reviews default to `pending` until approved by an admin.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'review_status' AND typnamespace = 'public'::regnamespace
  ) THEN
    CREATE TYPE public.review_status AS ENUM ('pending', 'approved', 'rejected');
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 1. product_reviews
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  reviewer_name text NOT NULL CHECK (char_length(btrim(reviewer_name)) BETWEEN 2 AND 80),
  reviewer_city text CHECK (reviewer_city IS NULL OR char_length(btrim(reviewer_city)) <= 80),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text CHECK (title IS NULL OR char_length(btrim(title)) <= 120),
  comment text NOT NULL CHECK (char_length(btrim(comment)) BETWEEN 10 AND 2000),
  status public.review_status NOT NULL DEFAULT 'pending',
  is_verified_purchase boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_product_status_created
  ON public.product_reviews (product_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_reviews_status_created
  ON public.product_reviews (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_product_reviews_updated_at ON public.product_reviews;
CREATE TRIGGER trg_product_reviews_updated_at
  BEFORE UPDATE ON public.product_reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. product_review_images
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_review_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.product_reviews(id) ON DELETE CASCADE,
  storage_path text NOT NULL CHECK (storage_path ~ '^reviews/[0-9a-f-]+\.(jpg|jpeg|png|webp)$'),
  alt_text text CHECK (alt_text IS NULL OR char_length(alt_text) <= 200),
  display_order smallint NOT NULL DEFAULT 0 CHECK (display_order BETWEEN 0 AND 10),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_review_images_review_order
  ON public.product_review_images (review_id, display_order);

-- -----------------------------------------------------------------------------
-- 3. review_rate_limits (service-role only; never readable by clients)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.review_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_review_rate_limits_ip_created
  ON public.review_rate_limits (ip_hash, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_review_rate_limits_product_ip_created
  ON public.review_rate_limits (product_id, ip_hash, created_at DESC);

-- -----------------------------------------------------------------------------
-- 4. Row Level Security & Privilege Hardening
-- -----------------------------------------------------------------------------
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_review_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.product_reviews FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.product_review_images FROM anon;
REVOKE ALL ON public.review_rate_limits FROM anon, authenticated;

GRANT SELECT ON public.product_reviews TO anon, authenticated;
GRANT SELECT ON public.product_review_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_reviews TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_review_images TO authenticated;

-- product_reviews policies
DROP POLICY IF EXISTS product_reviews_public_read ON public.product_reviews;
CREATE POLICY product_reviews_public_read
  ON public.product_reviews FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      status = 'approved'
      AND EXISTS (
        SELECT 1 FROM public.products p
        WHERE p.id = product_reviews.product_id AND p.is_active = true
      )
    )
  );

DROP POLICY IF EXISTS product_reviews_admin_insert ON public.product_reviews;
CREATE POLICY product_reviews_admin_insert
  ON public.product_reviews FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_reviews_admin_update ON public.product_reviews;
CREATE POLICY product_reviews_admin_update
  ON public.product_reviews FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_reviews_admin_delete ON public.product_reviews;
CREATE POLICY product_reviews_admin_delete
  ON public.product_reviews FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- product_review_images policies
DROP POLICY IF EXISTS product_review_images_public_read ON public.product_review_images;
CREATE POLICY product_review_images_public_read
  ON public.product_review_images FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.product_reviews r
      JOIN public.products p ON p.id = r.product_id
      WHERE r.id = product_review_images.review_id
        AND r.status = 'approved'
        AND p.is_active = true
    )
  );

DROP POLICY IF EXISTS product_review_images_admin_insert ON public.product_review_images;
CREATE POLICY product_review_images_admin_insert
  ON public.product_review_images FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_review_images_admin_update ON public.product_review_images;
CREATE POLICY product_review_images_admin_update
  ON public.product_review_images FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_review_images_admin_delete ON public.product_review_images;
CREATE POLICY product_review_images_admin_delete
  ON public.product_review_images FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. Storage bucket: review-media (public read, raster images only, max 5 MB)
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'review-media',
  'review-media',
  true,
  5242880, -- 5 MB
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS review_media_public_read ON storage.objects;
CREATE POLICY review_media_public_read
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'review-media');

DROP POLICY IF EXISTS review_media_admin_insert ON storage.objects;
CREATE POLICY review_media_admin_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'review-media' AND public.is_admin());

DROP POLICY IF EXISTS review_media_admin_update ON storage.objects;
CREATE POLICY review_media_admin_update
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'review-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'review-media' AND public.is_admin());

DROP POLICY IF EXISTS review_media_admin_delete ON storage.objects;
CREATE POLICY review_media_admin_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'review-media' AND public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. Public aggregate rating summary RPC (counts approved reviews only)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_product_rating_summaries(p_product_ids uuid[] DEFAULT NULL)
RETURNS TABLE (
  product_id uuid,
  review_count bigint,
  average_rating numeric(3, 2),
  star_1 bigint,
  star_2 bigint,
  star_3 bigint,
  star_4 bigint,
  star_5 bigint,
  photo_count bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH review_stats AS (
    SELECT
      r.id,
      r.product_id,
      r.rating,
      COUNT(ri.id) AS image_count
    FROM public.product_reviews r
    JOIN public.products p ON p.id = r.product_id AND p.is_active = true
    LEFT JOIN public.product_review_images ri ON ri.review_id = r.id
    WHERE r.status = 'approved'
      AND (p_product_ids IS NULL OR r.product_id = ANY(p_product_ids))
    GROUP BY r.id, r.product_id, r.rating
  )
  SELECT
    rs.product_id,
    COUNT(*) AS review_count,
    ROUND(AVG(rs.rating)::numeric, 2) AS average_rating,
    COUNT(*) FILTER (WHERE rs.rating = 1) AS star_1,
    COUNT(*) FILTER (WHERE rs.rating = 2) AS star_2,
    COUNT(*) FILTER (WHERE rs.rating = 3) AS star_3,
    COUNT(*) FILTER (WHERE rs.rating = 4) AS star_4,
    COUNT(*) FILTER (WHERE rs.rating = 5) AS star_5,
    COALESCE(SUM(rs.image_count), 0)::bigint AS photo_count
  FROM review_stats rs
  GROUP BY rs.product_id;
$$;

REVOKE ALL ON FUNCTION public.get_product_rating_summaries(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_product_rating_summaries(uuid[]) TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 7. Realtime publication (optional live admin badge updates)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.product_reviews;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;
