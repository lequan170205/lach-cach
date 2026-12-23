export interface StockLine {
  sku: string;
  quantity: number;
}

/** What other modules may do with stock. */
export abstract class Inventory {
  /** Units that can be ordered now. A SKU without stock maps to 0. */
  abstract available(skus: string[]): Promise<Map<string, number>>;

  /**
   * Takes every line, or none of them.
   * @throws OutOfStockError naming each line that could not be taken.
   */
  abstract reserve(lines: readonly StockLine[]): Promise<void>;

  /** Puts reserved units back on sale. */
  abstract release(lines: readonly StockLine[]): Promise<void>;

  /**
   * Adds units, or removes them if `change` is negative.
   * @returns what is available afterwards.
   * @throws OutOfStockError if fewer units are left than should be removed.
   */
  abstract adjust(sku: string, change: number): Promise<number>;

  /** Everything with at most this many units, the scarcest first. */
  abstract scarce(
    atMost: number,
  ): Promise<{ sku: string; available: number }[]>;
}
