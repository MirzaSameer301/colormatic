-- Phase 8: secure, aggregated admin analytics
-- All monetary rules are applied inside PostgreSQL.
-- Gross: non-cancelled order total including delivery and less discount.
-- Paid revenue: gross for payment_status = 'confirmed'.
-- Pending: gross for payment_status IN ('pending', 'awaiting_verification').
-- Refunded: gross for payment_status = 'refunded' (excluded from paid revenue).
-- Cancelled: orders with order_status = 'cancelled' (excluded from gross, paid, pending, and refunded).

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
          AND payment_status <> 'refunded'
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
  products AS (
    SELECT count(*) AS total_products
    FROM public.products
  ),
  daily AS (
    SELECT
      (created_at AT TIME ZONE 'Asia/Karachi')::date AS analytics_date,
      coalesce(sum(total_amount) FILTER (
        WHERE order_status <> 'cancelled'
          AND payment_status = 'confirmed'
      ), 0) AS revenue,
      count(*) FILTER (WHERE order_status <> 'cancelled') AS orders
    FROM scoped
    GROUP BY 1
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
      ), 0) AS revenue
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
      'total_orders', accounting.non_cancelled_orders,
      'cancelled_orders', accounting.cancelled_orders,
      'average_order_value', CASE WHEN accounting.non_cancelled_orders > 0
        THEN accounting.paid_revenue / accounting.non_cancelled_orders ELSE 0 END,
      'pending_orders', accounting.pending_orders,
      'completed_orders', accounting.completed_orders,
      'total_products', products.total_products
    ),
    'daily', (SELECT coalesce(jsonb_agg(jsonb_build_object('date', analytics_date, 'revenue', revenue, 'orders', orders) ORDER BY analytics_date), '[]'::jsonb) FROM daily),
    'order_status', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', status, 'value', count)), '[]'::jsonb) FROM status_counts),
    'payment_status', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', status, 'value', count)), '[]'::jsonb) FROM payment_counts),
    'best_selling_products', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', name, 'quantity', quantity, 'revenue', revenue)), '[]'::jsonb) FROM best_selling),
    'category_sales', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', name, 'quantity', quantity, 'revenue', revenue)), '[]'::jsonb) FROM category_sales),
    'recent_orders', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'order_number', order_number, 'order_status', order_status, 'payment_status', payment_status, 'total_amount', total_amount, 'created_at', created_at)), '[]'::jsonb) FROM recent_orders)
  ) INTO result
  FROM accounting, products;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_dashboard_analytics(timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_analytics(timestamptz, timestamptz) TO authenticated;
