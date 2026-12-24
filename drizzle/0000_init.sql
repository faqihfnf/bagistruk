CREATE TYPE "public"."adjustment_type" AS ENUM('FEE', 'DISCOUNT');--> statement-breakpoint
CREATE TYPE "public"."allocation_method" AS ENUM('PROPORTIONAL', 'EQUAL');--> statement-breakpoint
CREATE TYPE "public"."item_confidence" AS ENUM('HIGH', 'LOW');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('UNPAID', 'PENDING', 'PAID');--> statement-breakpoint
CREATE TABLE "bill_adjustments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bill_id" uuid NOT NULL,
	"type" "adjustment_type" NOT NULL,
	"label" varchar(120) NOT NULL,
	"amount" integer DEFAULT 0 NOT NULL,
	"allocation" "allocation_method" DEFAULT 'PROPORTIONAL' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bill_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bill_id" uuid NOT NULL,
	"name" varchar(200) NOT NULL,
	"qty" integer DEFAULT 1 NOT NULL,
	"unit_price" integer DEFAULT 0 NOT NULL,
	"line_total" integer DEFAULT 0 NOT NULL,
	"confidence" "item_confidence" DEFAULT 'HIGH' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(32) NOT NULL,
	"host_secret_hash" varchar(128) NOT NULL,
	"title" varchar(160) NOT NULL,
	"merchant_name" varchar(160),
	"receipt_image_key" text,
	"payment_method_label" varchar(64),
	"payment_account_number" varchar(64),
	"payment_account_name" varchar(120),
	"qris_raw_payload" text,
	"qris_image_key" text,
	"receipt_grand_total" integer DEFAULT 0 NOT NULL,
	"computed_total" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bill_item_id" uuid NOT NULL,
	"participant_id" uuid NOT NULL,
	"share_weight" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bill_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"avatar_color" varchar(16) DEFAULT '#FDE047' NOT NULL,
	"payment_status" "payment_status" DEFAULT 'UNPAID' NOT NULL,
	"proof_image_key" text,
	"paid_at" timestamp with time zone,
	"calculated_total" integer DEFAULT 0 NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bill_adjustments" ADD CONSTRAINT "bill_adjustments_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_items" ADD CONSTRAINT "bill_items_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_assignments" ADD CONSTRAINT "item_assignments_bill_item_id_bill_items_id_fk" FOREIGN KEY ("bill_item_id") REFERENCES "public"."bill_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_assignments" ADD CONSTRAINT "item_assignments_participant_id_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participants" ADD CONSTRAINT "participants_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bill_adjustments_bill_id_idx" ON "bill_adjustments" USING btree ("bill_id");--> statement-breakpoint
CREATE INDEX "bill_items_bill_id_idx" ON "bill_items" USING btree ("bill_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bills_slug_idx" ON "bills" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "item_assignments_unique_pair_idx" ON "item_assignments" USING btree ("bill_item_id","participant_id");--> statement-breakpoint
CREATE INDEX "item_assignments_participant_idx" ON "item_assignments" USING btree ("participant_id");--> statement-breakpoint
CREATE INDEX "participants_bill_id_idx" ON "participants" USING btree ("bill_id");