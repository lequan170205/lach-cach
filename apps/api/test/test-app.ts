import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { STAFF_ROLES, type StaffRole } from '@shop/contracts';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { App } from 'supertest/types.js';
import { DATABASE, type Database } from '../src/database/database.js';
import { seed } from '../src/database/seed/seed.js';
import { LogIn } from '../src/modules/identity/application/log-in.js';
import {
  PasswordHasher,
  StaffAccounts,
} from '../src/modules/identity/application/ports.js';

export const TEST_PASSWORD = 'integration tests only';
export const TEST_BANK_SECRET = 'integration-tests-only-secret-0000';

export interface TestApp {
  app: INestApplication<App>;
  db: Database;
  /** @returns the header that proves who is asking. */
  logInAs(role: StaffRole): Promise<Record<string, string>>;
}

/** The real application on a freshly migrated and seeded database. */
export async function startTestApp(): Promise<TestApp> {
  const url = process.env.TEST_DATABASE_URL;
  // The suite wipes the database, so it refuses one that isn't for tests.
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must name a database ending in _test');
  }
  process.env.DATABASE_URL = url;
  process.env.BANK_WEBHOOK_SECRET = TEST_BANK_SECRET;

  const { AppModule } = await import('../src/app.module.js');
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app: INestApplication<App> = module.createNestApplication({
    rawBody: true,
  });
  // One listening server for all requests, so they really run concurrently.
  await app.listen(0);

  const db = app.get<Database>(DATABASE);
  await db.execute(sql`drop schema if exists public cascade`);
  await db.execute(sql`drop schema if exists drizzle cascade`);
  await db.execute(sql`create schema public`);
  await migrate(db, {
    migrationsFolder: join(import.meta.dirname, '../drizzle'),
  });
  await seed(db);

  const accounts = app.get(StaffAccounts);
  const passwordHash = await app.get(PasswordHasher).hash(TEST_PASSWORD);
  for (const role of STAFF_ROLES) {
    await accounts.add({
      id: crypto.randomUUID(),
      email: `${role}@example.com`,
      name: `Test ${role}`,
      role,
      passwordHash,
    });
  }

  return {
    app,
    db,
    async logInAs(role) {
      const { token } = await app
        .get(LogIn)
        .execute({ email: `${role}@example.com`, password: TEST_PASSWORD });
      return { Authorization: `Bearer ${token}` };
    },
  };
}
