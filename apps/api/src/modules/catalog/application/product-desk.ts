import type {
  AdminProduct,
  AdminProductPage,
  ListAdminProductsQuery,
} from '@shop/contracts';

/** Read side for the people in the shop: drafts and archived products too. */
export abstract class ProductDesk {
  abstract list(query: ListAdminProductsQuery): Promise<AdminProductPage>;
  abstract findById(id: string): Promise<AdminProduct | null>;
  abstract hasVariant(sku: string): Promise<boolean>;
}
