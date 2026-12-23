import {
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  type CartLine,
} from '@shop/contracts';

/** @returns the new lines, or null if they do not all fit into the cart. */
export function addLines(
  lines: CartLine[],
  added: CartLine[],
): CartLine[] | null {
  const total = new Map(lines.map(({ sku, quantity }) => [sku, quantity]));
  for (const { sku, quantity } of added) {
    total.set(sku, (total.get(sku) ?? 0) + quantity);
  }
  const fits =
    total.size <= MAX_CART_LINES &&
    [...total.values()].every((quantity) => quantity <= MAX_LINE_QUANTITY);
  return fits ? [...total].map(([sku, quantity]) => ({ sku, quantity })) : null;
}

/** A quantity of 0 removes the line. */
export function setQuantity(
  lines: CartLine[],
  sku: string,
  quantity: number,
): CartLine[] {
  const clamped = Math.min(
    Math.max(Math.trunc(quantity), 0),
    MAX_LINE_QUANTITY,
  );
  return lines
    .map((line) => (line.sku === sku ? { sku, quantity: clamped } : line))
    .filter((line) => line.quantity > 0);
}

export const countUnits = (lines: CartLine[]) =>
  lines.reduce((sum, line) => sum + line.quantity, 0);
