import type { CreateProduct, UpdateProduct } from '@shop/contracts';
import type { Staff } from '../../../shared/application/staff-authenticator.js';
import type { Transactions } from '../../../shared/application/transactions.js';
import {
  ConflictError,
  NotFoundError,
} from '../../../shared/domain/domain-error.js';
import { Money } from '../../../shared/domain/money.js';
import type { AuditLog } from '../../audit/application/audit-log.js';
import { Product, type Variant } from '../domain/product.js';
import { describeChanges } from './describe-changes.js';
import type { ProductRepository } from './product.repository.js';

export class SaveProduct {
  constructor(
    private readonly transactions: Transactions,
    private readonly products: ProductRepository,
    private readonly audit: AuditLog,
  ) {}

  create(input: CreateProduct, staff: Staff): Promise<Product> {
    const { variants, status, ...props } = input;
    return this.transactions.run(async () => {
      const product = Product.draft({ ...props, id: crypto.randomUUID() });
      product.revise(props, toVariants(variants));
      product.changeStatus(status);
      await this.products.add(product);
      await this.audit.record({
        staff,
        action: 'product.created',
        subject: product.slug,
        details: { name: product.name },
      });
      return product;
    });
  }

  /** @throws ConflictError if someone else saved the product in the meantime. */
  update(id: string, input: UpdateProduct, staff: Staff): Promise<Product> {
    const { variants, status, version, ...props } = input;
    return this.transactions.run(async () => {
      const product = await this.products.findForUpdate(id);
      if (!product) {
        throw new NotFoundError('PRODUCT_NOT_FOUND', 'Product not found');
      }
      if (product.version !== version) {
        throw new ConflictError(
          'PRODUCT_CHANGED',
          'Someone else has changed this product',
        );
      }

      const before = product.snapshot();
      product.revise(props, toVariants(variants));
      product.changeStatus(status);
      const changes = describeChanges(before, product.snapshot());
      if (changes.length === 0) return product;

      product.nextVersion();
      await this.products.update(product);
      await this.audit.record({
        staff,
        action: 'product.updated',
        subject: product.slug,
        details: { changes },
      });
      return product;
    });
  }
}

const toVariants = (variants: CreateProduct['variants']): Variant[] =>
  variants.map(({ priceVnd, ...variant }) => ({
    ...variant,
    price: Money.vnd(priceVnd),
  }));
