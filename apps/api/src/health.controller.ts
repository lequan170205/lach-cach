import { Controller, Get, Inject } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { loadEnv } from './config/env.js';
import { DATABASE, type Database } from './database/database.js';
import { NeedsNoApiKey } from './shared/presentation/api-key-guard.js';

@Controller('health')
export class HealthController {
  private readonly version = loadEnv().VERSION;

  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  @NeedsNoApiKey()
  async check() {
    await this.db.execute(sql`select 1`);
    return { status: 'ok', version: this.version };
  }
}
