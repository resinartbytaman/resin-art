-- =============================================================================
-- Resin Art By TAMAN — Seed Data (Categories, Products, Coupons, Sample Reviews)
-- =============================================================================

insert into public.store_settings (
  id, brand_name, tagline, cod_enabled, shipping_charge_inr, free_shipping_threshold_inr,
  whatsapp_number, support_email, instagram_url, studio_address, upi_payee_name, upi_qr_url
)
values (
  1,
  'Resin Art By TAMAN',
  'Every Creation Holds a Memory.',
  false,
  99,
  1499,
  '+91-8926160600',
  'resinartbytaman@gmail.com',
  'https://instagram.com/resinartbytaman',
  'Near GYM, B-Block Tilkanagar, Bondamunda, Rourkela 770032, Odisha',
  'SHILA DEVI',
  '/images/phonepe-qr.png'
)
on conflict (id) do nothing;

-- Categories (8 requested categories)
insert into public.categories (name, slug, description, image_url, display_order) values
  ('Personalised Keychains', 'personalised-keychains', 'Initial letters & botanical keepsakes dipped in 24k gold flakes.', '/images/cat-keychains.jpg', 1),
  ('Resin Bookmarks', 'resin-bookmarks', 'Translucent pressed-flower bookmarks with silk champagne tassels.', '/images/cat-bookmarks.jpg', 2),
  ('Resin Coasters', 'resin-coasters', 'Ocean-wave & geode-edged luxury table art in sets of four.', '/images/cat-coasters.jpg', 3),
  ('Photo Frames', 'photo-frames', 'Deep-cast wedding varmala & floral memory preservation blocks.', '/images/cat-frames.jpg', 4),
  ('Resin Trays', 'resin-trays', 'Statement serving & vanity trays with hand-gilded brass handles.', '/images/cat-trays.jpg', 5),
  ('Resin Wall Clocks', 'resin-wall-clocks', 'Silent-sweep marble & floral resin timepieces for serene interiors.', '/images/cat-clocks.jpg', 6),
  ('Resin Jewellery', 'resin-jewellery', 'Heirloom pendants and earrings preserving delicate wildflowers.', '/images/cat-jewellery.jpg', 7),
  ('Customised Gifts', 'customised-gifts', 'Curated gift hampers, nameplates & milestone keepsakes.', '/images/cat-gifts.jpg', 8)
on conflict (slug) do nothing;

