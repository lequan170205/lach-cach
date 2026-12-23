import type { AuditEntry } from '@shop/contracts';
import { describe as group, expect, it } from 'vitest';
import { describe } from './describe';

const entry = (
  action: AuditEntry['action'],
  details: AuditEntry['details'] = {},
): AuditEntry => ({
  id: 1,
  at: '2026-12-23T04:00:00.000Z',
  staffName: 'Mai',
  subject: 'X',
  action,
  details,
});

group('describe', () => {
  it('spells out a stock change with its sign', () => {
    const change = (units: number) =>
      describe(
        entry('stock.adjusted', {
          change: units,
          reason: 'recount',
          available: 7,
        }),
      ).details;

    expect(change(5)).toEqual(['+5 (recount), 7 left']);
    expect(change(-5)).toEqual(['−5 (recount), 7 left']);
  });

  it('shows prices as money and statuses in words', () => {
    const { details } = describe(
      entry('product.updated', {
        changes: [
          { field: 'price', sku: 'A-1', from: 100_000, to: 90_000 },
          { field: 'status', from: 'published', to: 'archived' },
          { field: 'variant', sku: 'A-2', from: 'Box of 70' },
        ],
      }),
    );
    expect(details).toEqual([
      'Price of A-1: ₫100,000 → ₫90,000',
      'Status: On sale → Discontinued',
      'Removed variant A-2 (Box of 70)',
    ]);
  });

  it('survives details it does not understand', () => {
    expect(describe(entry('order.refunded', { sum: 'a lot' }))).toEqual({
      action: 'Refunded',
      details: [],
    });
  });
});
