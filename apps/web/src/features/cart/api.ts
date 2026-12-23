import 'server-only';
import {
  cartQuoteSchema,
  type CartLine,
  type CartQuote,
} from '@shop/contracts';
import { api } from '@/shared/api';
import { extraServices } from './extra-services';

export const quoteCart = (lines: CartLine[]): Promise<CartQuote> =>
  api(cartQuoteSchema, '/cart/quote', { body: { lines } });

/** Whether an order for this cart would be accepted right now. */
export const isOrderable = (quote: CartQuote) =>
  quote.lines.length > 0 &&
  quote.discontinued.length === 0 &&
  quote.lines.every((line) => line.quantity <= line.available) &&
  extraServices(quote.lines) === 0;
