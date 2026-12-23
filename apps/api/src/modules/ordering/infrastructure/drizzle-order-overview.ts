import type {
  ListOrdersQuery,
  OrderCounts,
  OrderPage,
  SalesQuery,
  SalesReport,
} from '@shop/contracts';
import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  inArray,
  sql,
  type SQL,
} from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import { OrderOverview } from '../application/order-overview.js';
import { orderLines, orders } from './ordering.schema.js';

const PAGE_SIZE = 20;
const TOP_PRODUCTS = 5;
/** A day in a report is a day in the shop, wherever the server runs. */
const SHOP_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const units = sql<number>`sum(${orderLines.quantity})`.mapWith(Number);
const linesTotal = sql<number>`sum(${orderLines.unitPriceVnd} * ${orderLines.quantity}::bigint)`;

/** Orders the shop fulfils, and so counts as sold. */
const isSale = inArray(orders.status, ['placed', 'shipping', 'delivered']);

export class DrizzleOrderOverview extends OrderOverview {
  constructor(private readonly session: DbSession) {
    super();
  }

  async list(query: ListOrdersQuery): Promise<OrderPage> {
    const rows = await this.session.executor
      .select({
        id: orders.id,
        code: orders.code,
        status: orders.status,
        paymentMethod: orders.paymentMethod,
        recipient: orders.recipient,
        phone: orders.phone,
        placedAt: orders.placedAt,
        refundDueVnd: orders.refundDueVnd,
        units,
        totalVnd: sql<number>`${orders.shippingVnd} + ${linesTotal}`.mapWith(
          Number,
        ),
      })
      .from(orders)
      .innerJoin(orderLines, eq(orderLines.orderId, orders.id))
      .where(
        and(
          query.status ? eq(orders.status, query.status) : undefined,
          query.refund ? gt(orders.refundDueVnd, 0) : undefined,
          query.q ? matches(query.q) : undefined,
          query.after ? isAfter(query.after) : undefined,
        ),
      )
      .groupBy(orders.id)
      // The id breaks ties, so no order is skipped or shown twice.
      .orderBy(desc(orders.placedAt), desc(orders.id))
      .limit(PAGE_SIZE + 1);

    const page = rows.slice(0, PAGE_SIZE);
    const last = page.at(-1);
    return {
      items: page.map((row) => ({
        ...row,
        placedAt: row.placedAt.toISOString(),
      })),
      next:
        last && rows.length > PAGE_SIZE
          ? `${last.placedAt.getTime()}_${last.id}`
          : null,
    };
  }

  async counts(): Promise<OrderCounts> {
    const [row] = await this.session.executor
      .select({
        toShip: countWhere(eq(orders.status, 'placed')),
        shipping: countWhere(eq(orders.status, 'shipping')),
        refundsDue: countWhere(gt(orders.refundDueVnd, 0)),
      })
      .from(orders);
    return row!;
  }

  async sales(
    { days }: SalesQuery,
    now: Date = new Date(),
  ): Promise<SalesReport> {
    const today = dateInShop(now);
    const dates = Array.from({ length: days }, (_, index) =>
      addDays(today, index + 1 - days),
    );
    const firstDay = dates[0]!;

    const [totals, topProducts] = await Promise.all([
      this.dailyTotals(addDays(firstDay, -days), today),
      this.topProducts(firstDay, today),
    ]);

    const reported = dates.map((date) => ({
      date,
      ...(totals.get(date) ?? { revenueVnd: 0, orders: 0 }),
    }));
    return {
      days: reported,
      total: sum(reported),
      previous: sum(
        [...totals].filter(([date]) => date < firstDay).map(([, day]) => day),
      ),
      topProducts,
    };
  }

  private async dailyTotals(first: string, last: string) {
    const perOrder = this.session.executor
      .select({
        day: sql<string>`(${orders.placedAt} at time zone ${sql.raw(`'${SHOP_TIME_ZONE}'`)})::date::text`.as(
          'day',
        ),
        total: sql<number>`${orders.shippingVnd} + ${linesTotal}`.as('total'),
      })
      .from(orders)
      .innerJoin(orderLines, eq(orderLines.orderId, orders.id))
      .where(and(isSale, placedBetween(first, last)))
      .groupBy(orders.id)
      .as('per_order');

    const rows = await this.session.executor
      .select({
        day: perOrder.day,
        revenueVnd: sql<number>`sum(${perOrder.total})`.mapWith(Number),
        orders: sql<number>`count(*)`.mapWith(Number),
      })
      .from(perOrder)
      .groupBy(perOrder.day);
    return new Map(rows.map(({ day, ...totals }) => [day, totals]));
  }

  private topProducts(first: string, last: string) {
    const revenueVnd = linesTotal.mapWith(Number);
    return this.session.executor
      .select({ name: orderLines.productName, units, revenueVnd })
      .from(orders)
      .innerJoin(orderLines, eq(orderLines.orderId, orders.id))
      .where(and(isSale, placedBetween(first, last)))
      .groupBy(orderLines.productName)
      .orderBy(desc(revenueVnd), asc(orderLines.productName))
      .limit(TOP_PRODUCTS);
  }
}

const countWhere = (condition: SQL) =>
  sql<number>`count(*) filter (where ${condition})`.mapWith(Number);

/** Accents, dashes and spaces do not matter: staff type what they hear. */
function matches(text: string): SQL {
  const pattern = (value: string) => `%${value.replace(/[\\%_]/g, '\\$&')}%`;
  const compact = pattern(text.replace(/[\s.-]/g, ''));
  return sql`(
    replace(${orders.code}, '-', '') ilike ${compact}
    or ${orders.phone} like ${compact}
    or unaccent(${orders.recipient}) ilike unaccent(${pattern(text)})
  )`;
}

function isAfter(cursor: string): SQL {
  const [time, id] = cursor.split('_');
  const placedAt = new Date(Number(time)).toISOString();
  return sql`(${orders.placedAt}, ${orders.id}) < (${placedAt}::timestamptz, ${id}::uuid)`;
}

/** Compares with the bare column, so that its index can be used. */
function placedBetween(first: string, last: string): SQL {
  const startOf = (date: string) =>
    sql`(${date}::date::timestamp at time zone ${sql.raw(`'${SHOP_TIME_ZONE}'`)})`;
  return sql`${gte(orders.placedAt, startOf(first))} and ${orders.placedAt} < ${startOf(addDays(last, 1))}`;
}

/** The Swedish format happens to be YYYY-MM-DD. */
const dateInShop = (date: Date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: SHOP_TIME_ZONE }).format(date);

function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

const sum = (days: { revenueVnd: number; orders: number }[]) =>
  days.reduce(
    (total, day) => ({
      revenueVnd: total.revenueVnd + day.revenueVnd,
      orders: total.orders + day.orders,
    }),
    { revenueVnd: 0, orders: 0 },
  );
