import { join } from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { loadEnv } from '../config/env.js';
import { createDatabase } from './database.js';

const db = createDatabase(loadEnv().DATABASE_URL);
await migrate(db, {
  migrationsFolder: join(import.meta.dirname, '../../drizzle'),
});
await db.$client.end();
console.log('Database is up to date');
