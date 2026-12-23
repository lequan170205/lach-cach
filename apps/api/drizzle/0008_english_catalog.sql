-- The shop now speaks English. The sample products get new names, addresses and
-- SKUs, and keep their prices, stock, status and past orders. Finds nothing to
-- do in a new database: the products are added after the migrations.
CREATE FUNCTION pg_temp.seed_id(slug text) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$
  -- The same as `stableId` in src/database/seed/seed.ts.
  SELECT (substr(hex, 1, 8) || '-' || substr(hex, 9, 4) || '-8' || substr(hex, 14, 3)
    || '-8' || substr(hex, 18, 3) || '-' || substr(hex, 21, 12))::uuid
  FROM (SELECT encode(sha256(convert_to(slug, 'UTF8')), 'hex') AS hex) AS hashed
$$;--> statement-breakpoint
CREATE TEMPORARY TABLE "renamed_products" (
  "old_slug" text, "slug" text, "name" text, "brand" text, "description" text
) ON COMMIT DROP;--> statement-breakpoint
INSERT INTO "renamed_products" VALUES
  ('doc-moc-60', 'canoe-60', 'Canoe 60', 'Cloudworks',
    'The most compact 60% kit from Cloudworks: no function row, no arrow keys. The light ABS case is easy to carry around and makes a good first build.'),
  ('nhip-do', 'steady-red', 'Steady Red', 'Tempo',
    'A linear switch with a 45 g spring that goes straight down without a bump. The safe choice if you do not know yet what you like.'),
  ('nhip-xanh', 'snappy-blue', 'Snappy Blue', 'Tempo',
    'A clicky switch with a crisp click on every press. Great fun when you are alone, worth a second thought in a shared office.'),
  ('giay-trang', 'white-paper', 'White Paper', 'Kiln',
    'PBT keycaps in Cherry profile, in two tones of grey and white. The slightly rough surface does not turn shiny after years of typing.'),
  ('suong-65', 'mist-65', 'Mist 65', 'Cloudworks',
    'A 65% kit that keeps the arrow keys. The CNC-milled aluminium case holds the plate in gaskets for a soft feel and a deep sound. Connects over USB-C, Bluetooth and 2.4 GHz.'),
  ('moc-nau', 'timber-brown', 'Timber Brown', 'Tempo',
    'A tactile switch with a round bump right at the top and no click. A balance between feedback for your fingers and quiet for everyone else.'),
  ('hai-dang', 'lighthouse', 'Lighthouse', 'Kiln',
    'PBT keycaps in Cherry profile, in navy and white with an Enter key as red as a signal lamp. Has every key for every layout in the shop.'),
  ('troi-75', 'sky-75', 'Sky 75', 'Cloudworks',
    'A 75% kit with a function row and a knob for the volume. Aluminium case, gasket mount, and Bluetooth for three devices.'),
  ('da-cuoi', 'pebble', 'Pebble', 'Kiln',
    'PBT keycaps in XDA profile: every row has the same height and every key a wide, flat top. Easy to rearrange if you use a layout of your own.'),
  ('suoi-trong', 'clear-brook', 'Clear Brook', 'Tempo',
    'A linear switch with a clear housing and a 50 g spring, lubed at the factory. Sounds tidy and keeps the ringing down in aluminium cases.'),
  ('ga-xep-tkl', 'whistle-stop-tkl', 'Whistle Stop TKL', 'Keysmith',
    'A TKL kit with the full navigation cluster and no number pad. The plate is screwed to the top of a polycarbonate case, and it is wired only to keep the delay as low as possible.'),
  ('ve-chai', 'flea-market', 'Flea Market', 'Keysmith',
    'Double-shot ABS keycaps in the tall, curved SA profile, coloured like the computers of the eighties. They sound deep and full.'),
  ('im-lang', 'hush', 'Hush', 'Keysmith',
    'A linear switch with silicone pads at both ends of its travel, which take away most of the noise. Made for offices and late nights.'),
  ('may-65-lite', 'cloud-65-lite', 'Cloud 65 Lite', 'Cloudworks',
    'The light version of a 65% board: an ABS case, still with a gasket mount and Bluetooth. The easiest way to try a 65% layout.'),
  ('buu-dien', 'post-office', 'Post Office', 'Kiln',
    'PBT keycaps in OEM profile with the colours of a letter box: yellow, red and ivory. The slope between the rows feels familiar if you come from an office keyboard.'),
  ('hat-de', 'chestnut', 'Chestnut', 'Keysmith',
    'A tactile switch with a big bump and a 63 g spring. Every press has a clear point where it gives way, good for long texts and heavy hands.'),
  ('dem-tkl', 'night-tkl', 'Night TKL', 'Keysmith',
    'The top TKL kit from Keysmith: solid aluminium case, gasket mount, wireless. At almost two kilos it stays exactly where you put it.'),
  ('cho-noi', 'floating-market', 'Floating Market', 'Kiln',
    'PBT keycaps in Cherry profile, in mango, banana leaf and ripe plum. The most colourful set from Kiln, best on a neutral case.');--> statement-breakpoint
