import type { AuditAction, AuditPage, AuditQuery } from '@shop/contracts';
import type { Staff } from '../../../shared/application/staff-authenticator.js';

export interface AuditEvent {
  staff: Staff;
  action: AuditAction;
  /** An order code, a product slug or a SKU. */
  subject: string;
  details?: Record<string, unknown>;
}

/** Who did what. Entries can be added, never changed. */
export abstract class AuditLog {
  /** Call it inside the transaction of the change, so both happen or neither. */
  abstract record(event: AuditEvent): Promise<void>;
  /** The latest first. */
  abstract list(query: AuditQuery): Promise<AuditPage>;
}
