import type { Product } from '../domain/product.js';

/** Write side: stores whole aggregates. */
export abstract class ProductRepository {
  /**
   * @throws ConflictError if another product has the same slug or one of the
   * SKUs.
   */
  abstract add(product: Product): Promise<void>;
  abstract update(product: Product): Promise<void>;

  /** Loads the product and keeps others from changing it until the transaction ends. */
  abstract findForUpdate(id: string): Promise<Product | null>;
}
