-- =============================================================================
-- ColorMatic — Slice 2 Migration Part 2: Quotations Workflow, History & RPCs
-- =============================================================================
-- STATUS: PROPOSED ONLY — DO NOT APPLY UNTIL APPROVED BY PROJECT OWNER.
-- Run AFTER 20261220000190_slice2_quotations_enum.sql has been applied and committed.
-- Never edit previously applied migrations.

-- 1. Extend public.quotations with quote pricing & Slice 3 link columns
ALTER TABLE public.quotations
  ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  ADD COLUMN IF NOT EXISTS estimated_turnaround TEXT,
  ADD COLUMN IF NOT EXISTS quote_terms TEXT,
  ADD COLUMN IF NOT EXISTS quoted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS converted_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source_ip_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_quotations_phone_created
  ON public.quotations(phone, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quotations_ip_hash_created
  ON public.quotations(source_ip_hash, created_at DESC)
  WHERE source_ip_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_quotations_unique_converted_order
  ON public.quotations(converted_order_id)
  WHERE converted_order_id IS NOT NULL;

-- 3. Quotation status history (admin-only audit trail)
CREATE TABLE IF NOT EXISTS public.quotation_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  from_status public.quotation_status,
  to_status public.quotation_status NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quotation_status_history_quote
  ON public.quotation_status_history(quotation_id, created_at DESC);

ALTER TABLE public.quotation_status_history ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.quotation_status_history FROM anon;
REVOKE SELECT ON public.quotation_status_history FROM anon;

DROP POLICY IF EXISTS quotation_status_history_admin_select ON public.quotation_status_history;
CREATE POLICY quotation_status_history_admin_select
  ON public.quotation_status_history FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS quotation_status_history_admin_insert ON public.quotation_status_history;
CREATE POLICY quotation_status_history_admin_insert
  ON public.quotation_status_history FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- 4. Admin manual quotation message log (mirrors admin_order_message_logs)
CREATE TABLE IF NOT EXISTS public.admin_quotation_message_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  template_type TEXT NOT NULL DEFAULT 'quotation' CHECK (template_type IN ('quotation')),
  message_snapshot TEXT NOT NULL CHECK (
    char_length(trim(message_snapshot)) > 0
    AND char_length(message_snapshot) <= 4000
  ),
  marked_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_quotation_message_logs_quote
  ON public.admin_quotation_message_logs(quotation_id, created_at DESC);

ALTER TABLE public.admin_quotation_message_logs ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.admin_quotation_message_logs FROM anon;
REVOKE SELECT ON public.admin_quotation_message_logs FROM anon;

DROP POLICY IF EXISTS admin_quotation_message_logs_admin_select ON public.admin_quotation_message_logs;
CREATE POLICY admin_quotation_message_logs_admin_select
  ON public.admin_quotation_message_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS admin_quotation_message_logs_admin_insert ON public.admin_quotation_message_logs;
CREATE POLICY admin_quotation_message_logs_admin_insert
  ON public.admin_quotation_message_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() AND marked_by = auth.uid());

-- 5. Enforce allowed quotation status transitions in PostgreSQL
-- Allowed:
--   new        -> in_review, cancelled
--   in_review  -> quoted, cancelled
--   quoted     -> accepted, rejected, expired, cancelled
--   (legacy) reviewing -> in_review, quoted, cancelled
--   Final states (accepted, rejected, expired, converted, cancelled) cannot change,
--   except accepted/approved -> converted ONLY via the Slice 3 conversion RPC flag.
CREATE OR REPLACE FUNCTION public.prevent_invalid_quotation_status_transition()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  allow_convert BOOLEAN := COALESCE(
    current_setting('app.allow_quotation_conversion', true),
    ''
  ) = 'true';
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only administrators may change quotation status';
  END IF;

  IF OLD.status::text IN ('rejected', 'expired', 'converted', 'cancelled') THEN
    RAISE EXCEPTION 'Final quotation status (%) cannot be changed', OLD.status;
  END IF;

  IF OLD.status::text IN ('accepted', 'approved') THEN
    IF NEW.status::text = 'converted' AND allow_convert THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Accepted quotation can only transition to converted via the Convert to Order action';
  END IF;

  IF NEW.status::text = 'cancelled' THEN
    RETURN NEW;
  END IF;

  IF NOT (
    (OLD.status::text = 'new' AND NEW.status::text = 'in_review')
    OR (OLD.status::text = 'reviewing' AND NEW.status::text IN ('in_review', 'quoted'))
    OR (OLD.status::text = 'in_review' AND NEW.status::text = 'quoted')
    OR (OLD.status::text = 'quoted' AND NEW.status::text IN ('accepted', 'rejected', 'expired'))
  ) THEN
    RAISE EXCEPTION 'Invalid quotation status transition: % to %', OLD.status, NEW.status;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_invalid_quotation_status_transition ON public.quotations;
