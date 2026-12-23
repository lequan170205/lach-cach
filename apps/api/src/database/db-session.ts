import { AsyncLocalStorage } from 'node:async_hooks';
import { Transactions } from '../shared/application/transactions.js';
import type { Database } from './database.js';

type Executor = Pick<
  Database,
  'select' | 'insert' | 'update' | 'delete' | 'execute' | 'transaction'
>;

/**
 * Hands every repository the connection of the transaction it runs in.
 *
 * Repositories must query through `executor`, never through the pool: a query
 * that takes a second connection while its transaction holds the first one
 * would see stale data, and under load would exhaust the pool and hang.
 */
export class DbSession extends Transactions {
  private readonly active = new AsyncLocalStorage<Executor>();

  constructor(private readonly db: Database) {
    super();
  }

  get executor(): Executor {
    return this.active.getStore() ?? this.db;
  }

  run<T>(work: () => Promise<T>): Promise<T> {
    // On an open transaction, this creates a savepoint.
    return this.executor.transaction((tx) => this.active.run(tx, work));
  }
}
