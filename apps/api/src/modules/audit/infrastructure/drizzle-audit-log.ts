import type { AuditPage, AuditQuery } from '@shop/contracts';
import { and, desc, eq, lt } from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import { type AuditEvent, AuditLog } from '../application/audit-log.js';
import { auditEntries } from './audit.schema.js';

const PAGE_SIZE = 30;

export class DrizzleAuditLog extends AuditLog {
  constructor(private readonly session: DbSession) {
    super();
  }

  async record({
    staff,
    action,
    subject,
    details = {},
  }: AuditEvent): Promise<void> {
    await this.session.executor.insert(auditEntries).values({
      staffId: staff.id,
      staffName: staff.name,
      action,
      subject,
      details,
    });
  }

  async list({ subject, before }: AuditQuery): Promise<AuditPage> {
    const rows = await this.session.executor
      .select({
        id: auditEntries.id,
        at: auditEntries.at,
        staffName: auditEntries.staffName,
        action: auditEntries.action,
        subject: auditEntries.subject,
        details: auditEntries.details,
      })
      .from(auditEntries)
      .where(
        and(
          subject ? eq(auditEntries.subject, subject) : undefined,
          before ? lt(auditEntries.id, before) : undefined,
        ),
      )
      .orderBy(desc(auditEntries.id))
      .limit(PAGE_SIZE + 1);

    const items = rows.slice(0, PAGE_SIZE).map((row) => ({
      ...row,
      at: row.at.toISOString(),
    }));
    const hasMore = rows.length > PAGE_SIZE;
    return { items, next: hasMore ? (items.at(-1)?.id ?? null) : null };
  }
}
