import {
  Global,
  Inject,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { loadEnv } from '../config/env.js';
import { Transactions } from '../shared/application/transactions.js';
import { createDatabase, DATABASE, type Database } from './database.js';
import { DbSession } from './db-session.js';

@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      useFactory: () => createDatabase(loadEnv().DATABASE_URL),
    },
    {
      provide: DbSession,
      inject: [DATABASE],
      useFactory: (db: Database) => new DbSession(db),
    },
    { provide: Transactions, useExisting: DbSession },
  ],
  exports: [DATABASE, DbSession, Transactions],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async onApplicationShutdown() {
    await this.db.$client.end();
  }
}
