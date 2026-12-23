import type {
  Appearance,
  ListProductsQuery,
  Part,
  ProductDetail,
  ProductList,
  ProductSpecs,
} from '@shop/contracts';

/** A variant as other modules see it: what it is and what it costs now. */
export interface SellableVariant {
  sku: string;
  productSlug: string;
  productName: string;
  variantName: string;
  priceVnd: number;
  specs: ProductSpecs;
  appearance: Appearance;
}

/**
 * Read side: answers storefront queries with ready-to-send data. Browsing has
 * no business rules to protect, so it skips the aggregate (see ADR 0002).
 * Only published products are visible here.
 */
export abstract class ProductCatalog {
  abstract list(query: ListProductsQuery): Promise<ProductList>;
  abstract findBySlug(slug: string): Promise<ProductDetail | null>;
  /** Everything on sale, for choosing parts that go together. */
  abstract listParts(): Promise<Part[]>;
  /** Leaves out SKUs that are unknown or no longer on sale. */
  abstract findVariants(skus: string[]): Promise<Map<string, SellableVariant>>;
}
