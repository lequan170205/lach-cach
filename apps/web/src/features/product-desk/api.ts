import 'server-only';
import {
  adjustedStockSchema,
  adminProductPageSchema,
  adminProductSchema,
  lowStockSchema,
  type AdjustStock,
  type AdminProduct,
  type CreateProduct,
  type ListAdminProductsQuery,
  type UpdateProduct,
} from '@shop/contracts';
import { z } from 'zod';
import { adminApi } from '@/features/staff/session';
import { ApiError } from '@/shared/api';
import { toQuery } from '@/shared/search-params';

export const listProducts = (query: ListAdminProductsQuery) =>
  adminApi(adminProductPageSchema, `/admin/products${toQuery(query)}`);

export async function getProduct(id: string): Promise<AdminProduct | null> {
  if (!z.uuid().safeParse(id).success) return null;
  try {
    return await adminApi(adminProductSchema, `/admin/products/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export const createProduct = (product: CreateProduct) =>
  adminApi(adminProductSchema, '/admin/products', { body: product });

export const updateProduct = (id: string, product: UpdateProduct) =>
  adminApi(adminProductSchema, `/admin/products/${id}`, {
    method: 'PUT',
    body: product,
  });

export const getLowStock = () => adminApi(lowStockSchema, '/admin/stock/low');

export const adjustStock = (adjustment: AdjustStock) =>
  adminApi(adjustedStockSchema, '/admin/stock/adjustments', {
    body: adjustment,
  });
