import {
  partListSchema,
  productDetailSchema,
  productListSchema,
} from '@shop/contracts';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { seedProducts } from '../src/database/seed/products.js';
import { seed } from '../src/database/seed/seed.js';
import { startTestApp, type TestApp } from './test-app.js';

/** Work is not listed among the products. */
const onShelves = seedProducts.filter(({ specs }) => specs.kind !== 'service');

describe('Catalog API', () => {
  let app: TestApp['app'];
  let db: TestApp['db'];

  beforeAll(async () => {
    ({ app, db } = await startTestApp());
  });

  afterAll(() => app?.close());

  const list = async (query: Record<string, string | number> = {}) => {
    const response = await request(app.getHttpServer())
      .get('/products')
      .query(query)
      .expect(200);
    return productListSchema.parse(response.body);
  };

  it('lists the newest products first', async () => {
    const page = await list();

    expect(page.total).toBe(onShelves.length);
    expect(page.items).toHaveLength(12);
    expect(page.items[0]?.slug).toBe(onShelves.at(-1)?.slug);
  });

  it('gives the builder every variant on sale, with its pack size', async () => {
    const response = await request(app.getHttpServer())
      .get('/parts')
      .expect(200);
    const parts = partListSchema.parse(response.body);

    expect(parts).toHaveLength(seedProducts.length);
    expect(
      parts
        .find(({ slug }) => slug === 'cherry-mx-brown')
        ?.variants.map(({ sku, packSize }) => [sku, packSize]),
    ).toEqual([
      ['MXBROWN-45', 45],
      ['MXBROWN-110', 110],
    ]);
  });

  it('shows every product exactly once across pages', async () => {
    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) =>
        list({ page, pageSize: 9, sort: 'price-asc' }),
      ),
    );
    const slugs = pages.flatMap((page) => page.items.map((item) => item.slug));

    expect(slugs).toHaveLength(onShelves.length);
    expect(new Set(slugs).size).toBe(onShelves.length);
  });

  it.each(['neo65', 'NEO', 'Néo'])(
    'finds "Neo65" when searching for "%s"',
    async (q) => {
      const page = await list({ q });
      expect(page.items.map((item) => item.slug)).toContain('qwertykeys-neo65');
    },
  );

  it('treats wildcards in a search as plain text', async () => {
    expect((await list({ q: '%' })).total).toBe(0);
    expect((await list({ q: '_' })).total).toBe(0);
  });

  it('combines filters', async () => {
    const page = await list({
      kind: 'keyboard-kit',
      minPrice: 1_000_000,
      maxPrice: 3_000_000,
      sort: 'price-asc',
    });

    expect(page.items.map((item) => item.slug)).toEqual([
      'leobog-hi75',
      'monsgeek-m1-v5',
      'keychron-v1-max',
      'kbdfans-tofu60-redux',
    ]);
  });

  it('shows the lowest variant price and says when prices differ', async () => {
    const { items } = await list({ pageSize: 48 });
    const find = (slug: string) => items.find((item) => item.slug === slug);

    expect(find('cherry-mx-red')).toMatchObject({
      priceFromVnd: 590_000,
      fromPackSize: 45,
      hasPriceRange: true,
    });
    expect(find('qwertykeys-neo65')).toMatchObject({
      priceFromVnd: 3_210_000,
      fromPackSize: 1,
      hasPriceRange: false,
    });
  });

  it('keeps offering the other brands when one is selected', async () => {
    const page = await list({ kind: 'switch', brand: 'Kailh' });

    expect(page.items.every((item) => item.brand === 'Kailh')).toBe(true);
    expect(page.brands).toEqual([
      { name: 'Cherry', count: 4 },
      { name: 'Drop', count: 1 },
      { name: 'Everglide', count: 1 },
      { name: 'Gateron', count: 2 },
      { name: 'Kailh', count: 2 },
      { name: 'LEOBOG', count: 1 },
      { name: 'NovelKeys', count: 1 },
      { name: 'NuPhy', count: 1 },
      { name: 'ZealPC', count: 1 },
    ]);
  });

  it.each([
    { sort: 'cheapest' },
    { page: 0 },
    { pageSize: 1000 },
    { minPrice: 200, maxPrice: 100 },
  ])('rejects the query %o', async (query) => {
    await request(app.getHttpServer())
      .get('/products')
      .query(query)
      .expect(400);
  });

  it('returns one product with its variants in display order', async () => {
    const response = await request(app.getHttpServer())
      .get('/products/qwertykeys-neo65')
      .expect(200);
    const product = productDetailSchema.parse(response.body);

    expect(product.variants.map((variant) => variant.sku)).toEqual([
      'NEO65-NAVY',
      'NEO65-TEAL',
      'NEO65-RETRO',
      'NEO65-BURGUNDY',
    ]);
  });

  it('hides products that are not published', async () => {
    await db.execute(
      sql`update products set status = 'archived' where slug = 'kailh-box-silent-pink'`,
    );

    await request(app.getHttpServer())
      .get('/products/kailh-box-silent-pink')
      .expect(404);
    expect((await list({ q: 'silent pink' })).total).toBe(0);
    const parts = await request(app.getHttpServer()).get('/parts').expect(200);
    expect(partListSchema.parse(parts.body)).not.toContainEqual(
      expect.objectContaining({ slug: 'kailh-box-silent-pink' }),
    );

    await db.execute(
      sql`update products set status = 'published' where slug = 'kailh-box-silent-pink'`,
    );
  });

  it('answers 404 for an unknown product', async () => {
    await request(app.getHttpServer()).get('/products/no-such').expect(404);
  });

  it('can be seeded again without duplicates or lost edits', async () => {
    await db.execute(
      sql`update products set name = 'Silent Pink 2' where slug = 'kailh-box-silent-pink'`,
    );

    await seed(db);

    expect((await list()).total).toBe(onShelves.length);
    expect((await list({ q: 'silent pink 2' })).total).toBe(1);
  });
});
