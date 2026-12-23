import type {
  AdminProduct,
  AdminProductPage,
  ListAdminProductsQuery,
} from '@shop/contracts';
import { and, asc, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import { ProductDesk } from '../application/product-desk.js';
import { products, productVariants } from './catalog.schema.js';
import { containing, matchesText } from './matches-text.js';

const PAGE_SIZE = 12;

const columns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  brand: products.brand,
  description: products.description,
  specs: products.specs,
  status: products.status,
  version: products.version,
};

export class DrizzleProductDesk extends ProductDesk {
  constructor(private readonly session: DbSession) {
    super();
  }

  async list(query: ListAdminProductsQuery): Promise<AdminProductPage> {
    const filters = and(
      query.status ? eq(products.status, query.status) : undefined,
      query.kind ? eq(products.kind, query.kind) : undefined,
      query.q ? or(matchesText(query.q), this.hasSku(query.q)) : undefined,
    );
    const [rows, [totals]] = await Promise.all([
      this.session.executor
        .select(columns)
        .from(products)
        .where(filters)
        .orderBy(desc(products.createdAt), asc(products.slug))
        .limit(PAGE_SIZE)
        .offset((query.page - 1) * PAGE_SIZE),
      this.session.executor
        .select({ total: count() })
        .from(products)
        .where(filters),
    ]);
    return {
      items: await this.withVariants(rows),
      total: totals?.total ?? 0,
      page: query.page,
      pageSize: PAGE_SIZE,
    };
  }

  async findById(id: string): Promise<AdminProduct | null> {
    const rows = await this.session.executor
      .select(columns)
      .from(products)
      .where(eq(products.id, id));
    return (await this.withVariants(rows))[0] ?? null;
  }

  async hasVariant(sku: string): Promise<boolean> {
    const rows = await this.session.executor
      .select({ sku: productVariants.sku })
      .from(productVariants)
      .where(eq(productVariants.sku, sku));
    return rows.length > 0;
  }

  private hasSku(text: string) {
    return inArray(
      products.id,
      this.session.executor
        .select({ id: productVariants.productId })
        .from(productVariants)
        .where(ilike(productVariants.sku, containing(text))),
    );
  }

  private async withVariants(
    rows: Omit<AdminProduct, 'variants'>[],
  ): Promise<AdminProduct[]> {
    if (rows.length === 0) return [];
    const variants = await this.session.executor
      .select()
      .from(productVariants)
      .where(
        inArray(
          productVariants.productId,
          rows.map(({ id }) => id),
        ),
      )
      .orderBy(asc(productVariants.position));
    const byProduct = Map.groupBy(variants, ({ productId }) => productId);
    return rows.map((row) => ({
      ...row,
      variants: (byProduct.get(row.id) ?? []).map(
        ({ sku, name, priceVnd, packSize, appearance }) => ({
          sku,
          name,
          priceVnd,
          packSize,
          appearance,
        }),
      ),
    }));
  }
}
