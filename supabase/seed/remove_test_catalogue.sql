BEGIN;

-- Removes only test catalogue rows.
-- Product deletion cascades variants, customization options and product images.

DELETE FROM public.products p
WHERE p.sku LIKE 'TEST-%'
   OR p.category_id IN (
     SELECT c.id
     FROM public.categories c
     WHERE c.slug IN ('test-printing', 'test-promotional-items')
   );

DELETE FROM public.categories c
WHERE c.slug IN ('test-printing', 'test-promotional-items');

COMMIT;
