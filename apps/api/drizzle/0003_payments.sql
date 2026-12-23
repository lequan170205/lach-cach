CREATE TYPE "public"."payment_method" AS ENUM('cod', 'bank-transfer');--> statement-breakpoint
ALTER TYPE "public"."order_status" ADD VALUE 'awaiting-payment' BEFORE 'placed';--> statement-breakpoint
ALTER TYPE "public"."order_status" ADD VALUE 'expired' BEFORE 'cancelled';--> statement-breakpoint
CREATE TABLE "bank_transfers" (
	"id" text PRIMARY KEY NOT NULL,
	"amount_vnd" bigint NOT NULL,
	"content" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"order_code" text
);
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_method" "payment_method" DEFAULT 'cod' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "received_vnd" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "orders_overdue_idx" ON "orders" USING btree ("status","expires_at");