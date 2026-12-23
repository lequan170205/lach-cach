CREATE TYPE "public"."product_kind" AS ENUM('keyboard-kit', 'switch', 'keycap-set');--> statement-breakpoint
CREATE TYPE "public"."product_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TABLE "product_variants" (
	"sku" text PRIMARY KEY NOT NULL,
	"product_id" uuid NOT NULL,
	"name" text NOT NULL,
	"price_vnd" integer NOT NULL,
	"appearance" jsonb NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "product_variants_price_not_negative" CHECK ("product_variants"."price_vnd" >= 0)
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"brand" text NOT NULL,
	"description" text NOT NULL,
	"kind" "product_kind" NOT NULL,
	"specs" jsonb NOT NULL,
	"status" "product_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_slug_unique" UNIQUE("slug"),
	CONSTRAINT "products_kind_matches_specs" CHECK ("products"."specs"->>'kind' = "products"."kind"::text)
);
--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_variants_product_idx" ON "product_variants" USING btree ("product_id","position");--> statement-breakpoint
CREATE INDEX "products_storefront_idx" ON "products" USING btree ("status","kind","created_at");