-- =============================================================================
-- ColorMatic — Slice 1 Migration: Site Settings, Message Templates & RLS
-- =============================================================================
-- STATUS: PROPOSED ONLY — DO NOT APPLY UNTIL APPROVED BY PROJECT OWNER.
-- Safe to run idempotently: never overwrites existing admin-saved values.
-- NEVER store API keys, webhook secrets, or passwords in site_settings.

-- 1. Ensure baseline public keys exist with the expanded fields while preserving
--    any values already saved by administrators.
INSERT INTO public.site_settings (key, value, is_public)
VALUES
  (
    'store_info',
    jsonb_build_object(
      'name', 'ColorMatic',
      'tagline', 'Precision Printing & Custom Branding for Pakistan',
      'email', '',
      'phone', '',
      'whatsapp', '',
      'address', '',
      'city', '',
      'business_hours', '',
      'logo_path', '',
      'currency', 'PKR',
      'social_links', jsonb_build_object(
        'facebook', '',
        'instagram', '',
        'tiktok', '',
        'youtube', ''
      )
    ),
    true
  ),
  (
    'delivery_settings',
    jsonb_build_object(
      'flat_fee_pkr', 350,
      'free_delivery_threshold_pkr', 10000,
      'estimated_days_label', '3–5 business days across Pakistan'
    ),
    true
  ),
  (
    'payment_methods',
    jsonb_build_object(
      'cod', jsonb_build_object(
        'enabled', true,
        'label', 'Cash on Delivery'
      ),
      'bank_transfer', jsonb_build_object(
        'enabled', false,
        'configured', false,
        'label', 'Direct Bank Transfer',
        'bank_name', '',
        'account_title', '',
        'account_number', '',
        'iban', '',
        'instructions', ''
      )
    ),
    true
  ),
  (
    'seo_defaults',
    jsonb_build_object(
      'title_suffix', 'ColorMatic',
      'default_description', 'Custom printing and branding studio in Pakistan for stationery, packaging, apparel, signage, and promotional items.',
      'og_image_path', ''
    ),
    true
  ),
  (
    'message_templates',
    jsonb_build_object(
      'order_confirmed', E'Assalam-o-Alaikum {customer_name},\n\nYour order {order_number} has been confirmed.\nNext step: our team will prepare the design for approval.\n\nOrder items:\n{items}\n\nTotal: {total}\nDelivery address: {address}\n\nThank you,\n{store_name} | {store_phone}',
      'payment_instructions', E'Assalam-o-Alaikum {customer_name},\n\nPayment information for order {order_number}:\n{bank_details}\nAmount due: {total}\n\nOrder items:\n{items}\n\nThank you,\n{store_name} | {store_phone}',
      'design_approval', E'Assalam-o-Alaikum {customer_name},\n\nUpdate for order {order_number}:\nCurrent status: {status}.\nPlease review and approve your artwork before production begins.\n\nOrder items:\n{items}\n\nThank you,\n{store_name} | {store_phone}',
      'printing', E'Assalam-o-Alaikum {customer_name},\n\nUpdate for order {order_number}:\nCurrent status: {status}.\nYour order is currently in printing.\n\nOrder items:\n{items}\n\nTotal: {total}\n\nThank you,\n{store_name} | {store_phone}',
      'dispatched', E'Assalam-o-Alaikum {customer_name},\n\nUpdate for order {order_number}:\nYour order has been dispatched for delivery.\n\nOrder items:\n{items}\n\nTotal: {total}\nDelivery address: {address}\n\nThank you,\n{store_name} | {store_phone}',
      'delivered', E'Assalam-o-Alaikum {customer_name},\n\nYour order {order_number} has been delivered.\nThank you for choosing {store_name}!\n\nOrder items:\n{items}\n\nTotal: {total}\n\n{store_name} | {store_phone}',
      'cancelled', E'Assalam-o-Alaikum {customer_name},\n\nYour order {order_number} has been cancelled.\nReason: {reason}\n\nPlease contact us if you have any questions.\n\nThank you,\n{store_name} | {store_phone}',
      'quotation', E'Assalam-o-Alaikum {customer_name},\n\nThank you for your inquiry. Here is your custom quotation {quote_number}:\n\nItems:\n{items}\n\nDelivery fee: {delivery_fee}\nQuoted total: {total}\nEstimated turnaround: {turnaround}\nValid until: {valid_until}\n\nReply to confirm or request adjustments.\n\nThank you,\n{store_name} | {store_phone}'
    ),
    false
  )
ON CONFLICT (key) DO NOTHING;

-- 2. Backfill newly introduced nested keys only when absent (existing values win).
UPDATE public.site_settings
SET value = jsonb_build_object(
  'name', 'ColorMatic',
  'tagline', 'Precision Printing & Custom Branding for Pakistan',
  'email', '',
  'phone', '',
  'whatsapp', '',
  'address', '',
  'city', '',
  'business_hours', '',
  'logo_path', '',
  'currency', 'PKR',
  'social_links', jsonb_build_object('facebook', '', 'instagram', '', 'tiktok', '', 'youtube', '')
) || value
WHERE key = 'store_info';

UPDATE public.site_settings
SET value = jsonb_set(
  value,
  '{bank_transfer}',
  jsonb_build_object(
    'enabled', false,
    'configured', false,
    'label', 'Direct Bank Transfer',
    'bank_name', '',
    'account_title', '',
    'account_number', '',
    'iban', '',
    'instructions', ''
  ) || COALESCE(value->'bank_transfer', '{}'::jsonb),
  true
)
WHERE key = 'payment_methods';

UPDATE public.site_settings
SET value = jsonb_build_object(
  'title_suffix', 'ColorMatic',
  'default_description', '',
  'og_image_path', ''
) || value
WHERE key = 'seo_defaults';

-- 3. Enforce private visibility on message_templates and whatsapp_settings.
UPDATE public.site_settings
SET is_public = false
WHERE key IN ('message_templates', 'whatsapp_settings');

-- 4. Harden site_settings RLS: anon/non-admin users may ONLY read the four
--    explicitly allow-listed storefront keys when is_public = true.
--    message_templates, whatsapp_settings, and any internal keys are admin-only.
DROP POLICY IF EXISTS site_settings_public_read ON public.site_settings;
CREATE POLICY site_settings_public_read
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      is_public = true
      AND key IN ('store_info', 'delivery_settings', 'payment_methods', 'seo_defaults')
    )
  );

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

-- 5. Enforce 1 MB max branding asset check & existing admin-only writes on
--    catalog-media remain enforced by migration 20261219000400_storage_buckets.sql.
--    Logo and OG image uploads use the existing public `catalog-media` bucket
--    under the `branding/` prefix with admin-only INSERT/UPDATE/DELETE policies.
