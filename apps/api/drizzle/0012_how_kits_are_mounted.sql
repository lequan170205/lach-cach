-- Until now a kit had one of four mounts, and most said "gasket". The makers
-- tell more kinds apart, and pack the parts for a second one with many kits.
-- Leaves out kits whose mount somebody has changed since. Finds nothing to do
-- in a new database.
UPDATE "products" SET "specs" = "products"."specs" || facts.specs, "version" = "version" + 1
FROM (VALUES
  ('qwertykeys-neo65', '{"mount": "pcb-gasket", "otherMounts": ["o-ring"]}'::jsonb),
  ('qwertykeys-neo60-core', '{"mount": "pcb-gasket", "otherMounts": ["o-ring"]}'),
  ('qwertykeys-neo75', '{"mount": "gasket", "otherMounts": ["top"]}'),
  ('qwertykeys-neo98', '{"mount": "gasket", "otherMounts": ["top"]}'),
  ('qwertykeys-neo80-v2', '{"mount": "gasket", "otherMounts": ["top"]}'),
  ('qwertykeys-qk65-v2', '{"mount": "gasket", "otherMounts": ["top"]}'),
  ('weikav-lucky65-v2', '{"mount": "pcb-gasket"}'),
  ('kbdfans-athena-75', '{"mount": "top", "otherMounts": ["pcb-gasket"]}'),
  ('kbdfans-class60-v2', '{"mount": "isolated-top", "otherMounts": ["gasket"]}')
) AS facts (slug, specs)
WHERE "products"."slug" = facts.slug
  AND "products"."specs" ->> 'mount' IN ('gasket', 'top')
  AND NOT "products"."specs" ? 'otherMounts'
  AND NOT "products"."specs" @> facts.specs;
