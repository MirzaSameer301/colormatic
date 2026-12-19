-- Phase 5: race-safe order submission protection
-- Submission keys are stored in orders.payment_reference as `sub:<uuid>`.
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_unique_submission_key
  ON public.orders(payment_reference)
  WHERE payment_reference LIKE 'sub:%';
