import 'server-only';
import { cartLinesSchema, type CartLine } from '@shop/contracts';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { COOKIES_ARE_SECURE } from '@/shared/site-url';

const COOKIE = 'cart';
const THIRTY_DAYS = 60 * 60 * 24 * 30;

const cartSchema = z.object({
  /**
   * Changes whenever the lines change, and serves as the idempotency key of the
   * order. Submitting the same cart again, even after a lost connection or from
   * another tab, therefore leads to the same order.
   */
  id: z.uuid(),
  lines: cartLinesSchema,
});

export type Cart = z.infer<typeof cartSchema>;

/** @returns null for an empty cart. */
export async function readCart(): Promise<Cart | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  try {
    return cartSchema.parse(JSON.parse(value));
  } catch {
    // Edited by hand, or written by an older version of the site.
    return null;
  }
}

/** Holds SKUs and quantities only. Prices always come from the API. */
export async function writeCart(lines: CartLine[]): Promise<void> {
  const store = await cookies();
  if (lines.length === 0) {
    store.delete(COOKIE);
    return;
  }
  const cart: Cart = { id: crypto.randomUUID(), lines };
  store.set(COOKIE, JSON.stringify(cart), {
    httpOnly: true,
    sameSite: 'lax',
    secure: COOKIES_ARE_SECURE,
    path: '/',
    maxAge: THIRTY_DAYS,
  });
}
