import {
  auditQuerySchema,
  type AuditPage,
  type AuditQuery,
} from '@shop/contracts';
import { Controller, Get, Query } from '@nestjs/common';
import { AdminOnly } from '../../../shared/presentation/staff-guard.js';
import { AuditLog } from '../application/audit-log.js';

@Controller('admin/audit')
@AdminOnly()
export class AuditController {
  constructor(private readonly log: AuditLog) {}

  @Get()
  list(
    @Query({ schema: auditQuerySchema }) query: AuditQuery,
  ): Promise<AuditPage> {
    return this.log.list(query);
  }
}
