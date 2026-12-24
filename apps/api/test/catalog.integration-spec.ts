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
    const pageSize = 9;
    const pages = await Promise.all(
      Array.from({ length: Math.ceil(onShelves.length / pageSize) }, (_, i) =>
        list({ page: i + 1, pageSize, sort: 'price-asc' }),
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

  it.each([
    ['cherry red', 'cherry-mx-red'],
    ['Gateron yellow', 'gateron-milky-yellow-pro'],
    ['red MX', 'cherry-mx-red'],
    ['75% gasket', 'rainy-75'],
    ['linear switches', 'cherry-mx-red'],
    ['silent', 'gateron-aliaz'],
    ['chery', 'cherry-mx-red'],
    ['gaetron yelow', 'gateron-milky-yellow-pro'],
  ])('finds what "%s" asks for', async (q, slug) => {
    const { items } = await list({ q, pageSize: 48 });
    expect(items.map((item) => item.slug)).toContain(slug);
  });

  it('puts what is called like the search first', async () => {
    const { items, total } = await list({ q: 'cherry', pageSize: 48 });
    const isCherry = items.map(({ name, brand }) =>
      `${name} ${brand}`.includes('Cherry'),
    );
    expect(isCherry.lastIndexOf(true)).toBeLessThan(isCherry.indexOf(false));
    expect(total).toBeGreaterThan(isCherry.filter(Boolean).length);
  });

  it('finds nothing for words that nobody uses here', async () => {
    for (const q of ['zebra', 'razer', 'coffee machine', '?!', 'cherry zzz']) {
      expect((await list({ q })).total, q).toBe(0);
    }
  });

  it('combines filters', async () => {
    const page = await list({
      kind: 'keyboard-kit',
      minPrice: 1_000_000,
      maxPrice: 3_000_000,
      sort: 'price-asc',
      pageSize: 48,
    });

    const wanted = onShelves
      .filter(({ specs }) => specs.kind === 'keyboard-kit')
      .map(({ slug, variants }) => ({
        slug,
        price: Math.min(...variants.map(([, , priceVnd]) => priceVnd)),
      }))
      .filter(({ price }) => price >= 1_000_000 && price <= 3_000_000);
    expect(wanted.length).toBeGreaterThan(3);
    expect(page.items.map(({ slug }) => slug).toSorted()).toEqual(
      wanted.map(({ slug }) => slug).toSorted(),
    );
    const prices = page.items.map(({ priceFromVnd }) => priceFromVnd);
    expect(prices).toEqual(prices.toSorted((a, b) => a - b));
  });

  it('shows the lowest variant price and says when prices differ', async () => {
    const find = async (q: string) => (await list({ q })).items[0];

    expect(await find('Cherry MX Red')).toMatchObject({
      slug: 'cherry-mx-red',
      priceFromVnd: 590_000,
      fromPackSize: 45,
      hasPriceRange: true,
    });
    expect(await find('Neo65')).toMatchObject({
      slug: 'qwertykeys-neo65',
      priceFromVnd: 3_210_000,
      fromPackSize: 1,
      hasPriceRange: false,
    });
  });

  it('keeps offering the other brands when one is selected', async () => {
    const page = await list({ kind: 'switch', brand: 'Kailh' });

    expect(page.items.every((item) => item.brand === 'Kailh')).toBe(true);
    const counts = new Map<string, number>();
    for (const { brand, specs } of onShelves) {
      if (specs.kind === 'switch') {
        counts.set(brand, (counts.get(brand) ?? 0) + 1);
      }
    }
    expect(counts.size).toBeGreaterThan(5);
    expect(
      Object.fromEntries(page.brands.map((b) => [b.name, b.count])),
    ).toEqual(Object.fromEntries(counts));
    const names = page.brands.map(({ name }) => name.toLowerCase());
    expect(names).toEqual(names.toSorted());
  });

  it('finds kits by any mount they can have', async () => {
    const page = await list({ mount: 'top', pageSize: 48 });
    const mounts = page.items.map(({ specs }) =>
      specs.kind === 'keyboard-kit'
        ? [specs.mount, ...(specs.otherMounts ?? [])]
        : [],
    );
    expect(mounts.length).toBeGreaterThan(3);
    expect(mounts.every((each) => each.includes('top'))).toBe(true);
    // Some come that way, and others can be changed to it.
    expect(new Set(mounts.map(([own]) => own)).size).toBeGreaterThan(1);

    // The other mounts stay on offer, with the numbers of all kits.
    expect(page.mounts).toEqual((await list()).mounts);
    expect(page.mounts.find(({ mount }) => mount === 'top')?.count).toBe(
      mounts.length,
    );
    expect(page.brands.reduce((sum, { count }) => sum + count, 0)).toBe(
      mounts.length,
    );
  });

  it.each([
    { sort: 'cheapest' },
    { mount: 'glue' },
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
