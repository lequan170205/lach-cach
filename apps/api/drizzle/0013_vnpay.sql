ALTER TYPE "public"."payment_method" ADD VALUE 'vnpay';--> statement-breakpoint
CREATE TABLE "vnpay_payments" (
	"reference" text PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"amount_vnd" bigint NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	"transaction_number" text
);
