'use server';

import {
  cartLineSchema,
  cartLinesSchema,
  type CartLine,
} from '@shop/contracts';
import { z } from 'zod';
import { addLines, setQuantity } from './cart';
import { readCart, writeCart } from './cart-cookie';

const sku = cartLineSchema.shape.sku;

export type AddToCartState = 'added' | 'full' | null;

export async function addToCart(
  _previous: AddToCartState,
  form: FormData,
): Promise<AddToCartState> {
  return add([{ sku: sku.parse(form.get('sku')), quantity: 1 }]);
}

/** Everything a keyboard is built from, or nothing if it does not all fit. */
export async function addBuildToCart(
  _previous: AddToCartState,
  form: FormData,
): Promise<AddToCartState> {
  return add(
    cartLinesSchema.parse(JSON.parse(z.string().parse(form.get('lines')))),
  );
}

async function add(added: CartLine[]): Promise<AddToCartState> {
  const cart = await readCart();
  const lines = addLines(cart?.lines ?? [], added);
  if (!lines) return 'full';
  await writeCart(lines);
  return 'added';
}

export async function changeQuantity(form: FormData): Promise<void> {
  const cart = await readCart();
  const quantity = Number(form.get('quantity'));
  if (!cart || !Number.isFinite(quantity)) return;
  await writeCart(
    setQuantity(cart.lines, sku.parse(form.get('sku')), quantity),
  );
}

export async function removeFromCart(form: FormData): Promise<void> {
  const cart = await readCart();
  if (!cart) return;
  const removed = form.getAll('sku');
  await writeCart(cart.lines.filter((line) => !removed.includes(line.sku)));
}
