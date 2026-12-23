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
        .find(({ slug }) => slug === 'moc-nau')
        ?.variants.map(({ sku, packSize }) => [sku, packSize]),
    ).toEqual([
      ['MOCNAU-35', 35],
      ['MOCNAU-70', 70],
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

  it.each(['suong', 'SƯƠNG', 'Sương'])(
    'finds "Sương 65" when searching for "%s"',
    async (q) => {
      const page = await list({ q });
      expect(page.items.map((item) => item.slug)).toContain('suong-65');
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
      'may-65-lite',
      'ga-xep-tkl',
      'suong-65',
    ]);
  });

  it('shows the lowest variant price and says when prices differ', async () => {
    const { items } = await list({ kind: 'keyboard-kit', pageSize: 48 });
    const find = (slug: string) => items.find((item) => item.slug === slug);

    expect(find('suong-65')).toMatchObject({
      priceFromVnd: 2_790_000,
      hasPriceRange: true,
    });
    expect(find('may-65-lite')).toMatchObject({
      priceFromVnd: 1_390_000,
      hasPriceRange: false,
    });
  });

  it('keeps offering the other brands when one is selected', async () => {
    const page = await list({ kind: 'switch', brand: 'Nhịp' });

    expect(page.items.every((item) => item.brand === 'Nhịp')).toBe(true);
    expect(page.brands).toEqual([
      { name: 'Nhịp', count: 4 },
      { name: 'Thợ Phím', count: 2 },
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
      .get('/products/suong-65')
      .expect(200);
    const product = productDetailSchema.parse(response.body);

    expect(product.variants.map((variant) => variant.sku)).toEqual([
      'SUONG65-NAVY',
      'SUONG65-SILVER',
      'SUONG65-CORAL',
    ]);
  });

  it('hides products that are not published', async () => {
    await db.execute(
      sql`update products set status = 'archived' where slug = 'im-lang'`,
    );

    await request(app.getHttpServer()).get('/products/im-lang').expect(404);
    expect((await list({ q: 'im lang' })).total).toBe(0);
    const parts = await request(app.getHttpServer()).get('/parts').expect(200);
    expect(partListSchema.parse(parts.body)).not.toContainEqual(
      expect.objectContaining({ slug: 'im-lang' }),
    );

    await db.execute(
      sql`update products set status = 'published' where slug = 'im-lang'`,
    );
  });

  it('answers 404 for an unknown product', async () => {
    await request(app.getHttpServer()).get('/products/khong-co').expect(404);
  });

  it('can be seeded again without duplicates or lost edits', async () => {
    await db.execute(
      sql`update products set name = 'Im Lặng 2' where slug = 'im-lang'`,
    );

    await seed(db);

    expect((await list()).total).toBe(seedProducts.length);
    expect((await list({ q: 'im lang 2' })).total).toBe(1);
  });
});
