-- =============================================================================
-- ColorMatic — Phase 2 Migration 05: Default Non-Secret Site Settings
-- =============================================================================
-- Idempotent baseline configuration rows editable later in /admin/settings.
-- NEVER store API keys, webhook secrets, or passwords in site_settings.

INSERT INTO public.site_settings (key, value, is_public)
VALUES
  (
    'store_info',
    jsonb_build_object(
      'name', 'ColorMatic',
      'tagline', 'Precision Printing & Custom Branding for Pakistan',
      'email', 'hello@colormatic.pk',
      'phone', '+92 300 0000000',
      'whatsapp', '923000000000',
      'city', 'Islamabad, Pakistan',
      'currency', 'PKR'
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
        'enabled', true,
        'configured', false,
        'label', 'Direct Bank Transfer',
        'bank_name', '',
        'account_title', '',
        'account_number', '',
        'iban', ''
      )
    ),
    true
  ),
  (
    'seo_defaults',
    jsonb_build_object(
      'title_suffix', 'ColorMatic',
      'default_description', 'Custom printing and branding studio in Pakistan for stationery, packaging, apparel, signage, and promotional items.'
    ),
    true
  ),
  (
    'whatsapp_settings',
    jsonb_build_object(
      'enabled', false,
      'notify_on_order_placed', true,
      'notify_on_status_change', true,
      'notify_on_cancellation', true,
      'notify_on_quotation', true
    ),
    false
  )
ON CONFLICT (key) DO NOTHING;
