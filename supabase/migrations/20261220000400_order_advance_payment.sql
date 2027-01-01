-- =============================================================================
-- ColorMatic — Order 30% Advance Payment Tracking & Processing Gate
-- =============================================================================
-- Adds 30% advance payment, 70% remaining payment, and admin confirmation
-- fields to public.orders. Keeps monetary math authoritative in PostgreSQL.

-- 1. Columns on public.orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS advance_payment_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS remaining_payment_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS advance_payment_received BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS advance_payment_received_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS advance_payment_received_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 2. Backfill existing orders deterministically (30% advance, 70% remaining)
UPDATE public.orders
SET
  advance_payment_amount = round(GREATEST(0, COALESCE(total_amount, 0)) * 0.30, 2),
  remaining_payment_amount = GREATEST(0, round(COALESCE(total_amount, 0) - round(GREATEST(0, COALESCE(total_amount, 0)) * 0.30, 2), 2)),
  advance_payment_received = (
    payment_status = 'confirmed'
    OR order_status IN ('payment_confirmed', 'printing_in_progress', 'quality_check', 'dispatched', 'delivered')
  ),
  advance_payment_received_at = CASE
    WHEN (
      payment_status = 'confirmed'
      OR order_status IN ('payment_confirmed', 'printing_in_progress', 'quality_check', 'dispatched', 'delivered')
    ) THEN COALESCE(advance_payment_received_at, updated_at, created_at)
    ELSE advance_payment_received_at
  END
WHERE advance_payment_amount = 0
  AND remaining_payment_amount = 0
  AND total_amount > 0;

-- 3. Integrity constraints (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_orders_advance_nonnegative'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT chk_orders_advance_nonnegative
      CHECK (advance_payment_amount >= 0 AND remaining_payment_amount >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_orders_advance_math'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT chk_orders_advance_math
      CHECK (
        advance_payment_amount <= total_amount
        AND round(advance_payment_amount + remaining_payment_amount, 2) = round(total_amount, 2)
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_orders_advance_payment_received
  ON public.orders(advance_payment_received);

-- 4. Trigger to always keep 30% advance / 70% remaining synced with total_amount
CREATE OR REPLACE FUNCTION public.sync_order_advance_amounts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.advance_payment_amount := round(GREATEST(0, COALESCE(NEW.total_amount, 0)) * 0.30, 2);
  NEW.remaining_payment_amount := GREATEST(0, round(COALESCE(NEW.total_amount, 0) - NEW.advance_payment_amount, 2));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_sync_advance_amounts ON public.orders;
CREATE TRIGGER trg_orders_sync_advance_amounts
  BEFORE INSERT OR UPDATE OF total_amount ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_order_advance_amounts();

-- 5. Admin RPC: mark 30% advance payment received (and optionally start processing)
CREATE OR REPLACE FUNCTION public.mark_order_advance_received_for_admin(
  p_order_id UUID,
  p_received BOOLEAN,
  p_start_processing BOOLEAN DEFAULT true
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  current_order public.orders;
  updated_order public.orders;
  started_processing BOOLEAN := false;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required';
  END IF;

  SELECT * INTO current_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF current_order.order_status IN ('cancelled', 'delivered') THEN
    RAISE EXCEPTION 'Advance payment cannot be changed for a % order', current_order.order_status;
  END IF;

  IF p_received THEN
    started_processing := COALESCE(p_start_processing, true) AND current_order.order_status = 'order_placed';

    IF started_processing THEN
      PERFORM set_config('app.allow_order_confirmation', 'true', true);
    END IF;

    UPDATE public.orders
    SET advance_payment_received = true,
        advance_payment_received_at = COALESCE(current_order.advance_payment_received_at, now()),
        advance_payment_received_by = auth.uid(),
        order_status = CASE
          WHEN started_processing THEN 'design_preparation'::public.order_status
          ELSE current_order.order_status
        END,
        handled_by = auth.uid()
    WHERE id = p_order_id
    RETURNING * INTO updated_order;

    IF started_processing THEN
      UPDATE public.order_status_history history
      SET note = '30% advance payment received — order processing started'
      FROM (
        SELECT id
        FROM public.order_status_history
        WHERE order_id = p_order_id
          AND to_status = 'design_preparation'
        ORDER BY created_at DESC
        LIMIT 1
      ) latest
      WHERE history.id = latest.id;
    END IF;

    INSERT INTO public.admin_activity_logs (
      actor_id,
      action,
      entity_type,
      entity_id,
      metadata
    ) VALUES (
      auth.uid(),
      'order_advance_received',
      'order',
      p_order_id,
      jsonb_build_object(
        'order_number', updated_order.order_number,
        'advance_payment_amount', updated_order.advance_payment_amount,
        'remaining_payment_amount', updated_order.remaining_payment_amount,
        'started_processing', started_processing
      )
    );
  ELSE
    UPDATE public.orders
    SET advance_payment_received = false,
        advance_payment_received_at = NULL,
        advance_payment_received_by = NULL,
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
      'order_advance_reverted',
      'order',
      p_order_id,
      jsonb_build_object(
        'order_number', updated_order.order_number,
        'advance_payment_amount', updated_order.advance_payment_amount
      )
    );
  END IF;

  RETURN updated_order;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_order_advance_received_for_admin(UUID, BOOLEAN, BOOLEAN) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.mark_order_advance_received_for_admin(UUID, BOOLEAN, BOOLEAN) FROM anon;
GRANT EXECUTE ON FUNCTION public.mark_order_advance_received_for_admin(UUID, BOOLEAN, BOOLEAN) TO authenticated;
