import { and, asc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import { Inventory, type StockLine } from '../application/inventory.js';
import { OutOfStockError } from '../application/out-of-stock.error.js';
import { stockItems } from './inventory.schema.js';

export class DrizzleInventory extends Inventory {
  constructor(private readonly session: DbSession) {
    super();
  }

  async available(skus: string[]): Promise<Map<string, number>> {
    const rows = await this.session.executor
      .select()
      .from(stockItems)
      .where(inArray(stockItems.sku, skus));
    const found = new Map(rows.map((row) => [row.sku, row.available]));
    return new Map(skus.map((sku) => [sku, found.get(sku) ?? 0]));
  }

  async reserve(lines: readonly StockLine[]): Promise<void> {
    await this.session.run(async () => {
      const short: string[] = [];

      for (const { sku, quantity } of inLockOrder(lines)) {
        // Check and decrement in one statement. Concurrent buyers queue on the
        // row lock, and each one re-checks the amount the previous one left.
        const { rowCount } = await this.session.executor
          .update(stockItems)
          .set({ available: sql`${stockItems.available} - ${quantity}` })
          .where(
            and(eq(stockItems.sku, sku), gte(stockItems.available, quantity)),
          );
        if (rowCount === 0) short.push(sku);
      }

      if (short.length > 0) {
        const available = await this.available(short);
        throw new OutOfStockError(
          [...available].map(([sku, units]) => ({ sku, available: units })),
        );
      }
    });
  }

  async release(lines: readonly StockLine[]): Promise<void> {
    await this.session.run(async () => {
      for (const { sku, quantity } of inLockOrder(lines)) {
        await this.session.executor
          .update(stockItems)
          .set({ available: sql`${stockItems.available} + ${quantity}` })
          .where(eq(stockItems.sku, sku));
      }
    });
  }

  async adjust(sku: string, change: number): Promise<number> {
    if (change < 0) {
      await this.reserve([{ sku, quantity: -change }]);
      return (await this.available([sku])).get(sku) ?? 0;
    }
    const [row] = await this.session.executor
      .insert(stockItems)
      .values({ sku, available: change })
      .onConflictDoUpdate({
        target: stockItems.sku,
        set: { available: sql`${stockItems.available} + ${change}` },
      })
      .returning({ available: stockItems.available });
    return row!.available;
  }

  scarce(atMost: number): Promise<{ sku: string; available: number }[]> {
    return this.session.executor
      .select()
      .from(stockItems)
      .where(lte(stockItems.available, atMost))
      .orderBy(asc(stockItems.available), asc(stockItems.sku));
  }
}

/**
 * Two orders holding the same SKUs in opposite order would wait for each other
 * forever. Locking in one global order makes that impossible.
 */
function inLockOrder(lines: readonly StockLine[]): StockLine[] {
  return [...lines].sort((a, b) => (a.sku < b.sku ? -1 : 1));
}
