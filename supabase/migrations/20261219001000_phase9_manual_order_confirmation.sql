-- Revised Phase 9: manual order confirmation and admin message log
-- No external notification provider or webhook integration is used.

CREATE TABLE IF NOT EXISTS public.admin_order_message_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  template_type TEXT NOT NULL CHECK (template_type IN (
    'order_confirmed',
    'payment_instructions',
    'design_approval',
    'printing',
    'dispatched',
    'delivered',
    'cancelled'
  )),
  message_snapshot TEXT NOT NULL CHECK (
    char_length(trim(message_snapshot)) > 0
    AND char_length(message_snapshot) <= 4000
  ),
  marked_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_order_message_logs_order
  ON public.admin_order_message_logs(order_id, created_at DESC);

ALTER TABLE public.admin_order_message_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_order_message_logs_admin_select ON public.admin_order_message_logs;
CREATE POLICY admin_order_message_logs_admin_select
  ON public.admin_order_message_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS admin_order_message_logs_admin_insert ON public.admin_order_message_logs;
CREATE POLICY admin_order_message_logs_admin_insert
  ON public.admin_order_message_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() AND marked_by = auth.uid());

REVOKE INSERT, UPDATE, DELETE ON public.admin_order_message_logs FROM anon;

CREATE OR REPLACE FUNCTION public.confirm_order_for_admin(p_order_id UUID)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  updated_order public.orders;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required';
  END IF;

  SELECT * INTO updated_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF updated_order.order_status <> 'order_placed' THEN
    RAISE EXCEPTION 'Order is not awaiting confirmation';
  END IF;

  PERFORM set_config('app.allow_order_confirmation', 'true', true);

  UPDATE public.orders
  SET order_status = 'design_preparation',
      handled_by = auth.uid()
  WHERE id = p_order_id
  RETURNING * INTO updated_order;

  INSERT INTO public.admin_activity_logs (
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    auth.uid(),
    'order_confirmed',
    'order',
    p_order_id,
    jsonb_build_object('order_number', updated_order.order_number)
  );

  RETURN updated_order;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_order_for_admin(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.confirm_order_for_admin(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.confirm_order_for_admin(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_order_for_admin(p_order_id UUID, p_reason TEXT)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  updated_order public.orders;
  reason_text TEXT := trim(COALESCE(p_reason, ''));
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required';
  END IF;

  IF char_length(reason_text) < 3 THEN
    RAISE EXCEPTION 'A cancellation reason is required';
  END IF;

  SELECT * INTO updated_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF updated_order.order_status IN ('cancelled', 'delivered') THEN
    RAISE EXCEPTION 'Order cannot be cancelled in its current status';
  END IF;

  PERFORM set_config('app.allow_order_cancellation', 'true', true);

  UPDATE public.orders
  SET order_status = 'cancelled',
      internal_notes = CASE
        WHEN char_length(trim(COALESCE(internal_notes, ''))) = 0 THEN 'Cancellation reason: ' || reason_text
        ELSE internal_notes || E'\nCancellation reason: ' || reason_text
      END,
      handled_by = auth.uid()
  WHERE id = p_order_id
  RETURNING * INTO updated_order;

  UPDATE public.order_status_history history
  SET note = reason_text,
      notify_customer = false
  FROM (
    SELECT id
    FROM public.order_status_history
    WHERE order_id = p_order_id
      AND to_status = 'cancelled'
    ORDER BY created_at DESC
    LIMIT 1
  ) latest
  WHERE history.id = latest.id;

  INSERT INTO public.admin_activity_logs (
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    auth.uid(),
    'order_cancelled',
    'order',
    p_order_id,
    jsonb_build_object('order_number', updated_order.order_number, 'reason', reason_text)
  );

  RETURN updated_order;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_order_for_admin(UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cancel_order_for_admin(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.cancel_order_for_admin(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_order_message_messaged(
  p_order_id UUID,
  p_template_type TEXT,
  p_message_snapshot TEXT
)
RETURNS public.admin_order_message_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  log_row public.admin_order_message_logs;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required';
  END IF;

  IF p_template_type NOT IN (
    'order_confirmed', 'payment_instructions', 'design_approval',
    'printing', 'dispatched', 'delivered', 'cancelled'
  ) THEN
    RAISE EXCEPTION 'Invalid message template';
  END IF;

  IF char_length(trim(COALESCE(p_message_snapshot, ''))) = 0 THEN
    RAISE EXCEPTION 'Message snapshot is required';
  END IF;
  IF char_length(p_message_snapshot) > 4000 THEN
    RAISE EXCEPTION 'Message snapshot is too long';
  END IF;

  INSERT INTO public.admin_order_message_logs (
    order_id,
    template_type,
    message_snapshot,
    marked_by
  ) VALUES (
    p_order_id,
    p_template_type,
    p_message_snapshot,
    auth.uid()
  )
  RETURNING * INTO log_row;

  RETURN log_row;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_order_message_messaged(UUID, TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.mark_order_message_messaged(UUID, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.mark_order_message_messaged(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.prevent_invalid_order_status_transition()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  allow_cancel  BOOLEAN := COALESCE(current_setting('app.allow_order_cancellation', true), '') = 'true';
  allow_confirm BOOLEAN := COALESCE(current_setting('app.allow_order_confirmation', true), '') = 'true';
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

  IF NEW.order_status = 'cancelled' THEN
    IF NOT allow_cancel THEN
      RAISE EXCEPTION 'Use the cancellation action with a reason';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.order_status = 'order_placed' THEN
    IF NEW.order_status <> 'design_preparation' THEN
      RAISE EXCEPTION 'Invalid transition from order_placed';
    END IF;
    IF NOT allow_confirm THEN
      RAISE EXCEPTION 'Use the confirmation action; direct confirmation is not allowed';
    END IF;
    RETURN NEW;
  END IF;

  IF NOT (
       (OLD.order_status = 'design_preparation'   AND NEW.order_status = 'design_approval')
    OR (OLD.order_status = 'design_approval'      AND NEW.order_status = 'payment_confirmed')
    OR (OLD.order_status = 'payment_confirmed'    AND NEW.order_status = 'printing_in_progress')
    OR (OLD.order_status = 'printing_in_progress' AND NEW.order_status = 'quality_check')
    OR (OLD.order_status = 'quality_check'        AND NEW.order_status = 'dispatched')
    OR (OLD.order_status = 'dispatched'           AND NEW.order_status = 'delivered')
  ) THEN
    RAISE EXCEPTION 'Invalid order status transition: % to %', OLD.order_status, NEW.order_status;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_invalid_order_status_transition ON public.orders;
CREATE TRIGGER trg_prevent_invalid_order_status_transition
  BEFORE UPDATE OF order_status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_invalid_order_status_transition();
