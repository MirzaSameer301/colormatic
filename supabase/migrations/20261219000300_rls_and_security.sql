-- =============================================================================
-- ColorMatic — Phase 2 Migration 03: Role Helper, Privilege Guards & RLS
-- =============================================================================
-- Enforces default-deny security across all 14 tables.
-- Customer PII (orders, quotations, logs) is NEVER exposed publicly.
-- Server-side writes to orders/quotations/notification_logs happen exclusively
-- through authenticated Edge Functions using the service role (Phase 5 & 9).

-- -----------------------------------------------------------------------------
-- Non-recursive admin check helper (SECURITY DEFINER prevents RLS recursion)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- Prevent non-admin users from escalating their own role or reactivating accounts
CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active)
     AND COALESCE(auth.role(), '') <> 'service_role'
     AND auth.uid() IS NOT NULL
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only active administrators may change role or account status';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_role ON public.profiles;
CREATE TRIGGER trg_profiles_guard_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_non_admin_role_change();

-- -----------------------------------------------------------------------------
-- Enable Row Level Security on every table
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_customization_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Defense-in-depth: revoke unsafe table privileges from anon
-- -----------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE SELECT ON public.profiles,
                public.orders,
                public.order_items,
                public.order_status_history,
                public.quotations,
                public.quotation_items,
                public.notification_logs,
                public.admin_activity_logs
  FROM anon;

-- -----------------------------------------------------------------------------
-- 1. profiles
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. categories (public read active; admin full CRUD)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS categories_public_read ON public.categories;
CREATE POLICY categories_public_read
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS categories_admin_insert ON public.categories;
CREATE POLICY categories_admin_insert
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS categories_admin_update ON public.categories;
CREATE POLICY categories_admin_update
  ON public.categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS categories_admin_delete ON public.categories;
CREATE POLICY categories_admin_delete
  ON public.categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. products (public read active; admin full CRUD)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS products_public_read ON public.products;
CREATE POLICY products_public_read
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS products_admin_insert ON public.products;
CREATE POLICY products_admin_insert
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS products_admin_update ON public.products;
CREATE POLICY products_admin_update
  ON public.products FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS products_admin_delete ON public.products;
CREATE POLICY products_admin_delete
  ON public.products FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. product_images (public read for active products; admin full CRUD)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS product_images_public_read ON public.product_images;
CREATE POLICY product_images_public_read
  ON public.product_images FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id AND p.is_active = true
    )
  );

DROP POLICY IF EXISTS product_images_admin_insert ON public.product_images;
CREATE POLICY product_images_admin_insert
  ON public.product_images FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_images_admin_update ON public.product_images;
CREATE POLICY product_images_admin_update
  ON public.product_images FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_images_admin_delete ON public.product_images;
CREATE POLICY product_images_admin_delete
  ON public.product_images FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. product_variants (public read active for active products; admin full CRUD)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS product_variants_public_read ON public.product_variants;
CREATE POLICY product_variants_public_read
  ON public.product_variants FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      is_active = true
      AND EXISTS (
        SELECT 1 FROM public.products p
        WHERE p.id = product_variants.product_id AND p.is_active = true
      )
    )
  );

DROP POLICY IF EXISTS product_variants_admin_insert ON public.product_variants;
CREATE POLICY product_variants_admin_insert
  ON public.product_variants FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_variants_admin_update ON public.product_variants;
CREATE POLICY product_variants_admin_update
  ON public.product_variants FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_variants_admin_delete ON public.product_variants;
CREATE POLICY product_variants_admin_delete
  ON public.product_variants FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. product_customization_options (public read for active products; admin CRUD)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS product_customization_public_read ON public.product_customization_options;
CREATE POLICY product_customization_public_read
  ON public.product_customization_options FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_customization_options.product_id AND p.is_active = true
    )
  );

DROP POLICY IF EXISTS product_customization_admin_insert ON public.product_customization_options;
CREATE POLICY product_customization_admin_insert
  ON public.product_customization_options FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_customization_admin_update ON public.product_customization_options;
CREATE POLICY product_customization_admin_update
  ON public.product_customization_options FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_customization_admin_delete ON public.product_customization_options;
CREATE POLICY product_customization_admin_delete
  ON public.product_customization_options FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. orders (ADMIN read/update only; NO direct client INSERT/DELETE)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS orders_admin_select ON public.orders;
CREATE POLICY orders_admin_select
  ON public.orders FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS orders_admin_update ON public.orders;
CREATE POLICY orders_admin_update
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 8. order_items (ADMIN read only; immutable snapshot written server-side)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS order_items_admin_select ON public.order_items;
CREATE POLICY order_items_admin_select
  ON public.order_items FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 9. order_status_history (ADMIN read/insert only; append-only)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS order_status_history_admin_select ON public.order_status_history;
CREATE POLICY order_status_history_admin_select
  ON public.order_status_history FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS order_status_history_admin_insert ON public.order_status_history;
CREATE POLICY order_status_history_admin_insert
  ON public.order_status_history FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 10. quotations (ADMIN read/update only; NO direct client INSERT/DELETE)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS quotations_admin_select ON public.quotations;
CREATE POLICY quotations_admin_select
  ON public.quotations FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS quotations_admin_update ON public.quotations;
CREATE POLICY quotations_admin_update
  ON public.quotations FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 11. quotation_items (ADMIN read/update for proposed pricing)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS quotation_items_admin_select ON public.quotation_items;
CREATE POLICY quotation_items_admin_select
  ON public.quotation_items FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS quotation_items_admin_update ON public.quotation_items;
CREATE POLICY quotation_items_admin_update
  ON public.quotation_items FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 12. site_settings (public read where is_public = true; admin full CRUD)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS site_settings_public_read ON public.site_settings;
CREATE POLICY site_settings_public_read
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (is_public = true OR public.is_admin());

DROP POLICY IF EXISTS site_settings_admin_insert ON public.site_settings;
CREATE POLICY site_settings_admin_insert
  ON public.site_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS site_settings_admin_update ON public.site_settings;
CREATE POLICY site_settings_admin_update
  ON public.site_settings FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS site_settings_admin_delete ON public.site_settings;
CREATE POLICY site_settings_admin_delete
  ON public.site_settings FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 13. notification_logs (ADMIN read only; written by Edge Functions)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS notification_logs_admin_select ON public.notification_logs;
CREATE POLICY notification_logs_admin_select
  ON public.notification_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 14. admin_activity_logs (ADMIN read/insert own; append-only)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS admin_activity_logs_admin_select ON public.admin_activity_logs;
CREATE POLICY admin_activity_logs_admin_select
  ON public.admin_activity_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS admin_activity_logs_admin_insert ON public.admin_activity_logs;
CREATE POLICY admin_activity_logs_admin_insert
  ON public.admin_activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() AND actor_id = auth.uid());
