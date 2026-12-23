import { attachDatabasePool } from '@vercel/functions/db-connections';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

export type Database = NodePgDatabase<typeof schema> & { $client: pg.Pool };

/** Injection token for the shared connection pool. */
export const DATABASE = Symbol('DATABASE');

export function createDatabase(url: string): Database {
  const pool = new pg.Pool({ connectionString: url });
  // The pool replaces a lost connection by itself. Without a listener, though,
  // losing an idle one would end the process.
  pool.on('error', (error) => {
    console.warn(`Lost an idle database connection: ${error.message}`);
  });
  // Vercel pauses the process between requests, which would leave connections
  // behind to go stale. This closes them first. It does nothing elsewhere.
  attachDatabasePool(pool);
  return drizzle(pool, { schema });
}
