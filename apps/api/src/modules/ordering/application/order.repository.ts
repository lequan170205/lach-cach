import type { Order } from '../domain/order.js';

export abstract class OrderRepository {
  /**
   * Stores a new order.
   * @returns false, storing nothing, if the key already belongs to an order.
   */
  abstract add(order: Order, idempotencyKey: string): Promise<boolean>;

  /** Stores what can change after an order is placed: status and payment. */
  abstract update(order: Order): Promise<void>;
  abstract findById(id: string): Promise<Order | null>;
  abstract findByCode(code: string): Promise<Order | null>;
  abstract findByIdempotencyKey(key: string): Promise<Order | null>;

  /** Loads the order and keeps others from changing it until the transaction ends. */
  abstract findForUpdate(id: string): Promise<Order | null>;
  abstract findByCodeForUpdate(code: string): Promise<Order | null>;

  /**
   * Locks one unpaid order whose time is up, skipping any that another
   * process is already working on.
   */
  abstract findOverdueForUpdate(now: Date): Promise<Order | null>;

  /** Other orders with this number wait here until the transaction ends. */
  abstract lockPhone(phone: string): Promise<void>;
  /** From one phone number, and from everyone together. */
  abstract countSince(
    since: Date,
    phone: string,
  ): Promise<{ fromPhone: number; total: number }>;
  /** By SKU. Leaves out what went back on sale. */
  abstract countUnitsSince(
    since: Date,
    phone: string,
  ): Promise<Map<string, number>>;
}
