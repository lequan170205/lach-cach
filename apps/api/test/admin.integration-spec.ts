import {
  adminProductSchema,
  auditPageSchema,
  lowStockSchema,
  orderPageSchema,
  orderSchema,
  salesReportSchema,
  type AdminProduct,
  type Order,
} from '@shop/contracts';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { auditEntries } from '../src/modules/audit/infrastructure/audit.schema.js';
import { StaffAccounts } from '../src/modules/identity/application/ports.js';
import { logInAttempts } from '../src/modules/identity/infrastructure/identity.schema.js';
import { stockItems } from '../src/modules/inventory/infrastructure/inventory.schema.js';
import { ExpireOrders } from '../src/modules/ordering/application/expire-orders.js';
import { OrderOverview } from '../src/modules/ordering/application/order-overview.js';
import { PayableOrders } from '../src/modules/ordering/application/payable-orders.js';
import { orders } from '../src/modules/ordering/infrastructure/ordering.schema.js';
import { startTestApp, TEST_PASSWORD, type TestApp } from './test-app.js';

const SKU = 'BOXNAVY-35';

const statusesOf = (responses: { status: number }[]) =>
  responses.map(({ status }) => status).sort((a, b) => a - b);

describe('Admin', () => {
  let testApp: TestApp;
  let app: TestApp['app'];
  let db: TestApp['db'];
  let staff: Record<string, string>;
  let admin: Record<string, string>;

  beforeAll(async () => {
    testApp = await startTestApp();
    ({ app, db } = testApp);
    staff = await testApp.logInAs('staff');
    admin = await testApp.logInAs('admin');
  });

  beforeEach(async () => {
    await db.delete(orders);
    await db.delete(logInAttempts);
    await db
      .update(stockItems)
      .set({ available: 10 })
      .where(eq(stockItems.sku, SKU));
  });

  afterAll(() => app?.close());

  const http = () => request(app.getHttpServer());

  const stockOf = async (sku: string) => {
    const [row] = await db
      .select()
      .from(stockItems)
      .where(eq(stockItems.sku, sku));
    return row?.available;
  };

  /** Two boxes: 380,000 with shipping. */
  const place = async (
    paymentMethod: 'cod' | 'bank-transfer' = 'cod',
    contact: object = {},
  ): Promise<Order> => {
    const response = await http()
      .post('/orders')
      .set('Idempotency-Key', crypto.randomUUID())
      .send({
        lines: [{ sku: SKU, quantity: 2 }],
        contact: {
          recipient: 'An Nguyen',
          phone: '0912345678',
          address: '12 Le Loi, District 1, Ho Chi Minh City',
          ...contact,
        },
        paymentMethod,
        expectedTotalVnd: 1_010_000,
      })
      .expect(201);
    return orderSchema.parse(response.body);
  };

  const step = (order: Order, name: string, who = staff) =>
    http().post(`/admin/orders/${order.id}/${name}`).set(who);

  const auditOf = async (subject: string) => {
    const response = await http()
      .get('/admin/audit')
      .query({ subject })
      .set(admin)
      .expect(200);
    return auditPageSchema.parse(response.body).items;
  };

  describe('who gets in', () => {
    /** Asks the router itself, so a new route cannot be forgotten here. */
    const adminRoutes = () => {
      const { router } = app.getHttpAdapter().getInstance() as {
        router: {
          stack: {
            route?: { path: string; methods: Record<string, boolean> };
          }[];
        };
      };
      return router.stack.flatMap(({ route }) =>
        route?.path.startsWith('/admin')
          ? Object.keys(route.methods).map((method) => ({
              method: method.toUpperCase(),
              path: route.path.replace(':id', crypto.randomUUID()),
            }))
          : [],
      );
    };
    const isLogIn = ({ method, path }: { method: string; path: string }) =>
      method === 'POST' && path === '/admin/session';

    const call = async (
      { method, path }: { method: string; path: string },
      headers: Record<string, string> = {},
    ) => {
      return fetch(new URL(path, await app.getUrl()), { method, headers });
    };

    it('asks for a login on every admin route', async () => {
      const routes = adminRoutes().filter((route) => !isLogIn(route));
      expect(routes.length).toBeGreaterThan(12);

      for (const route of routes) {
        const { status } = await call(route);
        expect(`${route.method} ${route.path} ${status}`).toMatch(/ 401$/);
      }
    });

    it('keeps staff away from what only an admin may do', async () => {
      const id = crypto.randomUUID();
      const adminOnly = [
        { method: 'GET', path: '/admin/sales' },
        { method: 'GET', path: '/admin/audit' },
        { method: 'POST', path: '/admin/products' },
        { method: 'PUT', path: `/admin/products/${id}` },
        { method: 'POST', path: `/admin/orders/${id}/refund` },
      ];
      for (const route of adminOnly) {
        const { status } = await call(route, staff);
        expect(`${route.method} ${route.path} ${status}`).toMatch(/ 403$/);
      }
    });

    const logIn = (email: string, password: string) =>
      http().post('/admin/session').send({ email, password });

    it('answers a wrong password and an unknown email alike', async () => {
      const wrong = await logIn('admin@example.com', 'nope').expect(401);
      const unknown = await logIn('nobody@example.com', 'nope').expect(401);
      expect(wrong.body).toEqual(unknown.body);
    });

    it('ends the session on logout', async () => {
      const session = await testApp.logInAs('staff');
      await http().get('/admin/session').set(session).expect(200);
      await http().delete('/admin/session').set(session).expect(204);
      await http().get('/admin/session').set(session).expect(401);
    });

    it('stops guessing after 10 attempts, even simultaneous ones', async () => {
      const responses = await Promise.all(
        Array.from({ length: 15 }, () => logIn('admin@example.com', 'guess')),
      );
      const tried = responses.filter(({ status }) => status === 401);
      expect(tried.length).toBeLessThanOrEqual(10);

      // Not even the right password helps now, or guessing would still pay off.
      await logIn('admin@example.com', TEST_PASSWORD).expect(429);
      await logIn('staff@example.com', TEST_PASSWORD).expect(201);
    });

    it('locks out a disabled account at once', async () => {
      const accounts = app.get(StaffAccounts);
      const { passwordHash } =
        (await accounts.findByEmail('staff@example.com'))!;
      await accounts.add({
        id: crypto.randomUUID(),
        email: 'leaver@example.com',
        name: 'Leaver',
        role: 'admin',
        passwordHash,
      });
      const { body } = await logIn('leaver@example.com', TEST_PASSWORD);
      const session = { Authorization: `Bearer ${body.token}` };
      await http().get('/admin/orders').set(session).expect(200);

      await accounts.disable('leaver@example.com');

      await http().get('/admin/orders').set(session).expect(401);
      await logIn('leaver@example.com', TEST_PASSWORD).expect(401);
    });
  });

  describe('orders', () => {
    it('are shipped, delivered and logged under the right name', async () => {
      const order = await place();
      await step(order, 'ship').expect(200);
      const response = await step(order, 'deliver', admin).expect(200);

      expect(response.body.status).toBe('delivered');
      expect(await auditOf(order.code)).toMatchObject([
        { action: 'order.delivered', staffName: 'Test admin' },
        { action: 'order.shipped', staffName: 'Test staff' },
      ]);
    });

    it('are shipped once when several people click at once', async () => {
      const order = await place();
      const responses = await Promise.all(
        Array.from({ length: 5 }, () => step(order, 'ship')),
      );

      expect(statusesOf(responses)).toEqual([200, 409, 409, 409, 409]);
      expect(await auditOf(order.code)).toHaveLength(1);
    });

    it('are either shipped or cancelled when both happen at once', async () => {
      for (let round = 0; round < 5; round += 1) {
        const order = await place();
        const before = (await stockOf(SKU))!;
        const [shipped, cancelled] = await Promise.all([
          step(order, 'ship'),
          http().post(`/orders/${order.id}/cancel`),
        ]);

        expect(statusesOf([shipped, cancelled])).toEqual([200, 409]);
        const returned = cancelled.status === 200 ? 2 : 0;
        expect(await stockOf(SKU)).toBe(before + returned);
      }
    });

    it('go back on sale when nobody takes the parcel', async () => {
      const order = await place();
      await step(order, 'ship').expect(200);
      expect(await stockOf(SKU)).toBe(8);

      await step(order, 'take-back').expect(200);
      expect(await stockOf(SKU)).toBe(10);
      await step(order, 'take-back').expect(409);
      expect(await stockOf(SKU)).toBe(10);
    });

    it('are refunded once, however many admins do it', async () => {
      const order = await place('bank-transfer');
      const reference = order.code.replace('-', '');
      await app.get(PayableOrders).receive(reference, 1_010_000);
      await step(order, 'cancel').expect(200);

      const list = () =>
        http().get('/admin/orders').query({ refund: 'due' }).set(staff);
      expect((await list()).body.items).toMatchObject([
        { code: order.code, refundDueVnd: 1_010_000 },
      ]);

      const refund = () =>
        step(order, 'refund', admin).send({
          amountVnd: 1_010_000,
          reference: 'FT26357001',
        });
      const responses = await Promise.all([refund(), refund(), refund()]);

      expect(statusesOf(responses)).toEqual([200, 409, 409]);
      expect((await list()).body.items).toEqual([]);
      const [entry] = await auditOf(order.code);
      expect(entry).toMatchObject({
        action: 'order.refunded',
        details: { amountVnd: 1_010_000, reference: 'FT26357001' },
      });
    });

    it('are found by code, phone or name without accents', async () => {
      const order = await place('cod', {
        recipient: 'Buoi Tran',
        phone: '0987 654 321',
      });
      await place();

      const { code } = order;
      for (const q of [code, code.slice(3).toLowerCase(), '7654', 'buoi']) {
        const response = await http()
          .get('/admin/orders')
          .query({ q })
          .set(staff)
          .expect(200);
        const { items } = orderPageSchema.parse(response.body);
        expect(items.map((item) => item.code)).toEqual([code]);
      }
    });

    it('are paged without gaps while new ones come in', async () => {
      const placedAt = new Date();
      const codes: string[] = [];
      for (let i = 0; i < 25; i += 1) {
        await db
          .update(stockItems)
          .set({ available: 10 })
          .where(eq(stockItems.sku, SKU));
        const phone = `0987${String(i).padStart(6, '0')}`;
        codes.push((await place('cod', { phone })).code);
      }
      // All at the same moment: only the id tells them apart.
      await db.update(orders).set({ placedAt });

      const page = async (after?: string) => {
        const response = await http()
          .get('/admin/orders')
          .query(after ? { after } : {})
          .set(staff)
          .expect(200);
        return orderPageSchema.parse(response.body);
      };
      const first = await page();
      await place();
      const second = await page(first.next!);

      const seen = [...first.items, ...second.items].map(({ code }) => code);
      expect(seen).toHaveLength(25);
      expect(seen.sort()).toEqual(codes.sort());
      expect(second.next).toBeNull();
    });
  });

  describe('stock', () => {
    const adjust = (body: object) =>
      http().post('/admin/stock/adjustments').set(staff).send(body);

    it('changes by a difference, so no sale in between is lost', async () => {
      await Promise.all([
        ...Array.from({ length: 5 }, () =>
          adjust({ sku: SKU, change: 4, reason: 'delivery' }).expect(200),
        ),
        place(),
        place(),
        place(),
      ]);
      expect(await stockOf(SKU)).toBe(10 + 5 * 4 - 3 * 2);
    });

    it('never goes below zero, and logs only what happened', async () => {
      const before = (await auditOf(SKU)).length;
      const response = await adjust({
        sku: SKU,
        change: -11,
        reason: 'damaged',
      }).expect(409);
      expect(response.body.details.items).toEqual([
        { sku: SKU, available: 10 },
      ]);

      await adjust({ sku: SKU, change: -10, reason: 'damaged' }).expect(200);
      expect(await stockOf(SKU)).toBe(0);
      expect(await auditOf(SKU)).toHaveLength(before + 1);
    });

    it('refuses a SKU that no product has', async () => {
      await adjust({ sku: 'GHOST', change: 1, reason: 'recount' }).expect(404);
    });

    it('lists what is nearly gone, the scarcest first', async () => {
      await adjust({ sku: SKU, change: -9, reason: 'recount' }).expect(200);
      const response = await http()
        .get('/admin/stock/low')
        .set(staff)
        .expect(200);
      const { items } = lowStockSchema.parse(response.body);

      const units = items.map(({ available }) => available);
      expect(units).toEqual([...units].sort((a, b) => a - b));
      expect(items).toContainEqual({
        sku: SKU,
        productName: 'Kailh BOX Navy',
        variantName: 'Box of 35',
        available: 1,
      });
    });
  });

  describe('products', () => {
    const colours = { base: '#112233', accent: '#ff0000', detail: '#eeeeee' };
    const input = (slug: string, change: object = {}) => ({
      slug,
      name: 'Test Beat',
      brand: 'Kailh',
      description: 'A switch for testing.',
      specs: {
        kind: 'switch',
        feel: 'linear',
        pins: 5,
        actuationGrams: 45,
        travelMm: 3.8,
        silent: false,
      },
      status: 'published',
      variants: [
        {
          sku: slug.toUpperCase(),
          name: 'Box of 35',
          priceVnd: 100_000,
          packSize: 35,
          appearance: colours,
        },
      ],
      ...change,
    });
    const create = async (slug: string, change?: object) => {
      const response = await http()
        .post('/admin/products')
        .set(admin)
        .send(input(slug, change))
        .expect(201);
      return adminProductSchema.parse(response.body);
    };
    const update = (product: AdminProduct, change: object) => {
      const { id, ...body } = { ...product, ...change };
      return http().put(`/admin/products/${id}`).set(admin).send(body);
    };

    it('go on sale and can be ordered once there is stock', async () => {
      const product = await create('ban-moi');
      await http().get('/products/ban-moi').expect(200);

      await http()
        .post('/admin/stock/adjustments')
        .set(staff)
        .send({ sku: 'BAN-MOI', change: 7, reason: 'delivery' })
        .expect(200);
      const { body } = await http().get('/stock').query({ skus: 'BAN-MOI' });
      expect(body).toEqual({ 'BAN-MOI': 7 });
      expect(await auditOf(product.slug)).toMatchObject([
        { action: 'product.created' },
      ]);
    });

    it('stay hidden from customers while they are drafts', async () => {
      const draft = await create('a-draft', { status: 'draft' });
      await http().get('/products/a-draft').expect(404);

      await update(draft, { status: 'published' }).expect(200);
      await http().get('/products/a-draft').expect(200);
    });

    it('keep the edit of whoever saved first', async () => {
      const product = await create('edited-twice');
      const price = (priceVnd: number) => ({
        variants: [{ ...product.variants[0]!, priceVnd }],
      });

      const responses = await Promise.all([
        update(product, price(110_000)),
        update(product, price(120_000)),
      ]);

      expect(statusesOf(responses)).toEqual([200, 409]);
      const winner = responses.find(({ status }) => status === 200)!.body;
      const { body } = await http()
        .get(`/admin/products/${product.id}`)
        .set(staff);
      expect(body).toEqual(winner);
      expect(body.version).toBe(2);
    });

    it('log the old and the new price', async () => {
      const product = await create('new-price');
      const variants = [{ ...product.variants[0]!, priceVnd: 90_000 }];
      await update(product, { variants }).expect(200);

      const [entry] = await auditOf('new-price');
      expect(entry?.details).toEqual({
        changes: [
          { field: 'price', sku: 'NEW-PRICE', from: 100_000, to: 90_000 },
        ],
      });
    });

    it('log nothing when nothing changed', async () => {
      const product = await create('unchanged');
      const { body } = await update(product, {}).expect(200);
      expect(body.version).toBe(1);
      expect(await auditOf('unchanged')).toHaveLength(1);
    });

    it('cannot take the address or the SKU of another product', async () => {
      const taken = await http()
        .post('/admin/products')
        .set(admin)
        .send(input('kailh-box-navy'))
        .expect(409);
      expect(taken.body.code).toBe('SLUG_TAKEN');

      const [variant] = input('taken-sku').variants;
      const response = await http()
        .post('/admin/products')
        .set(admin)
        .send(input('taken-sku', { variants: [{ ...variant, sku: SKU }] }))
        .expect(409);
      expect(response.body).toMatchObject({
        code: 'SKU_TAKEN',
        details: { sku: SKU },
      });
      // The product row must not be left behind without its variant.
      await create('taken-sku');
    });

    it('accept nothing but plain colours', async () => {
      const [variant] = input('mau-la').variants;
      const appearance = { ...colours, base: 'url(https://example.com/x)' };
      await http()
        .post('/admin/products')
        .set(admin)
        .send(input('mau-la', { variants: [{ ...variant, appearance }] }))
        .expect(400);
    });

    it('are found by SKU', async () => {
      const { body } = await http()
        .get('/admin/products')
        .query({ q: 'boxnavy-3' })
        .set(staff)
        .expect(200);
      expect(body.items).toMatchObject([{ slug: 'kailh-box-navy' }]);
    });
  });

  describe('sales', () => {
    // 01:00 on 23 December in Vietnam, still the 22nd in UTC.
    const now = new Date('2026-12-22T18:00:00Z');
    const report = async () =>
      salesReportSchema.parse(
        await app.get(OrderOverview).sales({ days: 7 }, now),
      );
    const placeAt = async (iso: string) => {
      const order = await place();
      await db
        .update(orders)
        .set({ placedAt: new Date(iso) })
        .where(eq(orders.id, order.id));
      return order;
    };

    it('count a day from midnight to midnight in Vietnam', async () => {
      await placeAt('2026-12-22T16:59:59Z'); // 23:59:59 on the 22nd
      await placeAt('2026-12-22T17:00:00Z'); // 00:00:00 on the 23rd

      const { days, total } = await report();
      expect(days).toHaveLength(7);
      expect(days.slice(-2)).toEqual([
        { date: '2026-12-22', revenueVnd: 1_010_000, orders: 1 },
        { date: '2026-12-23', revenueVnd: 1_010_000, orders: 1 },
      ]);
      expect(total).toEqual({ revenueVnd: 2_020_000, orders: 2 });
    });

    it('compare with the days just before', async () => {
      await placeAt('2026-12-16T17:00:00Z'); // the first day of the period
      await placeAt('2026-12-16T16:59:59Z'); // the last day before it
      await placeAt('2026-12-09T17:00:00Z'); // the first day before it
      await placeAt('2026-12-09T16:59:59Z'); // too long ago

      const { total, previous } = await report();
      expect(total.orders).toBe(1);
      expect(previous.orders).toBe(2);
    });

    it('leave out what was cancelled, returned, unpaid or expired', async () => {
      const at = '2026-12-22T05:00:00Z';
      const cancelled = await placeAt(at);
      await step(cancelled, 'cancel').expect(200);
      const returned = await placeAt(at);
      await step(returned, 'ship').expect(200);
      await step(returned, 'take-back').expect(200);
      await place('bank-transfer');
      await place('bank-transfer');
      await db
        .update(orders)
        .set({ placedAt: new Date(at) })
        .where(eq(orders.paymentMethod, 'bank-transfer'));
      const delivered = await placeAt(at);
      await step(delivered, 'ship').expect(200);
      await step(delivered, 'deliver').expect(200);
      await app.get(ExpireOrders).execute(new Date(Date.now() + 16 * 60_000));

      const { total, topProducts } = await report();
      expect(total).toEqual({ revenueVnd: 1_010_000, orders: 1 });
      expect(topProducts).toEqual([
        { name: 'Kailh BOX Navy', units: 2, revenueVnd: 980_000 },
      ]);
    });
  });

  it('keeps an audit log that nobody can rewrite', async () => {
    const order = await place();
    await step(order, 'ship').expect(200);

    const refused = {
      cause: expect.objectContaining({
        message: 'The audit log can only be added to',
      }),
    };
    await expect(db.delete(auditEntries)).rejects.toMatchObject(refused);
    await expect(
      db.update(auditEntries).set({ staffName: 'Someone else' }),
    ).rejects.toMatchObject(refused);
    await expect(db.execute(sql`truncate audit_entries`)).rejects.toMatchObject(
      refused,
    );
  });
});
