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

    expect(page.total).toBe(seedProducts.length);
    expect(page.items).toHaveLength(12);
    expect(page.items[0]?.slug).toBe(seedProducts.at(-1)?.slug);
  });

  it('gives the builder every variant on sale, with its pack size', async () => {
    const response = await request(app.getHttpServer())
      .get('/parts')
      .expect(200);
    const parts = partListSchema.parse(response.body);

    expect(parts).toHaveLength(seedProducts.length);
    expect(
      parts
        .find(({ slug }) => slug === 'timber-brown')
        ?.variants.map(({ sku, packSize }) => [sku, packSize]),
    ).toEqual([
      ['TIMBERBROWN-35', 35],
      ['TIMBERBROWN-70', 70],
    ]);
  });

  it('shows every product exactly once across pages', async () => {
    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) =>
        list({ page, pageSize: 5, sort: 'price-asc' }),
      ),
    );
    const slugs = pages.flatMap((page) => page.items.map((item) => item.slug));

    expect(slugs).toHaveLength(seedProducts.length);
    expect(new Set(slugs).size).toBe(seedProducts.length);
  });

  it.each(['mist', 'MIST', 'Míst'])(
    'finds "Mist 65" when searching for "%s"',
    async (q) => {
      const page = await list({ q });
      expect(page.items.map((item) => item.slug)).toContain('mist-65');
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
      'cloud-65-lite',
      'whistle-stop-tkl',
      'mist-65',
    ]);
  });

  it('shows the lowest variant price and says when prices differ', async () => {
    const { items } = await list({ kind: 'keyboard-kit', pageSize: 48 });
    const find = (slug: string) => items.find((item) => item.slug === slug);

    expect(find('mist-65')).toMatchObject({
      priceFromVnd: 2_790_000,
      hasPriceRange: true,
    });
    expect(find('cloud-65-lite')).toMatchObject({
      priceFromVnd: 1_390_000,
      hasPriceRange: false,
    });
  });

  it('keeps offering the other brands when one is selected', async () => {
    const page = await list({ kind: 'switch', brand: 'Tempo' });

    expect(page.items.every((item) => item.brand === 'Tempo')).toBe(true);
    expect(page.brands).toEqual([
      { name: 'Keysmith', count: 2 },
      { name: 'Tempo', count: 4 },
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
      .get('/products/mist-65')
      .expect(200);
    const product = productDetailSchema.parse(response.body);

    expect(product.variants.map((variant) => variant.sku)).toEqual([
      'MIST65-NAVY',
      'MIST65-SILVER',
      'MIST65-CORAL',
    ]);
  });

  it('hides products that are not published', async () => {
    await db.execute(
      sql`update products set status = 'archived' where slug = 'hush'`,
    );

    await request(app.getHttpServer()).get('/products/hush').expect(404);
    expect((await list({ q: 'hush' })).total).toBe(0);
    const parts = await request(app.getHttpServer()).get('/parts').expect(200);
    expect(partListSchema.parse(parts.body)).not.toContainEqual(
      expect.objectContaining({ slug: 'hush' }),
    );

    await db.execute(
      sql`update products set status = 'published' where slug = 'hush'`,
    );
  });

  it('answers 404 for an unknown product', async () => {
    await request(app.getHttpServer()).get('/products/no-such').expect(404);
  });

  it('can be seeded again without duplicates or lost edits', async () => {
    await db.execute(
      sql`update products set name = 'Hush 2' where slug = 'hush'`,
    );

    await seed(db);

    expect((await list()).total).toBe(seedProducts.length);
    expect((await list({ q: 'hush 2' })).total).toBe(1);
  });
});
