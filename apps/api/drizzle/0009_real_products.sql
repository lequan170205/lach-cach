-- The shop now sells real products, which are added after the migrations. The
-- invented ones leave the shop but stay in the database: old orders point to
-- them, and cancelling such an order still puts its items back. Finds nothing
-- to do in a new database.
UPDATE "products" SET "status" = 'archived', "version" = "version" + 1
WHERE "status" <> 'archived' AND "id" IN (
  -- The same ids as `stableId` in src/database/seed/seed.ts.
  SELECT (substr(hex, 1, 8) || '-' || substr(hex, 9, 4) || '-8' || substr(hex, 14, 3)
    || '-8' || substr(hex, 18, 3) || '-' || substr(hex, 21, 12))::uuid
  FROM unnest(ARRAY[
    'canoe-60', 'steady-red', 'snappy-blue', 'white-paper', 'mist-65', 'timber-brown',
    'lighthouse', 'sky-75', 'pebble', 'clear-brook', 'whistle-stop-tkl', 'flea-market',
    'hush', 'cloud-65-lite', 'post-office', 'chestnut', 'night-tkl', 'floating-market'
  ]) AS slug,
  LATERAL (SELECT encode(sha256(convert_to(slug, 'UTF8')), 'hex') AS hex) AS hashed
);
