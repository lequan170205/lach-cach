import type {
  ListOrdersQuery,
  OrderCounts,
  OrderPage,
  SalesQuery,
  SalesReport,
} from '@shop/contracts';

/** Read side for the people in the shop (see ADR 0002). */
export abstract class OrderOverview {
  /** The latest first. */
  abstract list(query: ListOrdersQuery): Promise<OrderPage>;
  abstract counts(): Promise<OrderCounts>;
  abstract sales(query: SalesQuery, now?: Date): Promise<SalesReport>;
}
