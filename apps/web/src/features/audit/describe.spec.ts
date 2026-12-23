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

    expect(change(5)).toEqual(['+5 (kiểm kê lại), còn 7']);
    expect(change(-5)).toEqual(['−5 (kiểm kê lại), còn 7']);
  });

  it('shows prices as money and statuses in Vietnamese', () => {
    const { details } = describe(
      entry('product.updated', {
        changes: [
          { field: 'price', sku: 'A-1', from: 100_000, to: 90_000 },
          { field: 'status', from: 'published', to: 'archived' },
          { field: 'variant', sku: 'A-2', from: 'Hộp 70' },
        ],
      }),
    );
    // Intl puts a no-break space before the currency sign.
    expect(details.map((text) => text.replaceAll('\u00a0', ' '))).toEqual([
      'Giá A-1: 100.000 ₫ → 90.000 ₫',
      'Trạng thái: Đang bán → Ngừng bán',
      'Bỏ phiên bản A-2 (Hộp 70)',
    ]);
  });

  it('survives details it does not understand', () => {
    expect(describe(entry('order.refunded', { sum: 'a lot' }))).toEqual({
      action: 'Hoàn tiền',
      details: [],
    });
  });
});
