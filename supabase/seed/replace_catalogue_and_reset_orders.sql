-- =============================================================================
-- ColorMatic — Replace Test Catalogue with Production Shop Catalogue & Reset Orders
-- =============================================================================
-- IMPORTANT:
--   1. Deploy the latest frontend assets first so /images/cat-*.jpg are available.
--   2. Run this script ONCE in Supabase Dashboard -> SQL Editor (as postgres/admin).
--   3. This script deletes ALL existing orders, order items, order status history,
--      quotations, related admin/notification logs, test products, and test categories,
--      then inserts the 10 production categories and 71 products with:
--        - Default base_price = 1.00 (PKR)
--        - Meaningful customer-ready short descriptions, full descriptions, specs & SEO
--        - Cohesive studio product images (/images/cat-*.jpg)
--
-- Tip: To update prices later, edit products in Admin -> Products or run UPDATEs.

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Clear orders, quotations, and related admin/notification records
-- -----------------------------------------------------------------------------
DELETE FROM public.order_status_history;
DELETE FROM public.order_items;
DELETE FROM public.orders;

DO $$
BEGIN
  IF to_regclass('public.quotation_items') IS NOT NULL THEN
    DELETE FROM public.quotation_items;
  END IF;

  IF to_regclass('public.quotations') IS NOT NULL THEN
    DELETE FROM public.quotations;
  END IF;

  IF to_regclass('public.notification_logs') IS NOT NULL THEN
    DELETE FROM public.notification_logs
    WHERE entity_type IN ('order', 'quotation');
  END IF;

  IF to_regclass('public.admin_activity_logs') IS NOT NULL THEN
    DELETE FROM public.admin_activity_logs
    WHERE entity_type IN ('order', 'quotation', 'product', 'category');
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. Clear old test catalogue (cascades product_images, variants, options, costs)
-- -----------------------------------------------------------------------------
DELETE FROM public.products;
DELETE FROM public.categories;

-- -----------------------------------------------------------------------------
-- 3. Insert 10 Production Categories
-- -----------------------------------------------------------------------------
INSERT INTO public.categories (
  id, name, slug, description, image_path, display_order, is_active,
  seo_title, seo_description
)
VALUES
  (
    'a1000000-0000-4000-8000-000000000001',
    'Apparel & Fashion',
    'apparel-fashion',
    'Custom printed t-shirts, hoodies, polo shirts, caps, graduation wear, and garment branding labels finished for comfort and durability.',
    '/images/cat-apparel-hoodie.jpg',
    1,
    true,
    'Apparel & Fashion Printing | ColorMatic',
    'Order custom t-shirts, hoodies, polo shirts, caps, graduation sashes, garment tags, and woven labels printed with crisp quality across Pakistan.'
  ),
  (
    'a1000000-0000-4000-8000-000000000002',
    'Mugs & Drinkware',
    'mugs-drinkware',
    'Personalized ceramic mugs, heart-handle and couple sets, sublimation gift mugs, and custom printed drinking glasses for every occasion.',
    '/images/cat-mugs.jpg',
    2,
    true,
    'Mugs & Drinkware Printing | ColorMatic',
    'Design custom printed ceramic mugs, couple mugs, heart mugs, birthday gift mugs, and printed drinking glasses with vibrant long-lasting color.'
  ),
  (
    'a1000000-0000-4000-8000-000000000003',
    'Gifts & Accessories',
    'gifts-accessories',
    'Thoughtful keepsakes, engraved crystal and wooden award shields, custom name necklaces, keychains, and glowing LED word displays.',
    '/images/cat-awards.jpg',
    3,
    true,
    'Gifts & Accessories | ColorMatic',
    'Shop personalized keychains, custom name necklaces, crystal and wooden award shields, and illuminated LED light words crafted to order.'
  ),
  (
    'a1000000-0000-4000-8000-000000000004',
    'Wedding & Invitations',
    'wedding-invitations',
    'Refined wedding suites, event invitations, save-the-date cards, and custom greeting cards crafted on rich specialty stocks.',
    '/images/cat-wedding.jpg',
    4,
    true,
    'Wedding & Invitation Cards Printing | ColorMatic',
    'Custom wedding cards, invitation suites, save-the-date announcements, and greeting cards printed on premium paper stocks.'
  ),
  (
    'a1000000-0000-4000-8000-000000000005',
    'Business & Stationery',
    'business-stationery',
    'Essential corporate print collateral including business cards, bill books, letterheads, envelopes, brochures, certificates, books, and ID cards.',
    '/images/cat-stationery.jpg',
    5,
    true,
    'Business & Office Stationery Printing | ColorMatic',
    'Professional business cards, visiting cards, bill books, letterheads, brochures, booklets, certificates, PVC & RFID cards printed in Pakistan.'
  ),
  (
    'a1000000-0000-4000-8000-000000000006',
    'Packaging & Labels',
    'packaging-labels',
    'Retail-ready brand boxes, food and perfume packaging, die-cut stickers, seal labels, hang tags, price tags, and custom butter paper.',
    '/images/cat-packaging.jpg',
    6,
    true,
    'Custom Packaging & Labels Printing | ColorMatic',
    'Elevate your product presentation with custom brand boxes, perfume packaging, food boxes, stickers, seal labels, hang tags, and printed butter paper.'
  ),
  (
    'a1000000-0000-4000-8000-000000000007',
    'Signs & Displays',
    'signs-displays',
    'High-impact indoor and outdoor signage including acrylic signs, name plates, roll-up banners, X standees, panaflex, vinyl, and flags.',
    '/images/cat-signage.jpg',
    7,
    true,
    'Signs & Display Printing | ColorMatic',
    'Order acrylic signs, home and office name plates, roll-up banners, X standees, panaflex, vinyl graphics, flags, and table flags.'
  ),
  (
    'a1000000-0000-4000-8000-000000000008',
    'Photo & Personalized Printing',
    'photo-personalized',
    'Studio-sharp passport photos, archival glossy photo prints, and careful digital photo colorization for cherished memories.',
    '/images/cat-photo.jpg',
    8,
    true,
    'Photo & Personalized Printing | ColorMatic',
    'Get crisp passport size photos, vibrant photo prints, and professional photo colorization services delivered across Pakistan.'
  ),
  (
    'a1000000-0000-4000-8000-000000000009',
    'Stamps & Office Seals',
    'stamps-office-seals',
    'Precision-cut office stamps, signature stamps, pre-inked flash stamps, and laser-engraved rubber seals for everyday business workflows.',
    '/images/cat-stamps.jpg',
    9,
    true,
    'Stamps & Office Seals | ColorMatic',
    'Fast, crisp custom stamps, signature stamps, self-inking flash stamps, and laser-engraved rubber stamps for offices and institutions.'
  ),
  (
    'a1000000-0000-4000-8000-000000000010',
    'Branding & Design Services',
    'branding-design',
    'Tailored visual identity design for beauty salons and businesses, plus perforated one-vision glass graphics for modern storefronts.',
    '/images/cat-branding.jpg',
    10,
    true,
    'Branding & Design Services | ColorMatic',
    'Stand out with custom beauty parlor logo design and one-vision window printing services tailored to your brand identity.'
  );