-- Sample Products
with cat as (
  select id, slug from public.categories
)
insert into public.products (
  category_id, name, slug, short_description, description,
  price_inr, original_price_inr, sku, stock_quantity,
  is_bestseller, is_featured, is_new_arrival, is_customizable, allow_reference_upload,
  available_colors, available_sizes, delivery_days_min, delivery_days_max, specifications
) values
(
  (select id from cat where slug = 'personalised-keychains'),
  'Personalised Floral Keychain',
  'personalised-floral-keychain',
  'Real pressed rose petals & champagne gold foil sealed inside your chosen initial.',
  'Hand-poured in small batches using crystal-clear UV-resistant epoxy resin, this keepsake keychain preserves real dried rose petals, baby''s breath, and 24k imitation gold foil inside your custom initial. Finished with a tarnish-resistant brushed gold keyring and optional miniature charm.',
  199, 299, 'TAM-KC-001', 45,
  true, true, false, true, false,
  array['Blush Rose & Gold', 'Ivory Pearl', 'Ocean Mist', 'Emerald Botanical'],
  array['Standard Letter (4.5 cm)', 'With Mini Name Tag'],
  4, 6,
  '{"Dimensions": "4.5 x 4.5 x 0.8 cm", "Hardware": "Brushed Champagne Gold Alloy", "Finish": "High-gloss mirror polish", "Weight": "28g"}'::jsonb
),
(
  (select id from cat where slug = 'resin-bookmarks'),
  'Pressed Flower Bookmark',
  'pressed-flower-bookmark',
  'Delicate botanicals and gold leaf suspended in featherlight crystal resin.',
  'Crafted for quiet mornings and cherished books, our Pressed Flower Bookmark captures hand-dried lavender, miniature daisies, and fern leaves in ultra-clear resin with a silky champagne tassel. Personalise with a name or short quote in fine metallic calligraphy.',
  249, 349, 'TAM-BM-002', 36,
  true, true, true, true, false,
  array['Pressed Lavender & Gold', 'Warm Ivory Botanical', 'Blush Daisy'],
  array['Classic (14 x 2.6 cm)', 'Wide Editorial (15 x 3.2 cm)'],
  4, 6,
  '{"Dimensions": "14 x 2.6 x 0.3 cm", "Tassel": "Hand-tied rayon silk", "Personalisation": "Optional gold vinyl name", "Weight": "22g"}'::jsonb
),
(
  (select id from cat where slug = 'resin-coasters'),
  'Ocean Wave Coaster Set',
  'ocean-wave-coaster-set',
  'Set of 4 hand-layered seafoam resin coasters with gilded champagne edges.',
  'Inspired by serene coastlines, each coaster is poured across three distinct curing layers to build depth, translucent turquoise tides, and crisp white seafoam lacing over warm sand pigments. Finished with hand-painted metallic gold edges and heat-resistant cork backing.',
  799, 999, 'TAM-CS-003', 18,
  true, true, false, true, false,
  array['Coastal Turquoise & Sand', 'Champagne Ivory Geode', 'Deep Espresso & Gold'],
  array['Set of 4 (4 inch)', 'Set of 6 (4 inch)', 'Set of 4 + Holder'],
  5, 8,
  '{"Diameter": "10 cm each", "Thickness": "0.7 cm", "Heat Resistance": "Up to 80°C (warm mugs)", "Set Contents": "4 Geode Coasters"}'::jsonb
),
(
  (select id from cat where slug = 'photo-frames'),
  'Custom Resin Photo Frame',
  'custom-resin-photo-frame',
  'Deep-cast heirloom frame preserving wedding florals, photos, and milestones.',
  'Turn your wedding varmala, anniversary bouquet, or treasured photograph into a luminous museum-grade keepsake. Poured layer by layer over 7 days to eliminate bubbles and preserve natural petal tones, framed with delicate gold leaf and custom calligraphy.',
  899, 1199, 'TAM-PF-004', 14,
  true, true, true, true, true,
  array['Crystal Clear & Gold Leaf', 'Warm Ivory Mist', 'Muted Blush Floral'],
  array['6 x 8 inches', '8 x 10 inches', '10 x 12 inches'],
  7, 12,
  '{"Casting Depth": "1.8 cm deep-pour", "Display": "Tabletop Easel & Wall Hook", "Preservation": "Anti-yellowing UV formula", "Turnaround": "7-12 working days"}'::jsonb
),
(
  (select id from cat where slug = 'resin-trays'),
  'Ocean Art Serving Tray',
  'ocean-art-serving-tray',
  'Handcrafted statement serving & coffee-table tray with brushed brass handles.',
  'A functional centerpiece sculpted with layered ocean waves, shimmering pearl mica, and rich golden sand textures. Fitted with ergonomic champagne-brass handles and velvet protective feet underneath, ideal for entertaining or luxury vanity styling.',
  1299, 1699, 'TAM-TR-005', 12,
  true, true, false, true, false,
  array['Azure Ocean & Sand', 'Pearl Ivory & Gold', 'Sage & Champagne'],
  array['12 inch Round', '14 inch Round', '15 x 10 inch Rectangle'],
  6, 9,
  '{"Base": "Seasoned Pinewood & Epoxy", "Handles": "Brushed Brass Metal", "Finish": "Food-safe cured topcoat", "Weight": "950g"}'::jsonb
),
(
  (select id from cat where slug = 'customised-gifts'),
  'Personalised Resin Name Plate',
  'personalised-resin-name-plate',
  'Bespoke marble-ivory resin nameplate with raised 3D champagne gold lettering.',
  'Welcome guests with timeless artisanal elegance. Poured on an heirloom hardwood base in creamy ivory and soft champagne marble swirls, adorned with preserved botanical accents and raised laser-cut gold mirror lettering tailored to your family name.',
  999, 1349, 'TAM-NP-006', 15,
  true, true, true, true, true,
  array['Ivory Pearl & Gold', 'Deep Chocolate & Brass', 'Sage Marble & Gold'],
  array['12 x 6 inch Oval', '16 x 8 inch Oval', '18 x 10 inch Arch'],
  7, 11,
  '{"Weather Resistance": "Covered porch & indoor safe", "Mounting": "Concealed brass hooks included", "Lettering": "3D acrylic gold mirror", "Thickness": "1.4 cm"}'::jsonb
),
(
  (select id from cat where slug = 'resin-wall-clocks'),
  'Ivory Geode Resin Wall Clock',
  'ivory-geode-resin-wall-clock',
  'Silent-sweep 14-inch marble & crushed crystal wall clock with brass hands.',
  'Designed as serene functional wall art, this silent-sweep timepiece features layered warm ivory, muted blush, and champagne gold resin rings accented with genuine quartz crystals along the inner rim. Powered by a whisper-quiet quartz movement.',
  1899, 2499, 'TAM-CL-007', 9,
  false, true, true, true, false,
  array['Ivory & Blush Geode', 'Espresso & Gold Marble', 'Ocean Lagoon'],
  array['12 inch Diameter', '14 inch Diameter', '18 inch Statement'],
  7, 10,
  '{"Mechanism": "Silent Sweep Quartz (1 AA)", "Numbers": "Gold Roman / Minimalist Bars", "Base": "12mm Marine MDF", "Weight": "1.4 kg"}'::jsonb
),
(
  (select id from cat where slug = 'resin-jewellery'),
  'Wildflower Botanical Pendant Set',
  'wildflower-botanical-pendant-set',
  'Gold-bezel resin pendant & teardrop earrings cradling miniature pressed blooms.',
  'Wearable poetry handcrafted with real baby''s breath and forget-me-not petals suspended in diamond-clear resin inside anti-tarnish 18k gold-plated bezels. Includes a matching pair of lightweight teardrop earrings in a velvet gift box.',
  649, 849, 'TAM-JW-008', 24,
  false, true, true, true, false,
  array['Warm Meadow Gold', 'Blush Petal', 'Ivory & Pearl Dust'],
  array['16 inch Chain', '18 inch Chain'],
  4, 6,
  '{"Chain": "18k Gold-Plated Stainless Steel", "Hypoallergenic": "Nickel & lead free", "Packaging": "Signature velvet keepsake box"}'::jsonb
)
on conflict (slug) do nothing;

-- Attach primary images to seeded products
insert into public.product_images (product_id, image_url, alt_text, display_order, is_primary)
select p.id,
  case p.slug
    when 'personalised-floral-keychain' then '/images/cat-keychains.jpg'
    when 'pressed-flower-bookmark' then '/images/cat-bookmarks.jpg'
    when 'ocean-wave-coaster-set' then '/images/cat-coasters.jpg'
    when 'custom-resin-photo-frame' then '/images/cat-frames.jpg'
    when 'ocean-art-serving-tray' then '/images/cat-trays.jpg'
    when 'personalised-resin-name-plate' then '/images/prod-nameplate.jpg'
    when 'ivory-geode-resin-wall-clock' then '/images/cat-clocks.jpg'
    when 'wildflower-botanical-pendant-set' then '/images/cat-jewellery.jpg'
    else '/images/cat-gifts.jpg'
  end,
  p.name,
  0,
  true
from public.products p
where not exists (
  select 1 from public.product_images pi where pi.product_id = p.id
);
