import { Module } from '@nestjs/common';
import { DbSession } from '../../database/db-session.js';
import { AuditLog } from './application/audit-log.js';
import { DrizzleAuditLog } from './infrastructure/drizzle-audit-log.js';
import { AuditController } from './presentation/audit.controller.js';

@Module({
  controllers: [AuditController],
  providers: [
    {
      provide: AuditLog,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleAuditLog(session),
    },
  ],
  exports: [AuditLog],
})
export class AuditModule {}
