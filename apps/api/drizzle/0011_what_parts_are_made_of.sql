-- Plates, plastics and thicknesses change how a keyboard sounds, so the parts
-- on sale now say them, and which sets have a number pad for a 96% board.
-- Keeps what somebody has entered since. Finds nothing to do in a new database.
UPDATE "products" SET "specs" = facts.specs || "products"."specs", "version" = "version" + 1
FROM (VALUES
  ('keychron-q1-max', '{"plate": "polycarbonate"}'::jsonb),
  ('keychron-q3-max', '{"plate": "polycarbonate"}'),
  ('keychron-v1-max', '{"plate": "polycarbonate"}'),
  ('monsgeek-m1-v5', '{"plate": "polycarbonate"}'),
  ('qwertykeys-qk65-v2', '{"plate": "polycarbonate"}'),
  ('zuoya-gmk67', '{"plate": "polycarbonate"}'),
  ('qwertykeys-neo65', '{"plate": "aluminium"}'),
  ('qwertykeys-neo80-v2', '{"plate": "aluminium"}'),
  ('cherry-mx-red', '{"top": "nylon", "bottom": "nylon", "stem": "pom"}'),
  ('cherry-mx-black', '{"top": "nylon", "bottom": "nylon", "stem": "pom"}'),
  ('cherry-mx-brown', '{"top": "nylon", "bottom": "nylon", "stem": "pom"}'),
  ('cherry-mx-blue', '{"top": "nylon", "bottom": "nylon", "stem": "pom"}'),
  ('gateron-ink-black-v2', '{"top": "blend", "bottom": "blend", "stem": "pom"}'),
  ('gateron-ink-red-v2', '{"top": "blend", "bottom": "blend", "stem": "pom"}'),
  ('novelkeys-cream', '{"top": "pom", "bottom": "pom", "stem": "pom"}'),
  ('drop-holy-panda-x', '{"top": "pc", "bottom": "nylon", "stem": "pom"}'),
  ('kailh-box-navy', '{"top": "pc", "bottom": "nylon", "stem": "pom"}'),
  ('kailh-box-silent-pink', '{"top": "pc", "bottom": "nylon", "stem": "pom"}'),
  ('gmk-botanical-2', '{"thicknessMm": 1.5}'),
  ('gmk-olivia-3', '{"thicknessMm": 1.5}')
) AS facts (slug, specs)
WHERE "products"."slug" = facts.slug AND NOT "products"."specs" @> facts.specs;
--> statement-breakpoint
UPDATE "products" SET
  "specs" = jsonb_set("specs", '{layouts}', ("specs" -> 'layouts') || '["96"]'),
  "version" = "version" + 1
WHERE "slug" IN ('keychron-double-shot-pbt', 'domikey-dolch', 'akko-9009-retro')
  AND "specs" -> 'layouts' @> '["tkl"]' AND NOT "specs" -> 'layouts' @> '["96"]';
