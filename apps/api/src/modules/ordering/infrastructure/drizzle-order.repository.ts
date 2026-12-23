import { and, asc, count, eq, gte, lte, notInArray, sql } from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import { Money } from '../../../shared/domain/money.js';
import { OrderRepository } from '../application/order.repository.js';
import { Order } from '../domain/order.js';
import { orderLines, orders } from './ordering.schema.js';

type OrderRow = typeof orders.$inferSelect;

export class DrizzleOrderRepository extends OrderRepository {
  constructor(private readonly session: DbSession) {
    super();
  }

  add(order: Order, idempotencyKey: string): Promise<boolean> {
    return this.session.run(async () => {
      // If another transaction is inserting the same key, this waits for it.
      const inserted = await this.session.executor
        .insert(orders)
        .values(toRow(order, idempotencyKey))
        .onConflictDoNothing({ target: orders.idempotencyKey })
        .returning({ id: orders.id });
      if (inserted.length === 0) return false;

      await this.session.executor.insert(orderLines).values(toLineRows(order));
      return true;
    });
  }

  async update(order: Order): Promise<void> {
    await this.session.executor
      .update(orders)
      .set({ status: order.status, ...moneyOf(order) })
      .where(eq(orders.id, order.id));
  }

  async findById(id: string): Promise<Order | null> {
    const [row] = await this.session.executor
      .select()
      .from(orders)
      .where(eq(orders.id, id));
    return row ? this.restore(row) : null;
  }

  async findByCode(code: string): Promise<Order | null> {
    const [row] = await this.session.executor
      .select()
      .from(orders)
      .where(eq(orders.code, code));
    return row ? this.restore(row) : null;
  }

  async findByIdempotencyKey(key: string): Promise<Order | null> {
    const [row] = await this.session.executor
      .select()
      .from(orders)
      .where(eq(orders.idempotencyKey, key));
    return row ? this.restore(row) : null;
  }

  async findForUpdate(id: string): Promise<Order | null> {
    const [row] = await this.session.executor
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .for('update');
    return row ? this.restore(row) : null;
  }

  async findByCodeForUpdate(code: string): Promise<Order | null> {
    const [row] = await this.session.executor
      .select()
      .from(orders)
      .where(eq(orders.code, code))
      .for('update');
    return row ? this.restore(row) : null;
  }

  async findOverdueForUpdate(now: Date): Promise<Order | null> {
    const [row] = await this.session.executor
      .select()
      .from(orders)
      .where(
        and(eq(orders.status, 'awaiting-payment'), lte(orders.expiresAt, now)),
      )
      .orderBy(asc(orders.expiresAt))
      .limit(1)
      .for('update', { skipLocked: true });
    return row ? this.restore(row) : null;
  }

  async lockPhone(phone: string): Promise<void> {
    await this.session.executor.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`order from ${phone}`}, 0))`,
    );
  }

  async countSince(since: Date, phone: string) {
    const [row] = await this.session.executor
      .select({
        total: count(),
        fromPhone:
          sql`count(*) filter (where ${orders.phone} = ${phone})`.mapWith(
            Number,
          ),
      })
      .from(orders)
      .where(gte(orders.placedAt, since));
    return row!;
  }

  async countUnitsSince(since: Date, phone: string) {
    const rows = await this.session.executor
      .select({
        sku: orderLines.sku,
        units: sql`sum(${orderLines.quantity})`.mapWith(Number),
      })
      .from(orderLines)
      .innerJoin(orders, eq(orders.id, orderLines.orderId))
      .where(
        and(
          gte(orders.placedAt, since),
          eq(orders.phone, phone),
          notInArray(orders.status, ['expired', 'cancelled', 'returned']),
        ),
      )
      .groupBy(orderLines.sku);
    return new Map(rows.map(({ sku, units }) => [sku, units]));
  }

  private async restore(row: OrderRow): Promise<Order> {
    const lines = await this.session.executor
      .select()
      .from(orderLines)
      .where(eq(orderLines.orderId, row.id))
      .orderBy(asc(orderLines.position));

    return Order.restore(
      {
        id: row.id,
        code: row.code,
        contact: {
          recipient: row.recipient,
          phone: row.phone,
          address: row.address,
          note: row.note,
        },
        lines: lines.map((line) => ({
          sku: line.sku,
          productName: line.productName,
          variantName: line.variantName,
          unitPrice: Money.vnd(line.unitPriceVnd),
          quantity: line.quantity,
        })),
        shipping: Money.vnd(row.shippingVnd),
        placedAt: row.placedAt,
        paymentMethod: row.paymentMethod,
        expiresAt: row.expiresAt,
      },
      row.status,
      Money.vnd(row.receivedVnd),
      Money.vnd(row.refundedVnd),
    );
  }
}

export const toRow = (order: Order, idempotencyKey: string) => ({
  id: order.id,
  code: order.code,
  idempotencyKey,
  status: order.status,
  ...order.contact,
  shippingVnd: order.shipping.amount,
  placedAt: order.placedAt,
  paymentMethod: order.paymentMethod,
  expiresAt: order.expiresAt,
  ...moneyOf(order),
});

export const toLineRows = (order: Order) =>
  order.lines.map(({ unitPrice, ...line }, position) => ({
    ...line,
    orderId: order.id,
    position,
    unitPriceVnd: unitPrice.amount,
  }));

const moneyOf = (order: Order) => ({
  receivedVnd: order.received.amount,
  refundedVnd: order.refunded.amount,
  refundDueVnd: order.refundDue.amount,
});
