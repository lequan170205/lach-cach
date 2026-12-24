import {
  MOUNTS,
  type ListProductsQuery,
  type Mount,
  type Part,
  type ProductDetail,
  type ProductList,
} from '@shop/contracts';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  lte,
  ne,
  sql,
  type SQL,
} from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import {
  ProductCatalog,
  type SellableVariant,
} from '../application/product-catalog.js';
import type { Appearance } from '../domain/product.js';
import { correctSpelling } from '../domain/spelling.js';
import { products, productVariants } from './catalog.schema.js';
import { likenessOfName, matchesText, searchable } from './matches-text.js';

const variantColumns = {
  sku: productVariants.sku,
  name: productVariants.name,
  priceVnd: productVariants.priceVnd,
  packSize: productVariants.packSize,
  appearance: productVariants.appearance,
};

/** Every way to put a kit together, as a list in the database. */
const mountsOfProduct = sql`jsonb_build_array(${products.specs} -> 'mount') || coalesce(${products.specs} -> 'otherMounts', '[]')`;

export class DrizzleProductCatalog extends ProductCatalog {
  constructor(private readonly session: DbSession) {
    super();
  }

  async list(query: ListProductsQuery): Promise<ProductList> {
    const pricing = this.pricing();
    const text = query.q && (await this.closestTo(query.q));
    const brand = query.brand ? eq(products.brand, query.brand) : undefined;
    const mount = query.mount
      ? sql`${mountsOfProduct} @> ${JSON.stringify([query.mount])}::jsonb`
      : undefined;
    const filters = and(
      eq(products.status, 'published'),
      // Work is offered where a keyboard is put together, not on the shelves.
      query.kind ? eq(products.kind, query.kind) : ne(products.kind, 'service'),
      text ? matchesText(text) : undefined,
      // Filters on the "from" price, which is the price shown on the card.
      query.minPrice !== undefined
        ? gte(pricing.minPrice, query.minPrice)
        : undefined,
      query.maxPrice !== undefined
        ? lte(pricing.minPrice, query.maxPrice)
        : undefined,
    );

    const orderBy: Record<ListProductsQuery['sort'], SQL> = {
      newest: desc(products.createdAt),
      'price-asc': asc(pricing.minPrice),
      'price-desc': desc(pricing.minPrice),
    };

    const [rows, [totals], brands, mounts] = await Promise.all([
      this.session.executor
        .select({
          slug: products.slug,
          name: products.name,
          brand: products.brand,
          specs: products.specs,
          minPrice: pricing.minPrice,
          maxPrice: pricing.maxPrice,
          fromPackSize: pricing.fromPackSize,
          appearances: pricing.appearances,
        })
        .from(products)
        .innerJoin(pricing, eq(pricing.productId, products.id))
        .where(and(filters, brand, mount))
        .orderBy(
          ...(text && query.sort === 'newest'
            ? [desc(likenessOfName(text))]
            : []),
          orderBy[query.sort],
          // The slug breaks ties, so a product never shows up on two pages.
          asc(products.slug),
        )
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.session.executor
        .select({ total: count() })
        .from(products)
        .innerJoin(pricing, eq(pricing.productId, products.id))
        .where(and(filters, brand, mount)),
      this.session.executor
        .select({ name: products.brand, count: count() })
        .from(products)
        .innerJoin(pricing, eq(pricing.productId, products.id))
        .where(and(filters, mount))
        .groupBy(products.brand)
        .orderBy(sql`lower(${products.brand})`),
      this.session.executor
        .select({ mount: sql<Mount>`mount.name`, count: count() })
        .from(products)
        .innerJoin(pricing, eq(pricing.productId, products.id))
        .innerJoin(
          sql`jsonb_array_elements_text(${mountsOfProduct}) as mount(name)`,
          sql`true`,
        )
        .where(and(filters, brand, eq(products.kind, 'keyboard-kit')))
        .groupBy(sql`mount.name`),
    ]);

    return {
      items: rows.map(({ minPrice, maxPrice, ...item }) => ({
        ...item,
        priceFromVnd: minPrice,
        hasPriceRange: minPrice !== maxPrice,
      })),
      total: totals?.total ?? 0,
      page: query.page,
      pageSize: query.pageSize,
      brands,
      mounts: MOUNTS.flatMap((each) =>
        mounts.filter(({ mount: name }) => name === each),
      ),
    };
  }

  async findBySlug(slug: string): Promise<ProductDetail | null> {
    const rows = await this.session.executor
      .select({
        product: {
          slug: products.slug,
          name: products.name,
          brand: products.brand,
          description: products.description,
          specs: products.specs,
        },
        variant: variantColumns,
      })
      .from(products)
      .innerJoin(productVariants, eq(productVariants.productId, products.id))
      .where(and(eq(products.slug, slug), eq(products.status, 'published')))
      .orderBy(asc(productVariants.position));

    const [first] = rows;
    if (!first) return null;
    return { ...first.product, variants: rows.map((row) => row.variant) };
  }

  async listParts(): Promise<Part[]> {
    const rows = await this.session.executor
      .select({
        product: {
          slug: products.slug,
          name: products.name,
          brand: products.brand,
          specs: products.specs,
        },
        variant: variantColumns,
      })
      .from(products)
      .innerJoin(productVariants, eq(productVariants.productId, products.id))
      .where(eq(products.status, 'published'))
      .orderBy(
        desc(products.createdAt),
        asc(products.slug),
        asc(productVariants.position),
      );

    const bySlug = Map.groupBy(rows, ({ product }) => product.slug);
    return [...bySlug.values()].map((group) => ({
      ...group[0]!.product,
      variants: group.map(({ variant }) => variant),
    }));
  }

  async findVariants(skus: string[]): Promise<Map<string, SellableVariant>> {
    const rows = await this.session.executor
      .select({
        sku: productVariants.sku,
        productSlug: products.slug,
        productName: products.name,
        variantName: productVariants.name,
        priceVnd: productVariants.priceVnd,
        specs: products.specs,
        appearance: productVariants.appearance,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(
        and(
          inArray(productVariants.sku, skus),
          eq(products.status, 'published'),
        ),
      );
    return new Map(rows.map((row) => [row.sku, row]));
  }

  /** Corrects a search only if nothing in the shop has these words. */
  private async closestTo(text: string): Promise<string> {
    const onShelves = and(
      eq(products.status, 'published'),
      ne(products.kind, 'service'),
    );
    const [found] = await this.session.executor
      .select({ slug: products.slug })
      .from(products)
      .where(and(onShelves, matchesText(text)))
      .limit(1);
    if (found) return text;

    const rows = await this.session.executor
      .select({ text: searchable })
      .from(products)
      .where(onShelves);
    const words = rows.flatMap((row) => row.text.split(/[^\p{L}\p{N}]+/u));
    return correctSpelling(text, new Set(words));
  }

  /** One row per product: its price range and colours, in display order. */
  private pricing() {
    return this.session.executor
      .select({
        productId: productVariants.productId,
        minPrice: sql<number>`min(${productVariants.priceVnd})`.as('min_price'),
        maxPrice: sql<number>`max(${productVariants.priceVnd})`.as('max_price'),
        fromPackSize:
          sql<number>`(array_agg(${productVariants.packSize} order by ${productVariants.priceVnd}))[1]`.as(
            'from_pack_size',
          ),
        appearances: sql<
          Appearance[]
        >`jsonb_agg(${productVariants.appearance} order by ${productVariants.position})`.as(
          'appearances',
        ),
      })
      .from(productVariants)
      .groupBy(productVariants.productId)
      .as('pricing');
  }
}
