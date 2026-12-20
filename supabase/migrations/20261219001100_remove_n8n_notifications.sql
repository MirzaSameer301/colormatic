-- Remove Phase 9 n8n/WhatsApp automation artifacts only.
-- Migration 002 remains the owner of public.notification_logs.
-- Migration 010 remains independent and is not referenced here.

DROP TRIGGER IF EXISTS trg_queue_order_notification ON public.orders;
DROP FUNCTION IF EXISTS public.queue_order_notification();
DROP INDEX IF EXISTS public.idx_notification_logs_queue;

ALTER TABLE public.notification_logs
  DROP COLUMN IF EXISTS provider_response,
  DROP COLUMN IF EXISTS next_attempt_at;