CREATE TRIGGER trg_prevent_invalid_quotation_status_transition
  BEFORE UPDATE OF status ON public.quotations
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_invalid_quotation_status_transition();

-- 6. Automatically record quotation status history
CREATE OR REPLACE FUNCTION public.log_quotation_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.quotation_status_history (quotation_id, from_status, to_status, changed_by, note)
    VALUES (NEW.id, NULL, NEW.status, auth.uid(), 'Quotation request submitted');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.quotation_status_history (quotation_id, from_status, to_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quotations_log_status ON public.quotations;
CREATE TRIGGER trg_quotations_log_status
  AFTER INSERT OR UPDATE OF status ON public.quotations
  FOR EACH ROW
  EXECUTE FUNCTION public.log_quotation_status_change();

-- 7. Secure Admin RPCs
CREATE OR REPLACE FUNCTION public.save_quotation_pricing(
  p_quotation_id UUID,
  p_items JSONB,
  p_delivery_fee NUMERIC,
  p_valid_until DATE,
  p_estimated_turnaround TEXT,
  p_quote_terms TEXT,
  p_mark_quoted BOOLEAN DEFAULT false
)
RETURNS public.quotations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  quote_row public.quotations;
  item_entry JSONB;
  item_id UUID;
  item_qty INTEGER;
  item_unit NUMERIC(12, 2);
  item_line NUMERIC(12, 2);
  items_subtotal NUMERIC(12, 2) := 0;
  safe_delivery NUMERIC(12, 2) := round(GREATEST(0, COALESCE(p_delivery_fee, 0)), 2);
  computed_total NUMERIC(12, 2);
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required';
  END IF;

  SELECT * INTO quote_row
  FROM public.quotations
  WHERE id = p_quotation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quotation not found';
  END IF;

  IF quote_row.status::text IN ('accepted', 'approved', 'rejected', 'expired', 'converted', 'cancelled') THEN
    RAISE EXCEPTION 'Cannot edit pricing on a finalized quotation (%)', quote_row.status;
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one quotation line item is required';
  END IF;

  FOR item_entry IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    item_id := (item_entry ->> 'id')::uuid;
    item_qty := (item_entry ->> 'quantity')::integer;
    item_unit := round((item_entry ->> 'unit_price')::numeric, 2);

    IF item_qty IS NULL OR item_qty < 1 THEN
      RAISE EXCEPTION 'Quantity must be at least 1';
    END IF;
    IF item_unit IS NULL OR item_unit < 0 THEN
      RAISE EXCEPTION 'Unit price must be 0 or greater';
    END IF;

    item_line := round(item_unit * item_qty, 2);

    UPDATE public.quotation_items
    SET quantity = item_qty,
        proposed_unit_price = item_unit,
        proposed_line_total = item_line
    WHERE id = item_id
      AND quotation_id = p_quotation_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Quotation item not found for this quotation';
    END IF;

    items_subtotal := items_subtotal + item_line;
  END LOOP;

  computed_total := round(items_subtotal + safe_delivery, 2);

  IF p_mark_quoted AND quote_row.status::text = 'new' THEN
    UPDATE public.quotations
    SET status = 'in_review'::public.quotation_status,
        handled_by = auth.uid()
    WHERE id = p_quotation_id;
  END IF;

  UPDATE public.quotations
  SET delivery_fee = safe_delivery,
      proposed_total = computed_total,
      valid_until = p_valid_until,
      estimated_turnaround = NULLIF(trim(COALESCE(p_estimated_turnaround, '')), ''),
      quote_terms = NULLIF(trim(COALESCE(p_quote_terms, '')), ''),
      handled_by = auth.uid(),
      quoted_at = CASE WHEN p_mark_quoted THEN now() ELSE quoted_at END,
      status = CASE
        WHEN p_mark_quoted AND status::text IN ('in_review', 'reviewing') THEN 'quoted'::public.quotation_status
        ELSE status
      END
  WHERE id = p_quotation_id
  RETURNING * INTO quote_row;

  INSERT INTO public.admin_activity_logs (
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    auth.uid(),
    CASE WHEN p_mark_quoted THEN 'quotation_quoted' ELSE 'quotation_priced' END,
    'quotation',
    p_quotation_id,
    jsonb_build_object(
      'quote_number', quote_row.quote_number,
      'proposed_total', quote_row.proposed_total,
      'delivery_fee', quote_row.delivery_fee,
      'status', quote_row.status::text
    )
  );

  RETURN quote_row;
END;
$$;

REVOKE ALL ON FUNCTION public.save_quotation_pricing(UUID, JSONB, NUMERIC, DATE, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.save_quotation_pricing(UUID, JSONB, NUMERIC, DATE, TEXT, TEXT, BOOLEAN) FROM anon;
GRANT EXECUTE ON FUNCTION public.save_quotation_pricing(UUID, JSONB, NUMERIC, DATE, TEXT, TEXT, BOOLEAN) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_quotation_status(
  p_quotation_id UUID,
  p_next_status public.quotation_status,
  p_note TEXT DEFAULT NULL
)
RETURNS public.quotations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  quote_row public.quotations;
  old_status TEXT;
  clean_note TEXT := NULLIF(trim(COALESCE(p_note, '')), '');
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required';
  END IF;

  SELECT * INTO quote_row
  FROM public.quotations
  WHERE id = p_quotation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quotation not found';
  END IF;

  old_status := quote_row.status::text;

  IF p_next_status::text = 'quoted' AND (quote_row.proposed_total IS NULL OR quote_row.proposed_total < 0) THEN
    RAISE EXCEPTION 'Save quote pricing before marking as quoted';
  END IF;

  UPDATE public.quotations
  SET status = p_next_status,
      handled_by = auth.uid(),
      quoted_at = CASE WHEN p_next_status::text = 'quoted' AND quoted_at IS NULL THEN now() ELSE quoted_at END
  WHERE id = p_quotation_id
  RETURNING * INTO quote_row;

  IF clean_note IS NOT NULL THEN
    UPDATE public.quotation_status_history history
    SET note = clean_note
    FROM (
      SELECT id
      FROM public.quotation_status_history
      WHERE quotation_id = p_quotation_id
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
    'quotation_status_changed',
    'quotation',
    p_quotation_id,
    jsonb_build_object(
      'quote_number', quote_row.quote_number,
      'from_status', old_status,
      'to_status', p_next_status::text
    )
  );

  RETURN quote_row;
END;
$$;

REVOKE ALL ON FUNCTION public.update_quotation_status(UUID, public.quotation_status, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_quotation_status(UUID, public.quotation_status, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.update_quotation_status(UUID, public.quotation_status, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_quotation_message_messaged(
  p_quotation_id UUID,
  p_message_snapshot TEXT
)
RETURNS public.admin_quotation_message_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  log_row public.admin_quotation_message_logs;
  clean_snapshot TEXT := trim(COALESCE(p_message_snapshot, ''));
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required';
  END IF;

  IF char_length(clean_snapshot) = 0 THEN
    RAISE EXCEPTION 'Message snapshot is required';
  END IF;
  IF char_length(clean_snapshot) > 4000 THEN
    RAISE EXCEPTION 'Message snapshot is too long';
  END IF;

  INSERT INTO public.admin_quotation_message_logs (
    quotation_id,
    template_type,
    message_snapshot,
    marked_by
  ) VALUES (
    p_quotation_id,
    'quotation',
    clean_snapshot,
    auth.uid()
  )
  RETURNING * INTO log_row;

  INSERT INTO public.admin_activity_logs (
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    auth.uid(),
    'quotation_messaged',
    'quotation',
    p_quotation_id,
    jsonb_build_object('template_type', 'quotation')
  );

  RETURN log_row;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_quotation_message_messaged(UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.mark_quotation_message_messaged(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.mark_quotation_message_messaged(UUID, TEXT) TO authenticated;

-- 7. Align private customer-artwork bucket MIME allow-list with Edge Function
--    so Windows ZIP, Adobe Illustrator (.ai), and EPS uploads are accepted.
UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'application/postscript',
  'application/eps',
  'application/illustrator',
  'application/vnd.adobe.illustrator',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream'
]
WHERE id = 'customer-artwork';

-- 8. Optional one-time normalization of legacy status rows (run only AFTER
--    20261220000190_slice2_quotations_enum.sql has been committed):
-- UPDATE public.quotations SET status = 'in_review' WHERE status::text = 'reviewing';
-- UPDATE public.quotations SET status = 'accepted'  WHERE status::text = 'approved';
