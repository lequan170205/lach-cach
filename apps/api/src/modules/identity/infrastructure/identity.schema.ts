import {
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const staffRole = pgEnum('staff_role', ['staff', 'admin']);

export const staffAccounts = pgTable('staff_accounts', {
  id: uuid('id').primaryKey(),
  /** Stored in lower case. */
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: staffRole('role').notNull(),
  passwordHash: text('password_hash').notNull(),
  /** Accounts are never deleted: the audit log refers to them. */
  disabled: boolean('disabled').notNull().default(false),
});

export const staffSessions = pgTable(
  'staff_sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    staffId: uuid('staff_id')
      .notNull()
      .references(() => staffAccounts.id),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('staff_sessions_staff_idx').on(table.staffId)],
);

/** Kept for unknown emails as well, or their absence would give them away. */
export const logInAttempts = pgTable(
  'log_in_attempts',
  {
    email: text('email').notNull(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('log_in_attempts_email_idx').on(table.email, table.at)],
);
