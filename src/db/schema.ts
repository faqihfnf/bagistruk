import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const adjustmentTypeEnum = pgEnum("adjustment_type", ["FEE", "DISCOUNT"]);
export const allocationMethodEnum = pgEnum("allocation_method", ["PROPORTIONAL", "EQUAL"]);
export const paymentStatusEnum = pgEnum("payment_status", ["UNPAID", "PENDING", "PAID"]);
export const itemConfidenceEnum = pgEnum("item_confidence", ["HIGH", "LOW"]);

export const bills = pgTable(
  "bills",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 32 }).notNull(),
    hostSecretHash: varchar("host_secret_hash", { length: 128 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    merchantName: varchar("merchant_name", { length: 160 }),
    receiptImageKey: text("receipt_image_key"),
    paymentMethodLabel: varchar("payment_method_label", { length: 64 }),
    paymentAccountNumber: varchar("payment_account_number", { length: 64 }),
    paymentAccountName: varchar("payment_account_name", { length: 120 }),
    qrisRawPayload: text("qris_raw_payload"),
    qrisImageKey: text("qris_image_key"),
    receiptGrandTotal: integer("receipt_grand_total").notNull().default(0),
    computedTotal: integer("computed_total").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [uniqueIndex("bills_slug_idx").on(table.slug)]
);

export const billItems = pgTable(
  "bill_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    billId: uuid("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    qty: integer("qty").notNull().default(1),
    unitPrice: integer("unit_price").notNull().default(0),
    lineTotal: integer("line_total").notNull().default(0),
    confidence: itemConfidenceEnum("confidence").notNull().default("HIGH"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("bill_items_bill_id_idx").on(table.billId)]
);

export const billAdjustments = pgTable(
  "bill_adjustments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    billId: uuid("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    type: adjustmentTypeEnum("type").notNull(),
    label: varchar("label", { length: 120 }).notNull(),
    amount: integer("amount").notNull().default(0),
    allocation: allocationMethodEnum("allocation").notNull().default("PROPORTIONAL"),
  },
  (table) => [index("bill_adjustments_bill_id_idx").on(table.billId)]
);

export const participants = pgTable(
  "participants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    billId: uuid("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    avatarColor: varchar("avatar_color", { length: 16 }).notNull().default("#FDE047"),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("UNPAID"),
    proofImageKey: text("proof_image_key"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    calculatedTotal: integer("calculated_total").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("participants_bill_id_idx").on(table.billId)]
);

export const itemAssignments = pgTable(
  "item_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    billItemId: uuid("bill_item_id")
      .notNull()
      .references(() => billItems.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    shareWeight: integer("share_weight").notNull().default(1),
  },
  (table) => [
    uniqueIndex("item_assignments_unique_pair_idx").on(
      table.billItemId,
      table.participantId
    ),
    index("item_assignments_participant_idx").on(table.participantId),
  ]
);

export const billsRelations = relations(bills, ({ many }) => ({
  items: many(billItems),
  adjustments: many(billAdjustments),
  participants: many(participants),
}));

export const billItemsRelations = relations(billItems, ({ one, many }) => ({
  bill: one(bills, { fields: [billItems.billId], references: [bills.id] }),
  assignments: many(itemAssignments),
}));

export const billAdjustmentsRelations = relations(billAdjustments, ({ one }) => ({
  bill: one(bills, { fields: [billAdjustments.billId], references: [bills.id] }),
}));

export const participantsRelations = relations(participants, ({ one, many }) => ({
  bill: one(bills, { fields: [participants.billId], references: [bills.id] }),
  assignments: many(itemAssignments),
}));

export const itemAssignmentsRelations = relations(itemAssignments, ({ one }) => ({
  item: one(billItems, { fields: [itemAssignments.billItemId], references: [billItems.id] }),
  participant: one(participants, {
    fields: [itemAssignments.participantId],
    references: [participants.id],
  }),
}));
