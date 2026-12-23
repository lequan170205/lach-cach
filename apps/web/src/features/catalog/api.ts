import 'server-only';
import {
  productDetailSchema,
  productListSchema,
  MAX_STOCK_SKUS,
  partListSchema,
  stockSchema,
  type ListProductsQuery,
  type Part,
  type ProductDetail,
  type ProductList,
  type Stock,
} from '@shop/contracts';
import { cacheLife, cacheTag } from 'next/cache';
import { api, ApiError } from '@/shared/api';

export async function listProducts(
  query: Partial<ListProductsQuery>,
): Promise<ProductList> {
  'use cache';
  cacheLife('minutes');
  cacheTag('products');

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return api(productListSchema, `/products?${params}`);
}

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('products', `product:${slug}`);

  try {
    return await api(
      productDetailSchema,
      `/products/${encodeURIComponent(slug)}`,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Everything on sale, for the Keyboard Builder. */
export async function listParts(): Promise<Part[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag('products');

  return api(partListSchema, '/parts');
}

/** Never cached: stock goes stale the moment someone else buys. */
export async function getStock(skus: string[]): Promise<Stock> {
  const requests = [];
  for (let start = 0; start < skus.length; start += MAX_STOCK_SKUS) {
    const some = skus.slice(start, start + MAX_STOCK_SKUS).join(',');
    requests.push(
      api(stockSchema, `/stock?${new URLSearchParams({ skus: some })}`),
    );
  }
  return Object.assign({}, ...(await Promise.all(requests)));
}
