import type { CartQuote } from '@shop/contracts';

/** How many keyboards we are asked to build without a kit to build. */
export function extraServices(
  lines: Pick<CartQuote['lines'][number], 'specs' | 'quantity'>[],
): number {
  const count = (kind: CartQuote['lines'][number]['specs']['kind']) =>
    lines
      .filter(({ specs }) => specs.kind === kind)
      .reduce((sum, { quantity }) => sum + quantity, 0);
  return Math.max(count('service') - count('keyboard-kit'), 0);
}
