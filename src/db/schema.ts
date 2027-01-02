import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

export const adjustmentTypeEnum = pgEnum("adjustment_type", ["FEE", "DISCOUNT"]);
export const allocationMethodEnum = pgEnum("allocation_method", ["PROPORTIONAL", "EQUAL"]);
export const paymentStatusEnum = pgEnum("payment_status", ["UNPAID", "PENDING", "PAID"]);
export const itemConfidenceEnum = pgEnum("item_confidence", ["HIGH", "LOW"]);
export const reminderToneEnum = pgEnum("reminder_tone", ["formal", "santai", "bercanda"]);
export const paymentMethodTypeEnum = pgEnum("payment_method_type", ["BANK", "EWALLET", "QRIS"]);

// ---------------------------------------------------------------------------
// Better Auth core tables. Property names are the field names Better Auth asks the
// Drizzle adapter for; column names stay snake_case like the rest of the schema.
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Default tone for "Ingatkan via WA"; Better Auth leaves it to the column default. */
  reminderTone: reminderToneEnum("reminder_tone").notNull().default("santai"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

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
    /** Owner for the dashboard; null for bills made before login existed. Manage links keep working. */
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex("bills_slug_idx").on(table.slug),
    index("bills_user_created_idx").on(table.userId, table.createdAt),
  ]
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
    /** The host who paid the bill: stored as paid, never asked to transfer, left out of progress. */
    isHost: boolean("is_host").notNull().default(false),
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

/** Transfer destinations a host saved once; the default one pre-fills step 3 of a new bill. */
export const savedPaymentMethods = pgTable(
  "saved_payment_methods",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: paymentMethodTypeEnum("type").notNull(),
    /** Bank or e-wallet name, or the merchant name read from a QRIS. */
    label: varchar("label", { length: 64 }).notNull(),
    accountNumber: varchar("account_number", { length: 64 }),
    accountName: varchar("account_name", { length: 120 }),
    /** QRIS only. The image is not kept: R2 deletes uploads after 30 days, the payload redraws the QR. */
    qrisPayload: text("qris_payload"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("saved_payment_methods_user_idx").on(table.userId, table.createdAt),
    uniqueIndex("saved_payment_methods_one_default_idx")
      .on(table.userId)
      .where(sql`${table.isDefault}`),
    check(
      "saved_payment_methods_fields_check",
      sql`(${table.type} = 'QRIS' AND ${table.qrisPayload} IS NOT NULL) OR (${table.type} <> 'QRIS' AND ${table.accountNumber} IS NOT NULL AND ${table.accountName} IS NOT NULL)`
    ),
  ]
);

/** Friends who often eat together; one tap adds them all as participants in step 3. */
export const savedGroups = pgTable(
  "saved_groups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    members: text("members").array().notNull().default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("saved_groups_user_idx").on(table.userId, table.createdAt)]
);

/** One row per successful AI scan, counted against the monthly free quota. */
export const receiptScans = pgTable(
  "receipt_scans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("receipt_scans_user_created_idx").on(table.userId, table.createdAt)]
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  bills: many(bills),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const billsRelations = relations(bills, ({ one, many }) => ({
  owner: one(user, { fields: [bills.userId], references: [user.id] }),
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
