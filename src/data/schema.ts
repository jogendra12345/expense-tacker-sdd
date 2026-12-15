import { sql } from "drizzle-orm";
import { bigint, check, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// BUD-001 / ADR-0003: money is stored in paise; ₹1,00,000 = 10,000,000 paise.
export const DEFAULT_BUDGET_PAISE = 10_000_000;

export const families = pgTable(
  "families",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    budgetPaise: bigint("budget_paise", { mode: "number" }).notNull().default(DEFAULT_BUDGET_PAISE),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("families_budget_whole_rupees", sql`${t.budgetPaise} > 0 AND ${t.budgetPaise} % 100 = 0`)],
);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  familyId: uuid("family_id")
    .notNull()
    .references(() => families.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  // Stored trimmed and lower-cased (ADR-0006), so a plain unique constraint is enough.
  email: text("email").notNull().unique("users_email_unique"),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  // SHA-256 hex of the session token; the token itself is never stored (ADR-0006).
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
