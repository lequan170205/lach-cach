import 'server-only';
import { auditPageSchema, type AuditQuery } from '@shop/contracts';
import { adminApi } from '@/features/staff/session';
import { toQuery } from '@/shared/search-params';

export const listAudit = (query: AuditQuery) =>
  adminApi(auditPageSchema, `/admin/audit${toQuery(query)}`);
