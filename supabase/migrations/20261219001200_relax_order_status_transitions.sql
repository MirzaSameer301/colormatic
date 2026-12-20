-- Relax order status transitions for administrators while preserving cancellation reasons.

CREATE OR REPLACE FUNCTION public.prevent_invalid_order_status_transition()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  allow_cancel BOOLEAN := COALESCE(
    current_setting('app.allow_order_cancellation', true),
    ''
  ) = 'true';
BEGIN
  IF NEW.order_status IS NOT DISTINCT FROM OLD.order_status THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only administrators may change order status';
  END IF;

  IF OLD.order_status IN ('delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Terminal order status cannot be changed';
  END IF;

  IF NEW.order_status = 'cancelled' AND NOT allow_cancel THEN
    RAISE EXCEPTION 'Use the cancellation action with a reason';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_invalid_order_status_transition ON public.orders;
CREATE TRIGGER trg_prevent_invalid_order_status_transition
  BEFORE UPDATE OF order_status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_invalid_order_status_transition();
