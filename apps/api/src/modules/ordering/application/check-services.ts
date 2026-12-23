import type { CartLine } from '@shop/contracts';
import { ConflictError } from '../../../shared/domain/domain-error.js';
import type { SellableVariant } from '../../catalog/application/product-catalog.js';

/**
 * The shop only builds keyboards that it sells: one kit for every time it is
 * asked to build one.
 */
export function checkServices(
  lines: CartLine[],
  variants: Map<string, Pick<SellableVariant, 'specs'>>,
): void {
  const linesOf = (kind: SellableVariant['specs']['kind']) =>
    lines.filter(({ sku }) => variants.get(sku)?.specs.kind === kind);
  const count = (some: CartLine[]) =>
    some.reduce((sum, { quantity }) => sum + quantity, 0);

  const services = linesOf('service');
  if (count(services) > count(linesOf('keyboard-kit'))) {
    throw new ConflictError(
      'SERVICE_WITHOUT_KIT',
      'There are fewer kits than keyboards to build',
      { skus: services.map(({ sku }) => sku) },
    );
  }
}
