BEGIN;

-- Standalone test catalogue seed. Run manually; not a migration.
-- All records are explicitly marked [TEST] or TEST- for easy removal.

INSERT INTO public.categories (
  id, name, slug, description, image_path, display_order, is_active,
  seo_title, seo_description
)
VALUES
  (
    '00000000-0000-4000-8000-000000000001',
    '[TEST] Printing',
    'test-printing',
    'Temporary printing catalogue category for checkout testing.',
    NULL,
    900,
    true,
    '[TEST] Printing',
    'Temporary test printing catalogue.'
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    '[TEST] Promotional Items',
    'test-promotional-items',
    'Temporary promotional-items category for checkout testing.',
    NULL,
    901,
    true,
    '[TEST] Promotional Items',
    'Temporary test promotional-items catalogue.'
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  image_path = EXCLUDED.image_path,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active,
  seo_title = EXCLUDED.seo_title,
  seo_description = EXCLUDED.seo_description;

INSERT INTO public.products (
  id, category_id, name, slug, sku, short_description, description,
  pricing_mode, base_price, sale_price, min_order_quantity, quantity_step,
  availability_status, requires_artwork, is_featured, is_best_seller,
  is_new_arrival, is_active, badges, specs, seo_title, seo_description
)
VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    '[TEST] Business Cards',
    'test-business-cards',
    'TEST-CARDS-001',
    'Test fixed-price business cards with variants.',
    'Standalone test product for checkout and variant pricing.',
    'fixed',
    90.00,
    82.00,
    100,
    100,
    'made_to_order',
    true,
    true,
    false,
    true,
    true,
    ARRAY['test'],
    '{"test":true}'::jsonb,
    '[TEST] Business Cards',
    'Test business card catalogue product.'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000002',
    '[TEST] Custom Mug',
    'test-custom-mug',
    'TEST-MUG-001',
    'Test fixed-price mug with required customization.',
    'Standalone test product for customization pricing.',
    'fixed',
    900.00,
    850.00,
    1,
    1,
    'in_stock',
    true,
    false,
    true,
    true,
    true,
    ARRAY['test','custom'],
    '{"test":true}'::jsonb,
    '[TEST] Custom Mug',
    'Test custom mug catalogue product.'
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    '00000000-0000-4000-8000-000000000002',
    '[TEST] Cotton Tote',
    'test-cotton-tote',
    'TEST-TOTE-001',
    'Test fixed-price tote without customization.',
    'Standalone simple test product for checkout.',
    'fixed',
    650.00,
    NULL,
    1,
    1,
    'in_stock',
    false,
    false,
    false,
    false,
    true,
    ARRAY['test'],
    '{"test":true}'::jsonb,
    '[TEST] Cotton Tote',
    'Test tote catalogue product.'
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    '00000000-0000-4000-8000-000000000001',
    '[TEST] Vinyl Banner',
    'test-vinyl-banner',
    'TEST-BANNER-001',
    'Test quotation-required banner.',
    'Standalone test product that must use the quotation flow.',
    'quotation',
    NULL,
    NULL,
    1,
    1,
    'made_to_order',
    true,
    false,
    false,
    false,
    true,
    ARRAY['test','quotation'],
    '{"test":true}'::jsonb,
    '[TEST] Vinyl Banner',
    'Test quotation banner catalogue product.'
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    '00000000-0000-4000-8000-000000000001',
    '[TEST] Flyers',
    'test-flyers',
    'TEST-FLYERS-001',
    'Test fixed-price flyers for checkout.',
    'Standalone test product for catalogue coverage.',
    'fixed',
    28.00,
    26.00,
    100,
    100,
    'made_to_order',
    false,
    false,
    false,
    false,
    true,
    ARRAY['test'],
    '{"test":true}'::jsonb,
    '[TEST] Flyers',
    'Test flyer catalogue product.'
  )
ON CONFLICT (id) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  sku = EXCLUDED.sku,
  short_description = EXCLUDED.short_description,
  description = EXCLUDED.description,
  pricing_mode = EXCLUDED.pricing_mode,
  base_price = EXCLUDED.base_price,
  sale_price = EXCLUDED.sale_price,
  min_order_quantity = EXCLUDED.min_order_quantity,
  quantity_step = EXCLUDED.quantity_step,
  availability_status = EXCLUDED.availability_status,
  requires_artwork = EXCLUDED.requires_artwork,
  is_featured = EXCLUDED.is_featured,
  is_best_seller = EXCLUDED.is_best_seller,
  is_new_arrival = EXCLUDED.is_new_arrival,
  is_active = EXCLUDED.is_active,
  badges = EXCLUDED.badges,
  specs = EXCLUDED.specs,
  seo_title = EXCLUDED.seo_title,
  seo_description = EXCLUDED.seo_description;

-- Business-card variants.
INSERT INTO public.product_variants (
  id, product_id, label, sku, size, material, price, sale_price,
  tier_pricing, is_default, is_active, display_order
)
VALUES
  (
    '11000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Standard 350gsm',
    'TEST-CARDS-350',
    '3.5x2 inches',
    '350gsm art card',
    90.00,
    82.00,
    '[{"min_qty":100,"unit_price":82},{"min_qty":500,"unit_price":55},{"min_qty":1000,"unit_price":42}]'::jsonb,
    true,
    true,
    1
  ),
  (
    '11000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'Premium 400gsm',
    'TEST-CARDS-400',
    '3.5x2 inches',
    '400gsm laminated card',
    120.00,
    105.00,
    '[{"min_qty":100,"unit_price":105},{"min_qty":500,"unit_price":75},{"min_qty":1000,"unit_price":58}]'::jsonb,
    false,
    true,
    2
  )
ON CONFLICT (id) DO UPDATE SET
  product_id = EXCLUDED.product_id,
  label = EXCLUDED.label,
  sku = EXCLUDED.sku,
  size = EXCLUDED.size,
  material = EXCLUDED.material,
  price = EXCLUDED.price,
  sale_price = EXCLUDED.sale_price,
  tier_pricing = EXCLUDED.tier_pricing,
  is_default = EXCLUDED.is_default,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

-- Required customization options for the test mug.
INSERT INTO public.product_customization_options (
  id, product_id, option_key, label, input_type, choices,
  is_required, applies_to, validation_rules, display_order
)
VALUES
  (
    '12000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    'mug_color',
    'Mug Color',
    'swatch',
    '[{"value":"white","label":"White","modifier_type":"flat","price_modifier":0},{"value":"black","label":"Black","modifier_type":"flat","price_modifier":100}]'::jsonb,
    true,
    'fixed',
    '{}'::jsonb,
    1
  ),
  (
    '12000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    'print_side',
    'Printing Side',
    'radio',
    '[{"value":"front","label":"Front","modifier_type":"flat","price_modifier":0},{"value":"wrap","label":"Full Wrap","modifier_type":"flat","price_modifier":250}]'::jsonb,
    true,
    'fixed',
    '{}'::jsonb,
    2
  )
ON CONFLICT (id) DO UPDATE SET
  product_id = EXCLUDED.product_id,
  option_key = EXCLUDED.option_key,
  label = EXCLUDED.label,
  input_type = EXCLUDED.input_type,
  choices = EXCLUDED.choices,
  is_required = EXCLUDED.is_required,
  applies_to = EXCLUDED.applies_to,
  validation_rules = EXCLUDED.validation_rules,
  display_order = EXCLUDED.display_order;

COMMIT;
