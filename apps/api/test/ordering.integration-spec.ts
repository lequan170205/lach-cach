import {
  cartQuoteSchema,
  orderSchema,
  type CartLine,
  type Order,
} from '@shop/contracts';
import { count, eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { stockItems } from '../src/modules/inventory/infrastructure/inventory.schema.js';
import { orders } from '../src/modules/ordering/infrastructure/ordering.schema.js';
import { startTestApp, type TestApp } from './test-app.js';

const contact = {
  recipient: 'An Nguyen',
  phone: '0912345678',
  address: '12 Le Loi, District 1, Ho Chi Minh City',
};

/** Different people have different phone numbers. */
const buyer = (index: number) => ({
  contact: {
    ...contact,
    phone: `0987${String(index).padStart(6, '0')}`,
  },
});

describe('Ordering API', () => {
  let app: TestApp['app'];
  let db: TestApp['db'];

  beforeAll(async () => {
    ({ app, db } = await startTestApp());
  });

  beforeEach(async () => {
    await db.delete(orders);
  });

  afterAll(() => app?.close());

  const http = () => request(app.getHttpServer());

  const setStock = (sku: string, available: number) =>
    db.update(stockItems).set({ available }).where(eq(stockItems.sku, sku));

  const stockOf = async (sku: string) => {
    const [row] = await db
      .select()
      .from(stockItems)
      .where(eq(stockItems.sku, sku));
    return row?.available;
  };

  const orderCount = async () => {
    const [row] = await db.select({ total: count() }).from(orders);
    return row?.total;
  };

  const place = (
    lines: CartLine[],
    expectedTotalVnd: number,
    {
      key = crypto.randomUUID(),
      ...overrides
    }: { key?: string; contact?: object } = {},
  ) =>
    http()
      .post('/orders')
      .set('Idempotency-Key', key)
      .send({
        lines,
        contact,
        paymentMethod: 'cod',
        expectedTotalVnd,
        ...overrides,
      });

  const placed = async (...args: Parameters<typeof place>): Promise<Order> => {
    const response = await place(...args).expect(201);
    return orderSchema.parse(response.body);
  };

  describe('quoting a cart', () => {
    const quote = async (lines: CartLine[]) => {
      const response = await http()
        .post('/cart/quote')
        .send({ lines })
        .expect(200);
      return cartQuoteSchema.parse(response.body);
    };

    it('prices the cart and reports stock without taking any', async () => {
      await setStock('BOXNAVY-35', 5);

      const result = await quote([
        { sku: 'BOXNAVY-35', quantity: 2 },
        { sku: 'NO-SUCH', quantity: 1 },
      ]);

      expect(result).toMatchObject({
        lines: [{ sku: 'BOXNAVY-35', lineTotalVnd: 980_000, available: 5 }],
        discontinued: ['NO-SUCH'],
        subtotalVnd: 980_000,
        shippingVnd: 30_000,
        totalVnd: 1_010_000,
      });
      expect(await stockOf('BOXNAVY-35')).toBe(5);
    });

    it.each([
      { lines: [] },
      { lines: [{ sku: 'BOXNAVY-35', quantity: 0 }] },
      { lines: [{ sku: 'BOXNAVY-35', quantity: 13 }] },
      {
        lines: [
          { sku: 'BOXNAVY-35', quantity: 1 },
          { sku: 'BOXNAVY-35', quantity: 1 },
        ],
      },
    ])('rejects %o', async (body) => {
      await http().post('/cart/quote').send(body).expect(400);
    });
  });

  describe('placing an order', () => {
    it('stores the order and takes the stock', async () => {
      await setStock('BOXNAVY-35', 5);

      const order = await placed(
        [{ sku: 'BOXNAVY-35', quantity: 2 }],
        1_010_000,
        {
          contact: { ...contact, phone: '+84 912 345 678' },
        },
      );

      expect(order).toMatchObject({
        status: 'placed',
        totalVnd: 1_010_000,
        contact: { phone: '0912345678', note: '' },
      });
      expect(order.code).toMatch(/^LC-[0-9A-Z]{8}$/);
      expect(await stockOf('BOXNAVY-35')).toBe(3);

      const stored = await http().get(`/orders/${order.id}`).expect(200);
      expect(stored.body).toEqual(order);
    });

    it('keeps the price paid when the product price changes later', async () => {
      await setStock('BOXNAVY-35', 5);
      const order = await placed([{ sku: 'BOXNAVY-35', quantity: 1 }], 520_000);

      await db.execute(
        sql`update product_variants set price_vnd = 999000 where sku = 'BOXNAVY-35'`,
      );
      const stored = await http().get(`/orders/${order.id}`).expect(200);
      await db.execute(
        sql`update product_variants set price_vnd = 490000 where sku = 'BOXNAVY-35'`,
      );

      expect(stored.body.totalVnd).toBe(520_000);
    });

    it('refuses a total the buyer did not see', async () => {
      const response = await place(
        [{ sku: 'BOXNAVY-35', quantity: 1 }],
        1_000,
      ).expect(409);

      expect(response.body).toMatchObject({
        code: 'TOTAL_CHANGED',
        details: { totalVnd: 520_000 },
      });
    });

    it('takes nothing when one of the lines is short', async () => {
      await setStock('BOXNAVY-35', 5);
      await setStock('OREO-10', 1);

      const response = await place(
        [
          { sku: 'BOXNAVY-35', quantity: 2 },
          { sku: 'OREO-10', quantity: 2 },
        ],
        1_198_000,
      ).expect(409);

      expect(response.body).toMatchObject({
        code: 'OUT_OF_STOCK',
        details: { items: [{ sku: 'OREO-10', available: 1 }] },
      });
      expect(await stockOf('BOXNAVY-35')).toBe(5);
      expect(await orderCount()).toBe(0);
    });

    it.each([
      ['a bad phone number', { contact: { ...contact, phone: '12345' } }],
      ['a missing address', { contact: { ...contact, address: '' } }],
      ['a key that is not a UUID', { key: 'abc' }],
    ])('rejects %s', async (_case, overrides) => {
      await place(
        [{ sku: 'BOXNAVY-35', quantity: 1 }],
        520_000,
        overrides,
      ).expect(400);
    });
  });

  describe('building a keyboard for the buyer', () => {
    beforeEach(async () => {
      for (const sku of ['GMK67-WHITE', 'ASSEMBLY']) await setStock(sku, 25);
    });

    it('is a line of the order, next to the kit', async () => {
      const order = await placed(
        [
          { sku: 'GMK67-WHITE', quantity: 1 },
          { sku: 'ASSEMBLY', quantity: 1 },
        ],
        1_140_000,
      );
      expect(order.lines[1]).toMatchObject({
        productName: 'Keyboard assembly',
        variantName: 'Built and tested',
      });
    });

    it('is refused without a kit to build, and takes nothing', async () => {
      const response = await place(
        [{ sku: 'ASSEMBLY', quantity: 1 }],
        280_000,
      ).expect(409);
      expect(response.body).toMatchObject({
        code: 'SERVICE_WITHOUT_KIT',
        details: { skus: ['ASSEMBLY'] },
      });
      expect(await stockOf('ASSEMBLY')).toBe(25);
      expect(await orderCount()).toBe(0);
    });
  });

  describe('under concurrency', () => {
    const statuses = (responses: request.Response[]) =>
      responses.reduce<Record<number, number>>((tally, { status }) => {
        tally[status] = (tally[status] ?? 0) + 1;
        return tally;
      }, {});

    it('sells the last unit once to 100 simultaneous buyers', async () => {
      await setStock('KCOEM-BLUISH', 1);

      const responses = await Promise.all(
        Array.from({ length: 100 }, (_, i) =>
          place([{ sku: 'KCOEM-BLUISH', quantity: 1 }], 1_290_000, buyer(i)),
        ),
      );

      expect(statuses(responses)).toEqual({ 201: 1, 409: 99 });
      expect(await stockOf('KCOEM-BLUISH')).toBe(0);
      expect(await orderCount()).toBe(1);
    });

    it('creates one order when the same request arrives 20 times', async () => {
      await setStock('BOXNAVY-35', 25);
      const key = crypto.randomUUID();

      const responses = await Promise.all(
        Array.from({ length: 20 }, () =>
          place([{ sku: 'BOXNAVY-35', quantity: 1 }], 520_000, { key }),
        ),
      );

      expect(statuses(responses)).toEqual({ 201: 20 });
      expect(new Set(responses.map(({ body }) => body.id)).size).toBe(1);
      expect(await stockOf('BOXNAVY-35')).toBe(24);
    });

    it('does not deadlock on carts listing the same SKUs in opposite order', async () => {
      await setStock('BOXNAVY-35', 100);
      await setStock('OREO-10', 100);
      const lines = [
        { sku: 'BOXNAVY-35', quantity: 1 },
        { sku: 'OREO-10', quantity: 1 },
      ];

      const responses = await Promise.all(
        Array.from({ length: 60 }, (_, i) =>
          place(i % 2 ? lines : lines.toReversed(), 629_000, buyer(i)),
        ),
      );

      expect(statuses(responses)).toEqual({ 201: 60 });
      expect(await stockOf('BOXNAVY-35')).toBe(40);
      expect(await stockOf('OREO-10')).toBe(40);
    });

    it('returns the stock once when an order is cancelled 10 times', async () => {
      await setStock('BOXNAVY-35', 5);
      const order = await placed(
        [{ sku: 'BOXNAVY-35', quantity: 3 }],
        1_470_000,
      );

      const responses = await Promise.all(
        Array.from({ length: 10 }, () =>
          http().post(`/orders/${order.id}/cancel`),
        ),
      );

      expect(statuses(responses)).toEqual({ 200: 1, 409: 9 });
      expect(await stockOf('BOXNAVY-35')).toBe(5);
    });
  });

  describe('taking more than a fair share', () => {
    const navy = (quantity: number) => [{ sku: 'BOXNAVY-35', quantity }];
    const statusesOf = async (sent: PromiseLike<request.Response>[]) =>
      (await Promise.all(sent))
        .map(({ status }) => status)
        .sort((a, b) => a - b);

    it('stops one phone number after 5 orders in an hour, even at once', async () => {
      await setStock('BOXNAVY-35', 100);

      expect(
        await statusesOf(
          Array.from({ length: 12 }, () => place(navy(1), 520_000)),
        ),
      ).toEqual([...Array(5).fill(201), ...Array(7).fill(429)]);
      expect(await stockOf('BOXNAVY-35')).toBe(95);
      expect(await orderCount()).toBe(5);

      // Everyone else still gets their order.
      await placed(navy(1), 520_000, buyer(1));
      await db
        .update(orders)
        .set({ placedAt: new Date(Date.now() - 61 * 60 * 1000) });
      await placed(navy(1), 520_000);
    });

    it('counts 12 of a product across orders, until they are cancelled', async () => {
      await setStock('BOXNAVY-35', 25);
      const order = await placed(navy(8), 3_920_000);

      const refused = await place(navy(5), 2_450_000).expect(429);
      expect(refused.body).toMatchObject({
        code: 'TOO_MANY_UNITS',
        details: { skus: ['BOXNAVY-35'] },
      });
      expect(await stockOf('BOXNAVY-35')).toBe(17);

      await http().post(`/orders/${order.id}/cancel`).expect(200);
      await placed(navy(5), 2_450_000);
    });

    it('stops a script that makes up phone numbers', async () => {
      await setStock('BOXNAVY-35', 100);
      for (let i = 0; i < 60; i += 1) {
        await placed(navy(1), 520_000, buyer(i));
      }

      const response = await place(navy(1), 520_000, buyer(60)).expect(429);
      expect(response.body.code).toBe('TOO_MANY_ORDERS');
      expect(await stockOf('BOXNAVY-35')).toBe(40);
    });
  });

  describe('retrying', () => {
    it('returns the same order even after the stock ran out', async () => {
      await setStock('KCOEM-BLUISH', 1);
      const key = crypto.randomUUID();
      const lines = [{ sku: 'KCOEM-BLUISH', quantity: 1 }];

      const first = await placed(lines, 1_290_000, { key });
      const second = await placed(lines, 1_290_000, { key });

      expect(second.id).toBe(first.id);
    });

    it('refuses a key that belongs to a different order', async () => {
      await setStock('BOXNAVY-35', 5);
      const key = crypto.randomUUID();
      const lines = [{ sku: 'BOXNAVY-35', quantity: 1 }];
      const order = await placed(lines, 520_000, { key });

      const response = await place(lines, 520_000, {
        key,
        contact: { ...contact, address: '1 Hang Bai, Hoan Kiem, Hanoi' },
      }).expect(409);

      expect(response.body).toMatchObject({
        code: 'IDEMPOTENCY_KEY_REUSED',
        details: { orderId: order.id },
      });
    });
  });

  describe('looking an order up', () => {
    const find = (code: string, phone: string) =>
      http().post('/orders/find').send({ code, phone });

    it('takes the code and the phone number the way people write them', async () => {
      const order = await placed([{ sku: 'BOXNAVY-35', quantity: 1 }], 520_000);
      const [, digits] = order.code.split('-');

      for (const code of [order.code, ` ${digits!.toLowerCase()} `]) {
        const response = await find(code, '+84 912 345 678').expect(200);
        expect(orderSchema.parse(response.body).id).toBe(order.id);
      }
    });

    it('does not tell whether the code or the number was wrong', async () => {
      const order = await placed([{ sku: 'BOXNAVY-35', quantity: 1 }], 520_000);

      const wrongPhone = await find(order.code, '0987654321').expect(404);
      const wrongCode = await find('LC-00000000', contact.phone).expect(404);

      expect(wrongPhone.body).toEqual(wrongCode.body);
    });
  });

  it('answers 404 for an order that does not exist', async () => {
    const id = crypto.randomUUID();
    await http().get(`/orders/${id}`).expect(404);
    await http().post(`/orders/${id}/cancel`).expect(404);
  });

  it('reports stock by SKU, and 0 for an unknown one', async () => {
    await setStock('BOXNAVY-35', 5);
    const response = await http()
      .get('/stock')
      .query({ skus: 'BOXNAVY-35,NO-SUCH' })
      .expect(200);

    expect(response.body).toEqual({ 'BOXNAVY-35': 5, 'NO-SUCH': 0 });
  });
});
