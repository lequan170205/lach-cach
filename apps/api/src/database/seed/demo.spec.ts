import { demoOrders } from './demo.js';

describe('demoOrders', () => {
  const now = new Date('2026-12-23T04:00:00Z');
  const orders = demoOrders(now);

  it('shows every state the admin pages can handle', () => {
    const states = new Set(orders.map(({ status }) => status));
    for (const status of [
      'placed',
      'shipping',
      'delivered',
      'expired',
      'cancelled',
      'returned',
    ]) {
      expect(states).toContain(status);
    }
    expect(orders.some(({ refundDue }) => refundDue.amount > 0)).toBe(true);
  });

  it('places no order in the future', () => {
    expect(orders.every(({ placedAt }) => placedAt <= now)).toBe(true);
  });
});