CREATE TEMPORARY TABLE "renamed_variants" (
  "old_sku" text, "sku" text, "name" text, "slug" text
) ON COMMIT DROP;--> statement-breakpoint
INSERT INTO "renamed_variants" VALUES
  ('DOCMOC60-WHITE', 'CANOE60-WHITE', 'Porcelain white', 'canoe-60'),
  ('DOCMOC60-BLACK', 'CANOE60-BLACK', 'Charcoal black', 'canoe-60'),
  ('NHIPDO-35', 'STEADYRED-35', 'Box of 35', 'steady-red'),
  ('NHIPXANH-35', 'SNAPPYBLUE-35', 'Box of 35', 'snappy-blue'),
  ('GIAYTRANG-CHERRY', 'WHITEPAPER-CHERRY', 'Full set', 'white-paper'),
  ('SUONG65-NAVY', 'MIST65-NAVY', 'Night blue', 'mist-65'),
  ('SUONG65-SILVER', 'MIST65-SILVER', 'Silver', 'mist-65'),
  ('SUONG65-CORAL', 'MIST65-CORAL', 'Coral', 'mist-65'),
  ('MOCNAU-35', 'TIMBERBROWN-35', 'Box of 35', 'timber-brown'),
  ('MOCNAU-70', 'TIMBERBROWN-70', 'Box of 70', 'timber-brown'),
  ('HAIDANG-CHERRY', 'LIGHTHOUSE-CHERRY', 'Full set', 'lighthouse'),
  ('TROI75-SKY', 'SKY75-SKY', 'Sky blue', 'sky-75'),
  ('TROI75-GRAPHITE', 'SKY75-GRAPHITE', 'Graphite', 'sky-75'),
  ('DACUOI-SAGE', 'PEBBLE-SAGE', 'Moss', 'pebble'),
  ('DACUOI-LILAC', 'PEBBLE-LILAC', 'Taro purple', 'pebble'),
  ('SUOITRONG-35', 'CLEARBROOK-35', 'Box of 35', 'clear-brook'),
  ('SUOITRONG-70', 'CLEARBROOK-70', 'Box of 70', 'clear-brook'),
  ('GAXEP-FROST', 'WHISTLESTOP-FROST', 'Frosted', 'whistle-stop-tkl'),
  ('GAXEP-AMBER', 'WHISTLESTOP-AMBER', 'Amber', 'whistle-stop-tkl'),
  ('VECHAI-SA', 'FLEAMARKET-SA', 'Full set', 'flea-market'),
  ('IMLANG-35', 'HUSH-35', 'Box of 35', 'hush'),
  ('MAY65L-MINT', 'CLOUD65L-MINT', 'Mint', 'cloud-65-lite'),
  ('MAY65L-ROSE', 'CLOUD65L-ROSE', 'Blush pink', 'cloud-65-lite'),
  ('MAY65L-INK', 'CLOUD65L-INK', 'Ink', 'cloud-65-lite'),
  ('BUUDIEN-OEM', 'POSTOFFICE-OEM', 'Full set', 'post-office'),
  ('HATDE-35', 'CHESTNUT-35', 'Box of 35', 'chestnut'),
  ('DEMTKL-MIDNIGHT', 'NIGHTTKL-MIDNIGHT', 'Midnight', 'night-tkl'),
  ('DEMTKL-PEARL', 'NIGHTTKL-PEARL', 'Pearl', 'night-tkl'),
  ('CHONOI-CHERRY', 'FLOATINGMARKET-CHERRY', 'Full set', 'floating-market');--> statement-breakpoint
INSERT INTO "products"
  ("id", "slug", "name", "brand", "description", "kind", "specs", "status", "version", "created_at")
SELECT pg_temp.seed_id(renamed."slug"), renamed."slug", renamed."name", renamed."brand",
  renamed."description", "kind", "specs", "status", "version" + 1, "created_at"
FROM "products"
JOIN "renamed_products" AS renamed ON "products"."id" = pg_temp.seed_id(renamed."old_slug");--> statement-breakpoint
UPDATE "product_variants" SET "product_id" = pg_temp.seed_id(renamed."slug")
FROM "renamed_products" AS renamed
WHERE "product_id" = pg_temp.seed_id(renamed."old_slug");--> statement-breakpoint
DELETE FROM "products" USING "renamed_products" AS renamed
WHERE "products"."id" = pg_temp.seed_id(renamed."old_slug");--> statement-breakpoint
UPDATE "product_variants" SET "sku" = renamed."sku", "name" = renamed."name"
FROM "renamed_variants" AS renamed WHERE "product_variants"."sku" = renamed."old_sku";--> statement-breakpoint
UPDATE "stock_items" SET "sku" = renamed."sku"
FROM "renamed_variants" AS renamed WHERE "stock_items"."sku" = renamed."old_sku";--> statement-breakpoint
-- Cancelling an order puts its items back by SKU, so orders have to follow.
UPDATE "order_lines"
SET "sku" = renamed."sku", "variant_name" = renamed."name", "product_name" = product."name"
FROM "renamed_variants" AS renamed
JOIN "renamed_products" AS product ON product."slug" = renamed."slug"
WHERE "order_lines"."sku" = renamed."old_sku";
