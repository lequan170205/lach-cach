import { ConflictError } from '../../../shared/domain/domain-error.js';

export class OutOfStockError extends ConflictError {
  constructor(items: { sku: string; available: number }[]) {
    super(
      'OUT_OF_STOCK',
      `Not enough stock for ${items.map((item) => item.sku).join(', ')}`,
      { items },
    );
  }
}
