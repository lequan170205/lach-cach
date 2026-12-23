ALTER TABLE "product_variants" ADD COLUMN "pack_size" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_pack_not_empty" CHECK ("product_variants"."pack_size" > 0);--> statement-breakpoint
-- The size used to be stored once per product, so bigger boxes had the wrong
-- one. Their names do say how many pieces they hold.
UPDATE "product_variants" SET "pack_size" = coalesce(
  substring("product_variants"."name" from '(\d+) chiếc')::integer,
  ("products"."specs"->>'packSize')::integer
)
FROM "products"
WHERE "products"."id" = "product_variants"."product_id" AND "products"."kind" = 'switch';--> statement-breakpoint
UPDATE "products"
SET "specs" = ("specs" - 'packSize') || jsonb_build_object('silent', "slug" = 'im-lang')
WHERE "kind" = 'switch';
