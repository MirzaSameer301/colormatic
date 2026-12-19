-- PrintShop demo analytics seed
-- Intended for local/staging database resets only.
-- All records are explicitly marked DEMO and do not represent real customers or sales.
-- Run with: supabase db reset

DO $$
DECLARE
  category_print uuid := '10000000-0000-4000-8000-000000000001';
  category_apparel uuid := '10000000-0000-4000-8000-000000000002';
  category_signage uuid := '10000000-0000-4000-8000-000000000003';
  product_card uuid := '20000000-0000-4000-8000-000000000001';
  product_mug uuid := '20000000-0000-4000-8000-000000000002';
  product_shirt uuid := '20000000-0000-4000-8000-000000000003';
  product_banner uuid := '20000000-0000-4000-8000-000000000004';
  i integer;
  demo_order_id uuid;
  demo_order_number text;
  demo_order_status public.order_status;
  demo_payment_status public.payment_status;
  chosen_product uuid;
  chosen_name text;
  chosen_sku text;
  quantity integer;
  unit_price numeric(12,2);
  subtotal numeric(12,2);
  delivery_charge numeric(12,2);
  month_number integer;
  day_number integer;
  created timestamp with time zone;
BEGIN
  INSERT INTO public.categories (id, name, slug, description, display_order, is_active)
  VALUES
    (category_print, 'DEMO Print Stationery', 'demo-print-stationery', 'Demonstration category for analytics preview.', 1, true),
    (category_apparel, 'DEMO Apparel', 'demo-apparel', 'Demonstration category for analytics preview.', 2, true),
    (category_signage, 'DEMO Signage', 'demo-signage', 'Demonstration category for analytics preview.', 3, true)
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    description = EXCLUDED.description,
    display_order = EXCLUDED.display_order,
    is_active = EXCLUDED.is_active;

  INSERT INTO public.products (
    id, category_id, name, slug, sku, short_description, pricing_mode,
    base_price, sale_price, min_order_quantity, quantity_step, availability_status,
    is_featured, is_best_seller, is_new_arrival, is_active
  ) VALUES
    (product_card, category_print, 'DEMO Business Cards', 'demo-business-cards', 'DEMO-CARD-001', 'Demo product used for dashboard testing.', 'fixed', 2500, 2200, 100, 100, 'made_to_order', true, true, false, true),
    (product_mug, category_print, 'DEMO Custom Mug', 'demo-custom-mug', 'DEMO-MUG-001', 'Demo product used for dashboard testing.', 'fixed', 900, 850, 10, 10, 'in_stock', false, true, false, true),
    (product_shirt, category_apparel, 'DEMO Printed T-Shirt', 'demo-printed-tshirt', 'DEMO-SHIRT-001', 'Demo product used for dashboard testing.', 'fixed', 1800, 1650, 5, 5, 'made_to_order', true, false, true, true),
    (product_banner, category_signage, 'DEMO Vinyl Banner', 'demo-vinyl-banner', 'DEMO-BANNER-001', 'Demo product used for dashboard testing.', 'fixed', 3200, 3000, 1, 1, 'made_to_order', true, false, true, true)
  ON CONFLICT (id) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    sku = EXCLUDED.sku,
    short_description = EXCLUDED.short_description,
    pricing_mode = EXCLUDED.pricing_mode,
    base_price = EXCLUDED.base_price,
    sale_price = EXCLUDED.sale_price,
    min_order_quantity = EXCLUDED.min_order_quantity,
    quantity_step = EXCLUDED.quantity_step,
    availability_status = EXCLUDED.availability_status,
    is_featured = EXCLUDED.is_featured,
    is_best_seller = EXCLUDED.is_best_seller,
    is_new_arrival = EXCLUDED.is_new_arrival,
    is_active = EXCLUDED.is_active;

  FOR i IN 1..36 LOOP
    month_number := 1 + ((i - 1) % 12);
    day_number := 1 + ((i * 7) % 27);
    created := make_timestamptz(2026, month_number, day_number, 10 + (i % 8), 30, 0, 'Asia/Karachi');
    demo_order_number := 'DEMO-' || lpad(i::text, 4, '0');
    demo_order_id := md5('printshop-demo-order-' || i)::uuid;

    CASE (i % 9)
      WHEN 0 THEN demo_order_status := 'cancelled'; demo_payment_status := 'pending';
      WHEN 1 THEN demo_order_status := 'delivered'; demo_payment_status := 'confirmed';
      WHEN 2 THEN demo_order_status := 'printing_in_progress'; demo_payment_status := 'awaiting_verification';
      WHEN 3 THEN demo_order_status := 'dispatched'; demo_payment_status := 'confirmed';
      WHEN 4 THEN demo_order_status := 'quality_check'; demo_payment_status := 'confirmed';
      WHEN 5 THEN demo_order_status := 'payment_confirmed'; demo_payment_status := 'confirmed';
      WHEN 6 THEN demo_order_status := 'design_approval'; demo_payment_status := 'pending';
      WHEN 7 THEN demo_order_status := 'design_preparation'; demo_payment_status := 'awaiting_verification';
      ELSE demo_order_status := 'order_placed'; demo_payment_status := 'pending';
    END CASE;

    CASE (i % 4)
      WHEN 0 THEN chosen_product := product_card; chosen_name := 'DEMO Business Cards'; chosen_sku := 'DEMO-CARD-001'; quantity := 1 + (i % 5); unit_price := 2200;
      WHEN 1 THEN chosen_product := product_mug; chosen_name := 'DEMO Custom Mug'; chosen_sku := 'DEMO-MUG-001'; quantity := 10 + ((i % 6) * 10); unit_price := 850;
      WHEN 2 THEN chosen_product := product_shirt; chosen_name := 'DEMO Printed T-Shirt'; chosen_sku := 'DEMO-SHIRT-001'; quantity := 5 + ((i % 7) * 5); unit_price := 1650;
      ELSE chosen_product := product_banner; chosen_name := 'DEMO Vinyl Banner'; chosen_sku := 'DEMO-BANNER-001'; quantity := 1 + (i % 4); unit_price := 3000;
    END CASE;

    subtotal := round(unit_price * quantity, 2);

    IF (i % 5) = 0 THEN
      delivery_charge := 0;
    ELSE
      delivery_charge := 350;
    END IF;

    INSERT INTO public.orders (
      id, order_number, customer_name, phone, whatsapp, email, city,
      delivery_address, order_notes, payment_method, payment_status,
      order_status, subtotal, delivery_charge, discount_amount, total_amount,
      terms_accepted_at, payment_reference, artwork_paths, created_at, updated_at
    ) VALUES (
      demo_order_id, demo_order_number, 'DEMO Customer ' || i,
      '0300' || lpad(i::text, 7, '0'), '92300' || lpad(i::text, 7, '0'),
      'demo' || i || '@example.invalid', 'DEMO Karachi',
      'DEMO address ' || i || ', demonstration data only',
      'This is synthetic analytics seed data.',
      CASE WHEN i % 2 = 0 THEN 'cod'::public.payment_method ELSE 'bank_transfer'::public.payment_method END,
      demo_payment_status, demo_order_status, subtotal, delivery_charge, 0,
      subtotal + delivery_charge, created, 'DEMO seed; not a real order',
      '[]'::jsonb, created, created
    )
    ON CONFLICT (order_number) DO UPDATE SET
      customer_name = EXCLUDED.customer_name,
      phone = EXCLUDED.phone,
      whatsapp = EXCLUDED.whatsapp,
      email = EXCLUDED.email,
      city = EXCLUDED.city,
      delivery_address = EXCLUDED.delivery_address,
      order_notes = EXCLUDED.order_notes,
      payment_method = EXCLUDED.payment_method,
      payment_status = EXCLUDED.payment_status,
      order_status = EXCLUDED.order_status,
      subtotal = EXCLUDED.subtotal,
      delivery_charge = EXCLUDED.delivery_charge,
      discount_amount = EXCLUDED.discount_amount,
      total_amount = EXCLUDED.total_amount,
      payment_reference = EXCLUDED.payment_reference,
      artwork_paths = EXCLUDED.artwork_paths,
      created_at = EXCLUDED.created_at,
      updated_at = EXCLUDED.updated_at;

    DELETE FROM public.order_items oi WHERE oi.order_id = demo_order_id;

    INSERT INTO public.order_items (
      order_id, product_id, product_name_snapshot, sku_snapshot,
      variant_label_snapshot, customization_snapshot, quantity,
      unit_price, line_total, created_at, updated_at
    ) VALUES (
      demo_order_id, chosen_product, chosen_name, chosen_sku,
      'DEMO Standard', '{"finish":{"label":"Demo finish","value":"Standard"}}'::jsonb,
      quantity, unit_price, round(unit_price * quantity, 2), created, created
    );
  END LOOP;
END $$;
