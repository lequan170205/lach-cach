import { randomBytes } from 'node:crypto';
import { logInSchema, STAFF_ROLES } from '@shop/contracts';
import { z } from 'zod';
import { loadEnv } from '../config/env.js';
import { createDatabase } from '../database/database.js';
import { DbSession } from '../database/db-session.js';
import { DrizzleStaffAccounts } from '../modules/identity/infrastructure/drizzle-staff.js';
import { ScryptPasswordHasher } from '../modules/identity/infrastructure/scrypt-password-hasher.js';

const USAGE = `Usage:
  staff add <email> <name> <${STAFF_ROLES.join('|')}>
  staff disable <email>`;

const emailSchema = logInSchema.shape.email;
const command = z.union([
  z.tuple([
    z.literal('add'),
    emailSchema,
    z.string().trim().min(1).max(100),
    z.enum(STAFF_ROLES),
  ]),
  z.tuple([z.literal('disable'), emailSchema]),
]);

const parsed = command.safeParse(process.argv.slice(2));
if (!parsed.success) {
  console.error(USAGE);
  process.exit(1);
}

const db = createDatabase(loadEnv().DATABASE_URL);
const accounts = new DrizzleStaffAccounts(new DbSession(db));

if (parsed.data[0] === 'add') {
  const [, email, name, role] = parsed.data;
  // Generated, so that no password ends up in the history of a shell.
  const password = randomBytes(12).toString('base64url');
  const added = await accounts.add({
    id: crypto.randomUUID(),
    email,
    name,
    role,
    passwordHash: await new ScryptPasswordHasher().hash(password),
  });
  if (added) {
    console.log(`Added ${email}. Password, shown only this once: ${password}`);
  } else {
    console.error(`${email} already has an account`);
    process.exitCode = 1;
  }
} else {
  const [, email] = parsed.data;
  if (await accounts.disable(email)) {
    console.log(`Disabled ${email} and ended all their sessions`);
  } else {
    console.error(`${email} has no account`);
    process.exitCode = 1;
  }
}
await db.$client.end();