-- -----------------------------------------------------------------------------
-- 4. Insert 71 Production Products (default base_price = 1.00)
--    Using a temporary staging record list to insert products + primary images
--    cleanly and consistently.
-- -----------------------------------------------------------------------------
WITH seed_products (
  category_slug, name, slug, sku, short_description, description,
  image_path, alt_text, is_featured, is_best_seller, is_new_arrival,
  requires_artwork, badges, specs
) AS (
  VALUES
    -- ==================== Apparel & Fashion (11) ====================
    (
      'apparel-fashion',
      'T-Shirt Printing',
      't-shirt-printing',
      'CM-APP-001',
      'Custom full-color printed cotton t-shirts for brands, teams, events, and personal style.',
      'Soft, breathable cotton t-shirts customized with your artwork, slogan, or brand logo using vibrant, wash-resistant printing techniques. Ideal for corporate uniforms, university societies, promotional campaigns, and everyday custom wear.',
      '/images/cat-apparel.jpg',
      'Folded custom cotton t-shirt with minimalist studio lighting',
      true, true, false, true, ARRAY['popular', 'custom'],
      '{"material":"100% Cotton / Cotton Blend","print_method":"DTF / Screen Print","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Black Shirt Printing',
      'black-shirt-printing',
      'CM-APP-002',
      'High-opacity custom printing on rich jet-black shirts with sharp contrast and soft hand feel.',
      'Engineered with crisp white underbase inks so vibrant graphics, metallic accents, and minimalist typography pop cleanly on deep black fabric. Great for streetwear drops, music events, café staff, and statement gifts.',
      '/images/cat-apparel-hoodie.jpg',
      'Folded jet-black shirt alongside custom apparel studio pieces',
      false, true, false, true, ARRAY['custom'],
      '{"color":"Jet Black","print_method":"High-Opacity DTF / Screen Print","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Cap Printing',
      'cap-printing',
      'CM-APP-003',
      'Structured cotton caps custom-branded with crisp front or side logo prints.',
      'Classic adjustable baseball and casual caps finished with clean, durable front printing for logos, monograms, or event crests. A versatile choice for brand giveaways, sports teams, hospitality crews, and streetwear collections.',
      '/images/cat-apparel-hoodie.jpg',
      'Structured blush cotton baseball cap in warm studio light',
      false, false, true, true, ARRAY['new', 'custom'],
      '{"material":"Brushed Cotton Twill","fit":"Adjustable Strap","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Shirt Printing',
      'shirt-printing',
      'CM-APP-004',
      'Precision logo and graphic printing on formal, casual, and team shirts.',
      'Reliable custom shirt printing suited to retail uniforms, event crews, and personalized gifts. Every piece is color-checked and cured for smooth edges and long-lasting wear across regular washes.',
      '/images/cat-apparel.jpg',
      'Minimalist custom printed shirt flat-lay on cream studio surface',
      false, false, false, true, ARRAY['custom'],
      '{"finish":"Smooth Matte Print","sizes":"XS to XXL","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Polo Shirt Printing',
      'polo-shirt-printing',
      'CM-APP-005',
      'Smart pique-knit polo shirts customized with left-chest, sleeve, or back branding.',
      'Polished collared polo shirts tailored for corporate teams, clinics, real estate offices, and school staff. Customize chest emblems, staff names, or back graphics for a cohesive, trustworthy brand appearance.',
      '/images/cat-apparel.jpg',
      'Neutral custom apparel studio presentation for polo shirt printing',
      false, true, false, true, ARRAY['corporate'],
      '{"fabric":"Breathable Pique Knit","placement":"Chest / Sleeve / Back","turnaround":"4-6 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'White Hoodie',
      'white-hoodie',
      'CM-APP-006',
      'Heavyweight crisp white fleece hoodie ready for custom artwork, photos, or clean branding.',
      'Cozy brushed-fleece white hoodie featuring a smooth print surface that renders pastel tones, vivid photographs, and fine line art accurately. Ideal for custom gifting, campus clubs, and boutique apparel lines.',
      '/images/cat-apparel-hoodie.jpg',
      'Heavyweight folded hoodie styled with minimalist studio apparel',
      false, false, true, true, ARRAY['new'],
      '{"fabric":"Heavyweight Brushed Fleece","color":"Crisp White","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Hoodies Printing',
      'hoodies-printing',
      'CM-APP-007',
      'Custom front, back, and sleeve printing on warm fleece hoodies for teams and brands.',
      'Make winter merch unforgettable with heavyweight hoodies printed with sharp, crack-resistant graphics. Supports oversized back prints, chest logos, custom names, and coordinated batch orders for societies and streetwear labels.',
      '/images/cat-apparel-hoodie.jpg',
      'Folded soft lavender heavyweight fleece hoodie in studio light',
      true, true, false, true, ARRAY['popular', 'custom'],
      '{"fabric":"320 GSM Fleece","print_area":"Front / Back / Sleeve","turnaround":"4-6 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Graduation Sash & Gown Printing',
      'graduation-sash-gown-printing',
      'CM-APP-008',
      'Personalized graduation sashes, stoles, and gowns customized with names, crests, and class year.',
      'Celebrate academic milestones with crisp custom lettering, university crests, and class-of dates printed cleanly on satin sashes and ceremony gowns. Available for individual graduates and full department cohorts.',
      '/images/cat-apparel.jpg',
      'Studio flat-lay representing custom graduation apparel printing',
      false, false, false, true, ARRAY['events'],
      '{"material":"Satin Sash / Ceremony Fabric","customization":"Name, Crest & Year","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Garments Tags Printing',
      'garments-tags-printing',
      'CM-APP-009',
      'Crisp custom hang tags printed on thick card stock with hole punching for apparel brands.',
      'Complete your retail presentation with branded garment tags displaying size grids, care instructions, barcodes, and logos. Choose clean matte card, textured stock, or rounded-corner cuts tailored to your fashion line.',
      '/images/cat-apparel-hoodie.jpg',
      'Crisp white garment hang tag with cotton cord beside folded apparel',
      false, false, false, true, ARRAY['branding'],
      '{"stock":"300-400 GSM Art Card","finish":"Matte / Die-Cut / Punched","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Clothing Labels Printing',
      'clothing-labels-printing',
      'CM-APP-010',
      'Custom neck, size, and wash-care labels printed for boutique clothing labels and tailors.',
      'Give every garment a polished boutique finish with soft, readable clothing labels featuring your logo, fabric composition, size, and care icons. Designed to remain sharp and comfortable against the skin.',
      '/images/cat-apparel-hoodie.jpg',
      'Minimalist apparel and garment tag branding studio setup',
      false, false, false, true, ARRAY['branding'],
      '{"material":"Satin / Cotton Ribbon","use":"Neck, Size & Care Labels","turnaround":"4-6 working days"}'::jsonb
    ),
    (
      'apparel-fashion',
      'Woven Labels Printing',
      'woven-labels-printing',
      'CM-APP-011',
      'High-density woven brand labels engineered for sharp logo legibility and lasting durability.',
      'Upgrade shirts, abayas, knitwear, and streetwear with finely woven logo labels that never fade or peel. Available in center-fold, end-fold, and flat-sew formats to suit any garment construction.',
      '/images/cat-apparel-hoodie.jpg',
      'Apparel branding label presentation in soft studio daylight',
      false, false, false, true, ARRAY['premium'],
      '{"finish":"High-Density Damask Weave","fold":"Center / End / Flat","turnaround":"5-8 working days"}'::jsonb
    ),

    -- ==================== Mugs & Drinkware (7) ====================
    (
      'mugs-drinkware',
      'Mug Printing',
      'mug-printing',
      'CM-MUG-001',
      'Vibrant custom-printed ceramic mugs for daily sips, brand merch, and personalized gifts.',
      'Glossy 11 oz ceramic mugs printed with full-color logos, quotes, illustrations, or photographs using edge-to-edge sublimation. Scratch-resistant, fade-proof, and boxed neatly for safe gifting or office distribution.',
      '/images/cat-mugs.jpg',
      'Matte white ceramic sublimation mugs in warm sunlit studio',
      true, true, false, true, ARRAY['popular', 'gift'],
      '{"capacity":"11 oz Ceramic","print_method":"Full-Color Sublimation","turnaround":"1-3 working days"}'::jsonb
    ),
    (
      'mugs-drinkware',
      'Custom Sublimation Gift Mugs',
      'custom-sublimation-gift-mugs',
      'CM-MUG-002',
      'High-definition sublimation gift mugs with wrap-around artwork and smooth glossy finish.',
      'Turn meaningful photos, custom illustrations, or event branding into keepsake drinkware with rich sublimation ink that fuses directly into the ceramic glaze. Ideal for corporate gifting, weddings, and milestone surprises.',
      '/images/cat-mugs.jpg',
      'Custom ceramic sublimation gift mugs on warm ivory surface',
      false, true, false, true, ARRAY['gift'],
      '{"capacity":"11 oz","coverage":"Front or Full Wrap","turnaround":"2-3 working days"}'::jsonb
    ),
    (
      'mugs-drinkware',
      'Couple Mugs Printing',
      'couple-mugs-printing',
      'CM-MUG-003',
      'Matching personalized mug sets designed for anniversaries, weddings, and engagements.',
      'Create a coordinated pair with names, dates, paired quotes, or split artwork printed cleanly across two matching ceramic mugs. Thoughtfully finished for bridal showers, anniversaries, and romantic gifting.',
      '/images/cat-mugs.jpg',
      'Pair of matching minimalist ceramic mugs styled for couple gifting',
      false, false, true, true, ARRAY['gift', 'new'],
      '{"set":"Pair of 2 Mugs","finish":"Glossy Ceramic","turnaround":"2-3 working days"}'::jsonb
    ),
    (
      'mugs-drinkware',
      'Heart Mug Printing',
      'heart-mug-printing',
      'CM-MUG-004',
      'Charming heart-handle ceramic mug personalized with photos, initials, or sweet messages.',
      'Stand out from ordinary drinkware with a sculpted heart-shaped handle mug printed seamlessly with your chosen portrait, pastel illustration, or dedication text. A favorite keepsake for birthdays and celebrations.',
      '/images/cat-mugs.jpg',
      'Blush pink ceramic mug with sculpted heart-shaped handle',
      true, false, true, true, ARRAY['gift', 'new'],
      '{"handle":"Sculpted Heart Handle","capacity":"11 oz Ceramic","turnaround":"2-3 working days"}'::jsonb
    ),
    (
      'mugs-drinkware',
      'Birthday Mug Printing',
      'birthday-mug-printing',
      'CM-MUG-005',
      'Cheerful custom birthday mugs featuring photo collages, names, ages, and personal wishes.',
      'Celebrate friends, family, or colleagues with bright, personalized birthday mugs customized to their favorite colors, memories, and inside jokes. Ready to delight from the very first morning coffee.',
      '/images/cat-mugs.jpg',
      'Custom printed ceramic birthday mugs in soft natural window light',
      false, false, false, true, ARRAY['gift'],
      '{"capacity":"11 oz Ceramic","customization":"Photo, Name & Age","turnaround":"1-3 working days"}'::jsonb
    ),
    (
      'mugs-drinkware',
      'Gift Mug Printing',
      'gift-mug-printing',
      'CM-MUG-006',
      'Ready-to-gift custom printed mugs ideal for thank-you presents, holidays, and events.',
      'Pair refined typography, botanical artwork, or personal portraits with sturdy ceramic drinkware for thoughtful gifting that gets used every day. Available for single keepsakes or coordinated event sets.',
      '/images/cat-mugs.jpg',
      'Assorted minimalist ceramic gift mugs on ivory tabletop',
      false, false, false, true, ARRAY['gift'],
      '{"material":"Grade-A Ceramic","care":"Fade-Resistant Print","turnaround":"2-3 working days"}'::jsonb
    ),
    (
      'mugs-drinkware',
      'Custom Drink Glass Printing',
      'custom-drink-glass-printing',
      'CM-MUG-007',
      'Crystal-clear drinking glasses personalized with delicate botanical prints, monograms, or logos.',
      'Elevate home bars, cafés, and event tables with custom printed glassware featuring crisp monograms, florals, or brand marks. Sleek, modern, and made to impress guests and gift recipients alike.',
      '/images/cat-mugs.jpg',
      'Sleek clear drinking glass with subtle botanical print beside mugs',
      false, false, true, true, ARRAY['new', 'premium'],
      '{"material":"Clear Glass","finish":"UV / Etched-Look Print","turnaround":"3-5 working days"}'::jsonb
    ),

    -- ==================== Gifts & Accessories (6) ====================
    (
      'gifts-accessories',
      'Keychain Makers',
      'keychain-makers',
      'CM-GFT-001',
      'Custom acrylic, metal, and wooden keychains shaped with names, photos, or brand logos.',
      'Lightweight, durable custom keychains ideal for personal gifts, corporate giveaways, hotel tags, and promotional campaigns. Cut cleanly with sharp edge finishing and reliable metal split rings.',
      '/images/cat-awards.jpg',
      'Minimalist studio showcase representing custom gifts and accessories',
      false, true, false, true, ARRAY['popular', 'gift'],
      '{"material":"Acrylic / Metal / Wood","shape":"Custom Cut or Standard","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'gifts-accessories',
      'Name Necklace Gift',
      'name-necklace-gift',
      'CM-GFT-002',
      'Personalized custom-cut name necklaces crafted as meaningful keepsakes for loved ones.',
      'Celebrate individuality with delicate script or modern block-letter name necklaces customized to order. Thoughtfully packaged for birthdays, Eid, anniversaries, and graduation gifting.',
      '/images/cat-awards.jpg',
      'Studio product showcase representing personalized gift accessories',
      false, false, true, true, ARRAY['gift', 'new'],
      '{"customization":"Any Name or Initial","packaging":"Gift-Ready Box","turnaround":"4-6 working days"}'::jsonb
    ),
    (
      'gifts-accessories',
      'Shield Makers',
      'shield-makers',
      'CM-GFT-003',
      'Custom engraved award shields for corporate recognition, sports tournaments, and schools.',
      'Commemorate excellence with cleanly crafted shields tailored with event titles, recipient names, logos, and presentation dates. Built for sturdy display in boardrooms, trophies cases, and ceremony stages.',
      '/images/cat-awards.jpg',
      'Sculpted crystal and walnut award shield on studio plinth',
      true, true, false, true, ARRAY['popular', 'awards'],
      '{"use":"Corporate, Academic & Sports","finish":"Engraved / UV Printed","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'gifts-accessories',
      'Crystal Shield Makers',
      'crystal-shield-makers',
      'CM-GFT-004',
      'Optical-grade sculpted crystal shields with crisp engraving and weighted wood or crystal bases.',
      'Command attention at award ceremonies with luminous crystal shields that catch light cleanly across every bevel. Personalized with laser engraving or full-color accents for executive honors and milestone awards.',
      '/images/cat-awards.jpg',
      'Beveled optical crystal award shield resting on walnut wood base',
      true, false, false, true, ARRAY['premium', 'awards'],
      '{"material":"Optical Crystal & Walnut","engraving":"Precision Laser / Color","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'gifts-accessories',
      'Wooden Shield Makers',
      'wooden-shield-makers',
      'CM-GFT-005',
      'Classic polished wooden plaques and shields featuring metallic plates and laser engraving.',
      'Timeless walnut-finish wooden shields paired with custom engraved lettering or metallic crest plates. An enduring recognition piece for universities, armed forces events, and distinguished service honors.',
      '/images/cat-awards.jpg',
      'Sculpted wooden base award shield photographed in soft studio light',
      false, false, false, true, ARRAY['awards'],
      '{"material":"Polished Hardwood","plate":"Metal / Acrylic Crest","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'gifts-accessories',
      'LED Light Words',
      'led-light-words',
      'CM-GFT-006',
      'Illuminated custom acrylic LED word signs and names for bedrooms, studios, and events.',
      'Add a warm modern glow to desks, bridal backdrops, cafés, or gift setups with custom-cut LED light words and phrases. Energy-efficient, crisp acrylic construction built to become an instant focal point.',
      '/images/cat-awards.jpg',
      'Sculpted illuminated display gift aesthetic in minimalist studio',
      false, false, true, true, ARRAY['new', 'decor'],
      '{"material":"Clear Acrylic & LED","power":"Low-Voltage Adapter / USB","turnaround":"4-6 working days"}'::jsonb
    ),

    -- ==================== Wedding & Invitations (4) ====================
    (
      'wedding-invitations',
      'Wedding Cards Printing',
      'wedding-cards-printing',
      'CM-WED-001',
      'Bespoke luxury wedding invitation suites printed on textured cotton and specialty card stocks.',
      'Set the tone for your celebration with artfully printed wedding cards featuring delicate embossing, soft pastel envelopes, ribbon accents, and crisp typography. Tailored for nikah, mehndi, barat, and walima suites.',
      '/images/cat-wedding.jpg',
      'Luxury deckle-edge wedding invitation suite with blush and lavender envelopes',
      true, true, false, true, ARRAY['popular', 'wedding'],
      '{"stock":"Textured Cotton / Art Card","extras":"Envelopes, Ribbons & Seals","turnaround":"5-8 working days"}'::jsonb
    ),
    (
      'wedding-invitations',
      'Invitation Cards Printing',
      'invitation-cards-printing',
      'CM-WED-002',
      'Custom event invitations for engagements, birthdays, bridal showers, and corporate launches.',
      'Announce every gathering in style with vibrant, crisp invitation cards matched to your event palette and paper preference. Available in flat, folded, and pocket-sleeve formats with matching envelopes.',
      '/images/cat-wedding.jpg',
      'Refined cotton invitation card paired with pastel envelopes',
      false, true, false, true, ARRAY['events'],
      '{"stock":"300-400 GSM Specialty Card","formats":"Flat / Folded / Suite","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'wedding-invitations',
      'Save The Date Cards Printing',
      'save-the-date-cards-printing',
      'CM-WED-003',
      'Elegant save-the-date announcements designed to match your wedding suite seamlessly.',
      'Give guests early notice with tactile save-the-date cards featuring minimalist typography, floral motifs, or engagement photography printed cleanly on matte and textured cotton papers.',
      '/images/cat-wedding.jpg',
      'Embossed save-the-date card with satin ribbon and pearl wax seal',
      false, false, true, true, ARRAY['new', 'wedding'],
      '{"stock":"Cotton / Matte Art Card","matching":"Optional Pastel Envelopes","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'wedding-invitations',
      'Greeting Cards Printing',
      'greeting-cards-printing',
      'CM-WED-004',
      'Folded and flat greeting cards crafted for thank-you notes, Eid wishes, and seasonal gifting.',
      'Share heartfelt messages on thick, smooth-writing card stock printed with crisp color and refined edges. Ideal for boutique brands, floral studios, holiday mailers, and personal correspondence.',
      '/images/cat-wedding.jpg',
      'Minimalist greeting card stationery flat-lay in warm studio lighting',
      false, false, false, true, ARRAY['gift'],
      '{"finish":"Matte / Textured / Uncoated","fold":"Single or Bi-Fold","turnaround":"2-4 working days"}'::jsonb
    ),

    -- ==================== Business & Stationery (16) ====================
    (
      'business-stationery',
      'Business Cards Printing',
      'business-cards-printing',
      'CM-BUS-001',
      'Thick, sharp-edged business cards with matte, soft-touch, or textured luxury finishes.',
      'Leave a lasting first impression with heavyweight business cards printed with crisp typography and accurate brand colors. Choose single- or double-sided layouts, matte lamination, rounded corners, or edge accents.',
      '/images/cat-stationery.jpg',
      'Thick matte business cards stacked beside matching envelopes and letterheads',
      true, true, false, true, ARRAY['popular', 'corporate'],
      '{"stock":"350-400 GSM Art Card","size":"3.5 x 2 in","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Visiting Cards Printing',
      'visiting-cards-printing',
      'CM-BUS-002',
      'Everyday professional visiting cards printed sharply for teams, doctors, and shop owners.',
      'Cost-effective, crisp visiting cards tailored for quick reordering across staff departments and branches. Available in matte, gloss, and laminated stocks with vivid full-color printing.',
      '/images/cat-stationery.jpg',
      'Crisp stack of printed visiting cards on warm studio surface',
      false, true, false, true, ARRAY['corporate'],
      '{"stock":"300-350 GSM Card","sides":"Single or Double Sided","turnaround":"2-3 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Bill Book Printing',
      'bill-book-printing',
      'CM-BUS-003',
      'Numbered carbonless invoice, cash memo, and receipt books customized with your business header.',
      'Streamline billing with crisp duplicate or triplicate NCR bill books featuring sequential numbering, clean perforation, and custom company details. Ideal for retail shops, clinics, contractors, and warehouses.',
      '/images/cat-stationery.jpg',
      'Clean paper stationery stack representing custom printed bill books',
      false, false, false, true, ARRAY['corporate'],
      '{"copies":"Duplicate / Triplicate NCR","binding":"Numbered & Perforated","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Letter Head Printing',
      'letter-head-printing',
      'CM-BUS-004',
      'Crisp A4 corporate letterheads printed on smooth bright-white bond paper for daily correspondence.',
      'Keep official quotations, contracts, and proposals cohesive with sharply printed letterheads suitable for both laser and inkjet office printers. Clean color calibration ensures your logo looks razor-sharp.',
      '/images/cat-stationery.jpg',
      'Stacked crisp ivory corporate letterheads in minimalist daylight',
      false, false, false, true, ARRAY['corporate'],
      '{"size":"A4 (210 x 297 mm)","stock":"100-120 GSM Offset Bond","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Envelop Printing',
      'envelop-printing',
      'CM-BUS-005',
      'Custom printed corporate and DL/A4 envelopes matching your brand letterhead suite.',
      'Reinforce brand professionalism on every mailed invoice, invitation, and contract with cleanly printed envelopes in standard DL, C5, and A4 document sizes.',
      '/images/cat-stationery.jpg',
      'Minimalist pointed-flap envelopes arranged neatly in studio light',
      false, false, false, true, ARRAY['corporate'],
      '{"sizes":"DL / C5 / A4","stock":"100-120 GSM Bond","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Notepad Printing',
      'notepad-printing',
      'CM-BUS-006',
      'Branded desk notepads and prescription pads glued cleanly on sturdy backing boards.',
      'Keep your name at every desk and conference table with custom-printed notepads for offices, clinics, hotels, and corporate workshops. Available in A4, A5, and pocket sizes.',
      '/images/cat-stationery.jpg',
      'Clean stacked office stationery representing branded desk notepads',
      false, false, false, true, ARRAY['corporate'],
      '{"size":"A5 / A4 / Custom","pages":"50 or 100 Sheets per Pad","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Booklet Printing',
      'booklet-printing',
      'CM-BUS-007',
      'Crisp saddle-stitched and perfect-bound booklets for catalogs, manuals, and event programs.',
      'Present detailed product lines, training guides, and annual reports in cleanly bound booklets with rich cover finishes and sharp inner-page readability.',
      '/images/cat-stationery.jpg',
      'Editorial stationery print stack representing custom booklets',
      false, false, false, true, ARRAY['print'],
      '{"binding":"Saddle-Stitch / Perfect Bound","stock":"Art Paper & Matte Cover","turnaround":"4-6 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Brochure Printing',
      'brochure-printing',
      'CM-BUS-008',
      'Crisp bi-fold and tri-fold marketing brochures printed with vibrant imagery and clean creases.',
      'Communicate services, menus, and product highlights effortlessly with precision-scored brochures on smooth matte or glossy art paper. Ready for trade shows, clinic desks, and sales kits.',
      '/images/cat-stationery.jpg',
      'Clean white paper brochure suite on warm neutral studio backdrop',
      false, true, false, true, ARRAY['marketing'],
      '{"fold":"Bi-Fold / Tri-Fold / Z-Fold","stock":"150-200 GSM Art Paper","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Certificate Printing Services',
      'certificate-printing-services',
      'CM-BUS-009',
      'Refined achievement, training, and appreciation certificates printed on heavy matte card.',
      'Honor graduates, employees, and workshop participants with dignified certificates printed on crisp thick stock with accurate crest colors and optional variable-name batch printing.',
      '/images/cat-stationery.jpg',
      'Heavy matte stationery sheets styled for certificate printing',
      false, false, false, true, ARRAY['events'],
      '{"size":"A4 Landscape or Portrait","stock":"250-300 GSM Matte / Textured","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Tickets Printing',
      'tickets-printing',
      'CM-BUS-010',
      'Perforated event, concert, raffle, and entry tickets with optional serial numbering.',
      'Manage guest entry smoothly with sturdy, easy-tear perforated tickets printed with event branding, seat details, QR codes, or sequential numbers for fast verification.',
      '/images/cat-stationery.jpg',
      'Minimalist printed cards representing custom event and raffle tickets',
      false, false, false, true, ARRAY['events'],
      '{"options":"Perforation, Numbering & QR","stock":"170-250 GSM Art Card","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Custom School & Office Stationery',
      'custom-school-office-stationery',
      'CM-BUS-011',
      'Coordinated branded stationery kits for schools, academies, and growing offices.',
      'Simplify bulk institutional printing with matched sets covering letterheads, folders, notebooks, registers, ID lanyards, and envelopes designed around one unified visual identity.',
      '/images/cat-stationery.jpg',
      'Coordinated stationery print suite on cream studio tabletop',
      false, false, false, true, ARRAY['bulk'],
      '{"scope":"Schools, Academies & Offices","pricing":"Custom Volume Options","turnaround":"5-7 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Paper Printing Services',
      'paper-printing-services',
      'CM-BUS-012',
      'Fast, accurate color and black-and-white document printing on standard and heavy paper stocks.',
      'Clean laser and offset paper printing for reports, presentations, flyers, menus, and institutional handouts with dependable color consistency and sharp text clarity.',
      '/images/cat-stationery.jpg',
      'Crisp stack of freshly printed matte paper sheets',
      false, false, false, true, ARRAY['print'],
      '{"sizes":"A4 / A3 / Legal / Custom","color":"Full Color or B&W","turnaround":"1-2 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Poetry Book Printing',
      'poetry-book-printing',
      'CM-BUS-013',
      'Short-run and bulk poetry book printing with refined typography, cream paper, and soft/hard covers.',
      'Bring Urdu or English poetry collections to life with carefully typeset pages, tactile matte-laminated covers, and durable binding tailored for independent authors and literary launches.',
      '/images/cat-stationery.jpg',
      'Fine printed book stationery flat-lay in natural studio light',
      false, false, true, true, ARRAY['new', 'books'],
      '{"binding":"Paperback / Hardcover","paper":"Cream Offset / Bright White","turnaround":"5-10 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'Bid Box Printing',
      'bid-box-printing',
      'CM-BUS-014',
      'Branded tender, suggestion, and ballot bid boxes printed cleanly for offices and events.',
      'Sturdy custom-printed submission boxes designed with clean slots, secure folding panels, and clear corporate or institutional branding for tenders, feedback drives, and exhibitions.',
      '/images/cat-stationery.jpg',
      'Clean print collateral aesthetic representing branded bid boxes',
      false, false, false, true, ARRAY['corporate'],
      '{"material":"Corrugated / Rigid Board","finish":"Printed Slot Box","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'RFID Cards Printing',
      'rfid-cards-printing',
      'CM-BUS-015',
      'Custom-printed smart RFID access, attendance, and membership cards for offices and campuses.',
      'Combine seamless tap-to-access convenience with crisp edge-to-edge full-color artwork, staff portraits, and institutional branding on durable contactless smart cards.',
      '/images/cat-stationery.jpg',
      'Crisp stack of precision-trimmed corporate cards in studio light',
      false, false, false, true, ARRAY['tech', 'corporate'],
      '{"material":"Durable PVC Smart Card","use":"Access, Attendance & Loyalty","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'business-stationery',
      'PVC Cards Printing',
      'pvc-cards-printing',
      'CM-BUS-016',
      'Waterproof full-color PVC ID cards, student cards, and membership passes with sharp printing.',
      'Rigid, scratch-resistant CR80 plastic cards printed cleanly with photos, barcodes, QR codes, and variable names for companies, schools, gyms, and clubs.',
      '/images/cat-stationery.jpg',
      'Sharp-edged stacked cards symbolizing waterproof PVC ID printing',
      false, false, false, true, ARRAY['corporate'],
      '{"size":"CR80 Standard (85.6 x 54 mm)","finish":"Gloss / Matte Waterproof PVC","turnaround":"2-4 working days"}'::jsonb
    ),

    -- ==================== Packaging & Labels (9) ====================
    (
      'packaging-labels',
      'Brand Box',
      'brand-box',
      'CM-PKG-001',
      'Custom structural rigid and folding brand boxes designed to turn unboxing into an experience.',
      'Tailored product boxes built to exact dimensions with crisp exterior branding, clean folds, and protective matte or soft-touch lamination. Perfect for e-commerce mailers, apparel, cosmetics, and gift sets.',
      '/images/cat-packaging.jpg',
      'Minimalist rigid white and kraft brand boxes with blush ribbon',
      true, true, false, true, ARRAY['popular', 'branding'],
      '{"style":"Rigid / Tuck-End / Mailer","finish":"Matte / Soft-Touch","turnaround":"5-8 working days"}'::jsonb
    ),
    (
      'packaging-labels',
      'Food Product Packaging',
      'food-product-packaging',
      'CM-PKG-002',
      'Clean, appetizing custom boxes, sleeves, and cartons designed for bakeries and food brands.',
      'Showcase snacks, desserts, spices, and café takeaways with sturdy food-appropriate packaging featuring vibrant brand colors, ingredient panels, and crisp die-cut windows where needed.',
      '/images/cat-packaging.jpg',
      'Kraft gift box lined with blush tissue paper on neutral backdrop',
      false, true, false, true, ARRAY['packaging'],
      '{"use":"Bakery, Cafe & Dry Foods","finish":"Clean Matte / Food-Safe Stock","turnaround":"5-7 working days"}'::jsonb
    ),
    (
      'packaging-labels',
      'Premium Perfume Packaging',
      'premium-perfume-packaging',
      'CM-PKG-003',
      'Luxury fragrance cartons crafted with tight-fit inserts and refined boutique finishes.',
      'Give attar and perfume bottles an unmistakable shelf presence with heavyweight precision-cut cartons engineered to cradle delicate glass bottles cleanly and convey signature luxury.',
      '/images/cat-packaging.jpg',
      'Minimalist luxury white rigid perfume packaging boxes in daylight',
      true, false, true, true, ARRAY['premium', 'new'],
      '{"stock":"Heavyweight Rigid / Art Card","insert":"Custom Bottle Cradle","turnaround":"6-9 working days"}'::jsonb
    ),
    (
      'packaging-labels',
      'Product Labeling & Printing Services',
      'product-labeling-printing-services',
      'CM-PKG-004',
      'Precision roll and sheet product labels printed for jars, bottles, pouches, and boxes.',
      'End-to-end label printing engineered for sharp ingredient text, crisp logos, and dependable adhesion on glass, plastic, metal, and paperboard packaging.',
      '/images/cat-packaging.jpg',
      'Studio packaging arrangement representing custom product labels',
      false, false, false, true, ARRAY['packaging'],
      '{"material":"Matte / Gloss / Waterproof Vinyl","format":"Sheets or Custom Die-Cut","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'packaging-labels',
      'Stickers Printing',
      'stickers-printing',
      'CM-PKG-005',
      'Custom die-cut, kiss-cut, round, and square stickers with vibrant color and clean peel backs.',
      'Elevate shipping parcels, coffee cups, laptops, and retail jars with sharp full-color stickers cut precisely to your logo or artwork shape. Available in paper and durable waterproof vinyl finishes.',
      '/images/cat-packaging.jpg',
      'Custom packaging boxes paired with minimalist studio presentation',
      false, true, false, true, ARRAY['popular', 'custom'],
      '{"finish":"Matte / Gloss / Clear Vinyl","cut":"Round, Square or Die-Cut","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'packaging-labels',
      'Seal Sticker & Label',
      'seal-sticker-label',
      'CM-PKG-006',
      'Refined brand seal stickers crafted for closing tissue wraps, envelopes, boxes, and jars.',
      'Add a thoughtful finishing touch to parcels, invitation envelopes, and takeaway bags with custom round or oval seal stickers that reinforce brand quality on every unseal.',
      '/images/cat-packaging.jpg',
      'Kraft box with tissue and ribbon illustrating custom seal labels',
      false, false, false, true, ARRAY['branding'],
      '{"shape":"Round / Oval / Custom Tab","use":"Envelopes, Tissue & Boxes","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'packaging-labels',
      'Hanging Tags Printing',
      'hanging-tags-printing',
      'CM-PKG-007',
      'Sturdy custom hang tags with crisp double-sided printing and clean punched eyelets.',
      'Attach polished brand storytelling, care notes, and pricing cleanly to gifts, boutique apparel, candles, and handmade goods using thick die-cut hanging tags.',
      '/images/cat-packaging.jpg',
      'Boutique packaging studio setup for custom hanging tags',
      false, false, false, true, ARRAY['branding'],
      '{"stock":"350-400 GSM Art Card","hole":"Clean Punched Eyelet","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'packaging-labels',
      'Price Tags Printing',
      'price-tags-printing',
      'CM-PKG-008',
      'Readable, smudge-free custom price tags sized neatly for boutiques, jewelers, and retail racks.',
      'Keep retail displays tidy and on-brand with sharp custom price tags printed with logos, SKU fields, barcodes, and price lines ready for fast in-store tagging.',
      '/images/cat-packaging.jpg',
      'Minimalist white retail boxes matching custom price tag aesthetics',
      false, false, false, true, ARRAY['retail'],
      '{"stock":"300 GSM Writable Matte Card","use":"Boutique & Retail Display","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'packaging-labels',
      'Butter Paper Printing',
      'butter-paper-printing',
      'CM-PKG-009',
      'Custom-logo greaseproof butter paper sheets for bakeries, burgers, gifts, and luxury wraps.',
      'Wrap food trays, bakery boxes, clothing parcels, and perfume orders in crisp patterned butter paper printed cleanly with your repeating logo or monogram.',
      '/images/cat-packaging.jpg',
      'Open kraft box revealing delicate tinted tissue and butter paper wrap',
      false, false, true, true, ARRAY['new', 'packaging'],
      '{"material":"Food-Safe / Packaging Butter Paper","print":"1-2 Color Repeat Pattern","turnaround":"4-6 working days"}'::jsonb
    ),

    -- ==================== Signs & Displays (9) ====================
    (
      'signs-displays',
      'Acrylic Sign',
      'acrylic-sign',
      'CM-SGN-001',
      'Architectural clear and frosted acrylic wall signs mounted with sleek metallic standoffs.',
      'Give reception lobbies, clinics, salons, and studios a refined modern presence with precision-cut acrylic signage printed with crisp reverse graphics and paired with brushed stainless standoff hardware.',
      '/images/cat-signage.jpg',
      'Frameless clear acrylic wall sign mounted with brushed metal standoffs',
      true, true, false, true, ARRAY['popular', 'signage'],
      '{"material":"5-8 mm Cast Acrylic","mounting":"Stainless Steel Standoffs","turnaround":"3-6 working days"}'::jsonb
    ),
    (
      'signs-displays',
      'Name Plate Makers',
      'name-plate-makers',
      'CM-SGN-002',
      'Custom engraved and UV-printed name plates for doors, desks, cabins, and residences.',
      'Crisp, durable name plates produced in acrylic, metal, and wood finishes to identify executives, doctors, rooms, and homes with understated clarity.',
      '/images/cat-signage.jpg',
      'Minimalist interior signage showcasing custom name plate craft',
      false, true, false, true, ARRAY['signage'],
      '{"material":"Acrylic / Brass-Look / Wood","placement":"Desk or Wall Mount","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'signs-displays',
      'Home & Office Name Plate',
      'home-office-name-plate',
      'CM-SGN-003',
      'Weather-ready custom house and office entrance name plates crafted for clean curb appeal.',
      'Welcome visitors with a refined entrance plate displaying house numbers, family names, or company titles in high-contrast typography engineered for indoor and outdoor durability.',
      '/images/cat-signage.jpg',
      'Wall-mounted clear architectural sign for home and office entrances',
      false, false, false, true, ARRAY['decor', 'signage'],
      '{"weatherproof":"Indoor & Outdoor Rated","hardware":"Hidden or Standoff Mount","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'signs-displays',
      'Roll-Up Banner Printing',
      'roll-up-banner-printing',
      'CM-SGN-004',
      'Portable retractable aluminum roll-up standees printed with sharp high-resolution graphics.',
      'Set up trade shows, conferences, clinics, and retail promos in seconds with sturdy roll-up banner stands fitted with smooth curl-resistant printed media and a padded carry bag.',
      '/images/cat-signage.jpg',
      'Sleek retractable aluminum roll-up banner standee beside sunlit wall',
      true, true, false, true, ARRAY['popular', 'events'],
      '{"size":"Standard 2.5 x 6 ft / 3 x 6 ft","frame":"Aluminum Base + Carry Bag","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'signs-displays',
      'X Standee',
      'x-standee',
      'CM-SGN-005',
      'Lightweight collapsible X-frame banner standees with crisp corner-grommet media.',
      'Budget-friendly, easy-swap display stands ideal for storefronts, educational fairs, clinics, and pop-up campaigns where quick graphic updates matter.',
      '/images/cat-signage.jpg',
      'Clean standing banner display in sunlit architectural interior',
      false, false, false, true, ARRAY['events'],
      '{"frame":"Lightweight Collapsible X-Stand","media":"Matte Starflex / Vinyl","turnaround":"2-3 working days"}'::jsonb
    ),
    (
      'signs-displays',
      'Panaflex Printing',
      'panaflex-printing',
      'CM-SGN-006',
      'High-resolution outdoor and backlit panaflex banners built for storefronts and events.',
      'Rich, UV-resistant large-format panaflex prints finished cleanly with hems, eyelets, or frame-ready margins for signboards, weddings, exhibitions, and street promotions.',
      '/images/cat-signage.jpg',
      'Clean large-format display studio scene representing panaflex prints',
      false, false, false, true, ARRAY['outdoor'],
      '{"use":"Outdoor Signboards & Backlit","finish":"Eyelets / Hem / Frame-Ready","turnaround":"1-3 working days"}'::jsonb
    ),
    (
      'signs-displays',
      'Vinyl Printing',
      'vinyl-printing',
      'CM-SGN-007',
      'Crisp self-adhesive vinyl graphics for glass storefronts, walls, counters, and vehicles.',
      'Smooth matte or glossy printed vinyl sheets engineered for vivid color reproduction, clean edge trimming, and reliable adhesion across interior and exterior surfaces.',
      '/images/cat-signage.jpg',
      'Architectural wall and glass sign surface showcasing vinyl printing',
      false, false, false, true, ARRAY['signage'],
      '{"finish":"Matte / Gloss Self-Adhesive","use":"Walls, Glass & Branding","turnaround":"2-4 working days"}'::jsonb
    ),
    (
      'signs-displays',
      'Flag Printing',
      'flag-printing',
      'CM-SGN-008',
      'Vibrant custom fabric flags printed for events, institutions, rallies, and outdoor displays.',
      'Crisp dye-sublimated fabric flags sewn cleanly with reinforced sleeves and bright fade-resistant inks that move gracefully in indoor halls or outdoor breezes.',
      '/images/cat-signage.jpg',
      'Minimalist display showcase representing custom printed flags',
      false, false, false, true, ARRAY['events'],
      '{"material":"Polyester Flag Fabric","finish":"Sewn Edges & Pole Sleeve","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'signs-displays',
      'Table Flags Printing Islamabad',
      'table-flags-printing-islamabad',
      'CM-SGN-009',
      'Executive desk and conference table flags crafted with sharp prints for Islamabad offices.',
      'Polish boardrooms, diplomatic desks, seminars, and reception counters with neat double-sided miniature table flags tailored for corporate and national display across Islamabad and Pakistan.',
      '/images/cat-signage.jpg',
      'Refined interior display scene representing executive table flags',
      false, false, true, true, ARRAY['corporate', 'new'],
      '{"location":"Islamabad & Nationwide","placement":"Desk / Conference Base","turnaround":"2-4 working days"}'::jsonb
    ),

    -- ==================== Photo & Personalized Printing (3) ====================
    (
      'photo-personalized',
      'Passport Size Photo Printing',
      'passport-size-photo-printing',
      'CM-PHT-001',
      'Compliant, sharp passport and visa size photo prints cut neatly on glossy studio paper.',
      'Get properly cropped, evenly lit passport and ID photos ready for visas, CNIC records, school forms, and job applications with accurate skin tones and crisp photographic paper finish.',
      '/images/cat-photo.jpg',
      'Clean portrait-format studio photo prints on warm ivory surface',
      false, true, false, true, ARRAY['fast', 'popular'],
      '{"finish":"Glossy Photo Paper","specs":"Standard Passport / Visa Sizes","turnaround":"Same day - 2 days"}'::jsonb
    ),
    (
      'photo-personalized',
      'Photos Printing',
      'photos-printing',
      'CM-PHT-002',
      'Lab-quality glossy and matte photo prints preserving rich color depth and fine detail.',
      'Bring phone snapshots and studio portraits off the screen onto archival photographic paper in classic album sizes, Polaroid-style strips, or frame-ready enlargements.',
      '/images/cat-photo.jpg',
      'Fanned stack of glossy borderless photo prints beside oak frame',
      true, false, true, true, ARRAY['new', 'gift'],
      '{"finish":"Glossy / Luster / Matte","sizes":"4x6, 5x7, 8x12 & Custom","turnaround":"1-3 working days"}'::jsonb
    ),
    (
      'photo-personalized',
      'Photo Colorization',
      'photo-colorization',
      'CM-PHT-003',
      'Careful restoration and natural colorization for treasured black-and-white family photos.',
      'Breathe lifelike warmth back into vintage portraits by gently repairing minor dust or creases and applying balanced, natural colorization before preparing print-ready high-resolution output.',
      '/images/cat-photo.jpg',
      'Framed pastel landscape and restored portrait photo prints',
      false, false, false, true, ARRAY['restoration'],
      '{"delivery":"Digital File & Optional Print","service":"Tone Balancing & Restoration","turnaround":"2-4 working days"}'::jsonb
    ),

    -- ==================== Stamps & Office Seals (4) ====================
    (
      'stamps-office-seals',
      'Stamp Makers',
      'stamp-makers',
      'CM-STM-001',
      'Custom office, business, received, and address stamps built for crisp daily impressions.',
      'Durable custom rubber and self-inking stamps engraved cleanly for sharp, smudge-free impressions on invoices, contracts, and shipping parcels. Ready in compact desk and pocket housings.',
      '/images/cat-stamps.jpg',
      'Minimalist collection of walnut wood and matte black office stamps',
      true, true, false, true, ARRAY['popular', 'corporate'],
      '{"ink_colors":"Blue / Black / Red / Violet","housing":"Self-Inking / Wood Handle","turnaround":"1-2 working days"}'::jsonb
    ),
    (
      'stamps-office-seals',
      'Signature Stamp',
      'signature-stamp',
      'CM-STM-002',
      'Exact-match custom signature stamps that capture fine pen strokes for quick document signing.',
      'Save time across repetitive approvals, certificates, and forms with a precision-replicated signature stamp inked cleanly for smooth, consistent line weights every time.',
      '/images/cat-stamps.jpg',
      'Compact matte black rectangular signature stamp beside ink pad',
      false, true, false, true, ARRAY['corporate'],
      '{"input":"Clear Photo/Scan of Signature","finish":"High-Precision Pre-Inked","turnaround":"1-2 working days"}'::jsonb
    ),
    (
      'stamps-office-seals',
      'Flash Stamp',
      'flash-stamp',
      'CM-STM-003',
      'Clean, refillable pre-inked flash stamps delivering thousands of razor-sharp impressions.',
      'Sleek self-contained flash stamps require no separate ink pad and produce crisp micro-text, round company seals, and fine logos effortlessly at busy office counters.',
      '/images/cat-stamps.jpg',
      'Sleek matte black self-inking flash stamp in soft daylight',
      false, false, true, true, ARRAY['new', 'corporate'],
      '{"type":"Refillable Pre-Inked Flash","impressions":"Up to Thousands per Refill","turnaround":"1-2 working days"}'::jsonb
    ),
    (
      'stamps-office-seals',
      'Laser Stamp Makers',
      'laser-stamp-makers',
      'CM-STM-004',
      'Laser-engraved deep-relief stamps built for intricate logos, borders, and crisp official seals.',
      'Computer-guided laser engraving reproduces ultra-fine typography, emblems, and circular seals with extraordinary edge clarity and lasting rubber resilience.',
      '/images/cat-stamps.jpg',
      'Sculpted walnut and brass laser-engraved stamp handle on cream paper',
      false, false, false, true, ARRAY['precision'],
      '{"engraving":"High-Resolution Laser Cut","mount":"Walnut / Self-Inking Case","turnaround":"1-3 working days"}'::jsonb
    ),

    -- ==================== Branding & Design Services (2) ====================
    (
      'branding-design',
      'Beauty Parlor Logo',
      'beauty-parlor-logo',
      'CM-BRD-001',
      'Refined custom logo and brand identity design tailored for salons, spas, and makeup studios.',
      'Stand out online and on your salon signboard with an elegant, versatile logo crafted around your aesthetic—complete with high-resolution files suited for Instagram, packaging, glass signage, and print stationery.',
      '/images/cat-branding.jpg',
      'Pastel lavender, blush, and plum swatch cards with embossed design samples',
      true, false, true, false, ARRAY['new', 'branding'],
      '{"deliverables":"Vector Logo & Print-Ready Files","style":"Modern, Feminine or Minimal","turnaround":"3-5 working days"}'::jsonb
    ),
    (
      'branding-design',
      'One Vision Printing',
      'one-vision-printing',
      'CM-BRD-002',
      'Perforated one-way vision window prints turning shopfront glass into bold brand displays.',
      'Maximize storefront visibility without blocking natural light inside. Printed sharply on perforated micro-hole vinyl so passersby see vibrant branding outside while interior staff maintain a clear outward view.',
      '/images/cat-branding.jpg',
      'Minimalist branding studio layout representing storefront visual design',
      false, false, false, true, ARRAY['signage', 'branding'],
      '{"material":"Perforated One-Way Vision Vinyl","use":"Glass Doors, Salons & Offices","turnaround":"2-4 working days"}'::jsonb
    )
),
inserted_products AS (
  INSERT INTO public.products (
    category_id, name, slug, sku, short_description, description,
    pricing_mode, base_price, sale_price, min_order_quantity, quantity_step,
    availability_status, requires_artwork, is_featured, is_best_seller,
    is_new_arrival, is_active, badges, specs, seo_title, seo_description
  )
  SELECT
    c.id,
    sp.name,
    sp.slug,
    sp.sku,
    sp.short_description,
    sp.description,
    'fixed'::public.pricing_mode,
    1.00,
    NULL,
    1,
    1,
    'made_to_order'::public.availability_status,
    sp.requires_artwork,
    sp.is_featured,
    sp.is_best_seller,
    sp.is_new_arrival,
    true,
    sp.badges,
    sp.specs,
    sp.name || ' | ColorMatic',
    sp.short_description
  FROM seed_products sp
  JOIN public.categories c ON c.slug = sp.category_slug
  RETURNING id, slug
)
INSERT INTO public.product_images (
  product_id, storage_path, alt_text, display_order, is_primary
)
SELECT
  ip.id,
  sp.image_path,
  sp.alt_text,
  0,
  true
FROM inserted_products ip
JOIN seed_products sp ON sp.slug = ip.slug;

-- -----------------------------------------------------------------------------
-- 5. Initialize admin-only product_costs rows to 0.00 if table exists
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.product_costs') IS NOT NULL THEN
    INSERT INTO public.product_costs (product_id, cost_price)
    SELECT p.id, 0.00
    FROM public.products p
    ON CONFLICT (product_id) DO NOTHING;
  END IF;
END $$;

COMMIT;
