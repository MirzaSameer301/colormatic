-- Phase 9: secure WhatsApp/n8n notification outbox
-- Credentials remain in Supabase Edge Function secrets.

ALTER TABLE public.notification_logs
  ADD COLUMN IF NOT EXISTS provider_response JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.queue_order_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  event_type text;
  idempotency_key text;
  recipient text;
BEGIN
  recipient := COALESCE(NULLIF(trim(COALESCE(NEW.whatsapp, '')), ''), NULLIF(trim(NEW.phone), ''), '');

  IF TG_OP = 'INSERT' THEN
    event_type := 'order.created';
    idempotency_key := 'order:' || NEW.id::text || ':created';
  ELSIF NEW.order_status IS DISTINCT FROM OLD.order_status THEN
    IF NEW.order_status = 'cancelled' THEN
      event_type := 'order.cancelled';
    ELSE
      event_type := 'order.status_changed';
    END IF;
    idempotency_key := 'order:' || NEW.id::text || ':status:' || NEW.order_status::text;
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.notification_logs (
    idempotency_key,
    entity_type,
    entity_id,
    event_type,
    channel,
    recipient,
    payload,
    status,
    attempt_count,
    next_attempt_at
  ) VALUES (
    idempotency_key,
    'order',
    NEW.id,
    event_type,
    'whatsapp',
    recipient,
    jsonb_build_object(
      'event_id', idempotency_key,
      'event_type', event_type,
      'order_id', NEW.id,
      'order_number', NEW.order_number,
      'from_status', CASE WHEN TG_OP = 'UPDATE' THEN OLD.order_status::text ELSE NULL END,
      'order_status', NEW.order_status::text,
      'payment_status', NEW.payment_status::text,
      'customer_name', NEW.customer_name,
      'customer_phone', recipient,
      'city', NEW.city,
      'delivery_address', NEW.delivery_address,
      'total_amount', NEW.total_amount,
      'occurred_at', now()
    ),
    'queued',
    0,
    now()
  )
  ON CONFLICT (idempotency_key) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_queue_order_notification ON public.orders;
CREATE TRIGGER trg_queue_order_notification
  AFTER INSERT OR UPDATE OF order_status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.queue_order_notification();

CREATE INDEX IF NOT EXISTS idx_notification_logs_queue
  ON public.notification_logs(status, next_attempt_at, attempt_count);
