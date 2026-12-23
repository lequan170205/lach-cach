import {
  listProductsQuerySchema,
  type ListProductsQuery,
} from '@shop/contracts';
import { parseParams, type RawSearchParams } from '@/shared/search-params';

const defaults = listProductsQuerySchema.parse({});

export const parseSearchParams = (raw: RawSearchParams): ListProductsQuery =>
  parseParams(listProductsQuerySchema, raw);

/** Changing any filter goes back to page 1, unless the change is the page. */
export function listHref(
  current: ListProductsQuery,
  change: Partial<ListProductsQuery>,
): string {
  const next = { ...current, page: 1, ...change };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(next)) {
    const isDefault = defaults[key as keyof ListProductsQuery] === value;
    if (value !== undefined && value !== '' && !isDefault) {
      params.set(key, String(value));
    }
  }
  const query = params.toString();
  return query ? `/products?${query}` : '/products';
}
