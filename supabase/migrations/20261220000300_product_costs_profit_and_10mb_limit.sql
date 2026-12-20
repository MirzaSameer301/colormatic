-- =============================================================================
-- ColorMatic — Admin-Only Product Cost, Profit Analytics & 10 MB Artwork Limit
-- =============================================================================
-- STATUS: PROPOSED ONLY — run in Supabase SQL Editor or via `supabase db push`.
-- Never edit previously applied migrations.
--
-- Security design:
--   Actual product/variant costs live in separate admin-only tables
--   (`product_costs`, `variant_costs`) with RLS restricted to `is_admin()` and
--   all privileges revoked from `anon`. This guarantees customers can NEVER read
--   supplier/actual cost prices and storefront `SELECT *` queries keep working.
--   Order line-item cost snapshots live on `order_items`, which is already
--   strictly admin-only via RLS.

-- 1. Admin-only product cost table
CREATE TABLE IF NOT EXISTS public.product_costs (
  product_id UUID PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_product_costs_updated_at ON public.product_costs;
CREATE TRIGGER trg_product_costs_updated_at
  BEFORE UPDATE ON public.product_costs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.product_costs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.product_costs FROM PUBLIC;
REVOKE ALL ON public.product_costs FROM anon;

DROP POLICY IF EXISTS product_costs_admin_select ON public.product_costs;
CREATE POLICY product_costs_admin_select
  ON public.product_costs FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS product_costs_admin_insert ON public.product_costs;
CREATE POLICY product_costs_admin_insert
  ON public.product_costs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_costs_admin_update ON public.product_costs;
CREATE POLICY product_costs_admin_update
  ON public.product_costs FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_costs_admin_delete ON public.product_costs;
CREATE POLICY product_costs_admin_delete
  ON public.product_costs FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 2. Admin-only variant cost table
CREATE TABLE IF NOT EXISTS public.variant_costs (
  variant_id UUID PRIMARY KEY REFERENCES public.product_variants(id) ON DELETE CASCADE,
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_variant_costs_updated_at ON public.variant_costs;
CREATE TRIGGER trg_variant_costs_updated_at
  BEFORE UPDATE ON public.variant_costs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.variant_costs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.variant_costs FROM PUBLIC;
REVOKE ALL ON public.variant_costs FROM anon;

DROP POLICY IF EXISTS variant_costs_admin_select ON public.variant_costs;
CREATE POLICY variant_costs_admin_select
  ON public.variant_costs FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS variant_costs_admin_insert ON public.variant_costs;
CREATE POLICY variant_costs_admin_insert
  ON public.variant_costs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS variant_costs_admin_update ON public.variant_costs;
CREATE POLICY variant_costs_admin_update
  ON public.variant_costs FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS variant_costs_admin_delete ON public.variant_costs;
CREATE POLICY variant_costs_admin_delete
  ON public.variant_costs FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 3. Immutable cost snapshots on admin-only order_items
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS unit_cost_snapshot NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (unit_cost_snapshot >= 0),
  ADD COLUMN IF NOT EXISTS line_cost_total NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (line_cost_total >= 0);

-- 4. Reduce private customer-artwork bucket file size limit to 10 MB
UPDATE storage.buckets
SET file_size_limit = 10485760 -- 10 MB
WHERE id = 'customer-artwork';

-- 5. Update admin dashboard analytics RPC with cost, profit, and product totals
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_analytics(
  p_start timestamptz,
  p_end timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required';
  END IF;

  IF p_start IS NULL OR p_end IS NULL OR p_start >= p_end THEN
    RAISE EXCEPTION 'Invalid analytics date range';
  END IF;

  WITH scoped AS (
    SELECT o.*
    FROM public.orders o
    WHERE o.created_at >= p_start
      AND o.created_at < p_end
  ),
  accounting AS (
    SELECT
      count(*) FILTER (WHERE order_status <> 'cancelled') AS non_cancelled_orders,
      count(*) FILTER (WHERE order_status = 'cancelled') AS cancelled_orders,
      count(*) FILTER (WHERE order_status = 'delivered') AS completed_orders,
      count(*) FILTER (WHERE order_status NOT IN ('delivered', 'cancelled')) AS pending_orders,
      coalesce(sum(total_amount) FILTER (
        WHERE order_status <> 'cancelled'
      ), 0) AS gross_order_value,
      coalesce(sum(total_amount) FILTER (
        WHERE order_status <> 'cancelled'
          AND payment_status = 'confirmed'
      ), 0) AS paid_revenue,
      coalesce(sum(total_amount) FILTER (
        WHERE order_status <> 'cancelled'
          AND payment_status IN ('pending', 'awaiting_verification')
      ), 0) AS pending_payments,
      coalesce(sum(total_amount) FILTER (
        WHERE order_status <> 'cancelled'
          AND payment_status = 'refunded'
      ), 0) AS refunded_amount,
      coalesce(sum(total_amount) FILTER (WHERE order_status = 'cancelled'), 0) AS cancelled_value
    FROM scoped
  ),
  cost_accounting AS (
    SELECT
      coalesce(sum(oi.line_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status <> 'refunded'
      ), 0) AS product_sales_total,
      coalesce(sum(oi.line_cost_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status <> 'refunded'
      ), 0) AS total_product_cost,
      coalesce(sum(oi.line_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status = 'confirmed'
      ), 0) AS paid_product_sales,
      coalesce(sum(oi.line_cost_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status = 'confirmed'
      ), 0) AS paid_product_cost
    FROM public.order_items oi
    JOIN scoped o ON o.id = oi.order_id
  ),
  products AS (
    SELECT count(*) AS total_products
    FROM public.products
  ),
  daily_orders AS (
    SELECT
      (created_at AT TIME ZONE 'Asia/Karachi')::date AS analytics_date,
      coalesce(sum(total_amount) FILTER (
        WHERE order_status <> 'cancelled'
          AND payment_status = 'confirmed'
      ), 0) AS revenue,
      coalesce(sum(total_amount) FILTER (
        WHERE order_status <> 'cancelled'
          AND payment_status <> 'refunded'
      ), 0) AS gross_sales,
      count(*) FILTER (WHERE order_status <> 'cancelled') AS orders
    FROM scoped
    GROUP BY 1
  ),
  daily_items AS (
    SELECT
      (o.created_at AT TIME ZONE 'Asia/Karachi')::date AS analytics_date,
      coalesce(sum(oi.line_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status <> 'refunded'
      ), 0) AS product_sales,
      coalesce(sum(oi.line_cost_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status <> 'refunded'
      ), 0) AS cost
    FROM public.order_items oi
    JOIN scoped o ON o.id = oi.order_id
    GROUP BY 1
  ),
  daily AS (
    SELECT
      d.analytics_date,
      d.revenue,
      d.gross_sales,
      d.orders,
      coalesce(di.cost, 0) AS cost,
      coalesce(di.product_sales, 0) - coalesce(di.cost, 0) AS profit
    FROM daily_orders d
    LEFT JOIN daily_items di ON di.analytics_date = d.analytics_date
  ),
  status_counts AS (
    SELECT order_status::text AS status, count(*) AS count
    FROM scoped
    GROUP BY order_status
  ),
  payment_counts AS (
    SELECT payment_status::text AS status, count(*) AS count
    FROM scoped
    GROUP BY payment_status
  ),
  best_selling AS (
    SELECT
      oi.product_name_snapshot AS name,
      oi.product_id,
      sum(oi.quantity) AS quantity,
      coalesce(sum(oi.line_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status <> 'refunded'
      ), 0) AS revenue,
      coalesce(sum(oi.line_cost_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status <> 'refunded'
      ), 0) AS cost
    FROM public.order_items oi
    JOIN scoped o ON o.id = oi.order_id
    GROUP BY oi.product_name_snapshot, oi.product_id
    ORDER BY sum(oi.quantity) DESC, oi.product_name_snapshot
    LIMIT 10
  ),
  category_sales AS (
    SELECT
      coalesce(c.name, 'Uncategorised') AS name,
      coalesce(sum(oi.line_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status <> 'refunded'
      ), 0) AS revenue,
      coalesce(sum(oi.line_cost_total) FILTER (
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status <> 'refunded'
      ), 0) AS cost,
      sum(oi.quantity) AS quantity
    FROM public.order_items oi
    JOIN scoped o ON o.id = oi.order_id
    LEFT JOIN public.products p ON p.id = oi.product_id
    LEFT JOIN public.categories c ON c.id = p.category_id
    GROUP BY c.name
    ORDER BY revenue DESC
  ),
  recent_orders AS (
    SELECT
      o.id,
      o.order_number,
      o.order_status::text AS order_status,
      o.payment_status::text AS payment_status,
      o.total_amount,
      o.created_at
    FROM scoped o
    ORDER BY o.created_at DESC
    LIMIT 10
  )
  SELECT jsonb_build_object(
    'kpis', jsonb_build_object(
      'gross_order_value', accounting.gross_order_value,
      'paid_revenue', accounting.paid_revenue,
      'pending_payments', accounting.pending_payments,
      'cancelled_value', accounting.cancelled_value,
      'refunded_amount', accounting.refunded_amount,
      'product_sales_total', cost_accounting.product_sales_total,
      'total_product_cost', cost_accounting.total_product_cost,
      'total_profit', cost_accounting.product_sales_total - cost_accounting.total_product_cost,
      'paid_product_sales', cost_accounting.paid_product_sales,
      'paid_product_cost', cost_accounting.paid_product_cost,
      'paid_profit', cost_accounting.paid_product_sales - cost_accounting.paid_product_cost,
      'total_orders', accounting.non_cancelled_orders,
      'cancelled_orders', accounting.cancelled_orders,
      'average_order_value', CASE WHEN accounting.non_cancelled_orders > 0
        THEN accounting.gross_order_value / accounting.non_cancelled_orders ELSE 0 END,
      'pending_orders', accounting.pending_orders,
      'completed_orders', accounting.completed_orders,
      'total_products', products.total_products
    ),
    'daily', (SELECT coalesce(jsonb_agg(jsonb_build_object(
      'date', analytics_date,
      'revenue', revenue,
      'gross_sales', gross_sales,
      'cost', cost,
      'profit', profit,
      'orders', orders
    ) ORDER BY analytics_date), '[]'::jsonb) FROM daily),
    'order_status', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', status, 'value', count)), '[]'::jsonb) FROM status_counts),
    'payment_status', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', status, 'value', count)), '[]'::jsonb) FROM payment_counts),
    'best_selling_products', (SELECT coalesce(jsonb_agg(jsonb_build_object(
      'name', name,
      'quantity', quantity,
      'revenue', revenue,
      'cost', cost,
      'profit', revenue - cost
    )), '[]'::jsonb) FROM best_selling),
    'category_sales', (SELECT coalesce(jsonb_agg(jsonb_build_object(
      'name', name,
      'quantity', quantity,
      'revenue', revenue,
      'cost', cost,
      'profit', revenue - cost
    )), '[]'::jsonb) FROM category_sales),
    'recent_orders', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'order_number', order_number, 'order_status', order_status, 'payment_status', payment_status, 'total_amount', total_amount, 'created_at', created_at)), '[]'::jsonb) FROM recent_orders)
  ) INTO result
  FROM accounting, cost_accounting, products;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_dashboard_analytics(timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_analytics(timestamptz, timestamptz) TO authenticated;
