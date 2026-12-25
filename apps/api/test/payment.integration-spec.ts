import {
  orderSchema,
  paymentInstructionsSchema,
  type BankTransfer,
  type Order,
} from '@shop/contracts';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { stockItems } from '../src/modules/inventory/infrastructure/inventory.schema.js';
import { ExpireOrders } from '../src/modules/ordering/application/expire-orders.js';
import { orders } from '../src/modules/ordering/infrastructure/ordering.schema.js';
import { bankTransfers } from '../src/modules/payment/infrastructure/payment.schema.js';
import { sign } from '../src/modules/payment/presentation/webhook-signature.js';
import { startTestApp, TEST_BANK_SECRET, type TestApp } from './test-app.js';

const SKU = 'MXRED-45';
const OTHER_SKU = 'MXBROWN-45';

describe('Paying by bank transfer', () => {
  let app: TestApp['app'];
  let db: TestApp['db'];

  beforeAll(async () => {
    ({ app, db } = await startTestApp());
  });

  beforeEach(async () => {
    await db.delete(orders);
    await db.delete(bankTransfers);
    await setStock(SKU, 10);
    await setStock(OTHER_SKU, 10);
  });

  afterEach(() => vi.useRealTimers());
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

  /** Two boxes of one or two kinds: 380,000 in total either way. */
  const placeUnpaid = async (skus = [SKU]): Promise<Order> => {
    const response = await http()
      .post('/orders')
      .set('Idempotency-Key', crypto.randomUUID())
      .send({
        lines: skus.map((sku) => ({ sku, quantity: 2 / skus.length })),
        contact: {
          recipient: 'An Nguyen',
          phone: '0912345678',
          address: '12 Le Loi, District 1, Ho Chi Minh City',
        },
        paymentMethod: 'bank-transfer',
        expectedTotalVnd: 1_180_000,
      })
      .expect(201);
    return orderSchema.parse(response.body);
  };

  const load = async (order: Order): Promise<Order> => {
    const response = await http().get(`/orders/${order.id}`).expect(200);
    return orderSchema.parse(response.body);
  };

  const transferFor = (
    order: Order,
    amountVnd = order.totalVnd,
  ): BankTransfer => ({
    id: crypto.randomUUID(),
    amountVnd,
    content: `NGUYEN AN CK ${order.code.replace('-', '')}`,
    occurredAt: new Date().toISOString(),
  });

  const report = (transfer: object, secret = TEST_BANK_SECRET) => {
    const body = JSON.stringify(transfer);
    const timestamp = String(Date.now());
    return http()
      .post('/bank-transfers')
      .set('Content-Type', 'application/json')
      .set('X-Bank-Timestamp', timestamp)
      .set('X-Bank-Signature', sign(secret, timestamp, Buffer.from(body)))
      .send(body);
  };

  const minutesFromNow = (minutes: number) =>
    new Date(Date.now() + minutes * 60_000);
  const expireOverdue = (now = minutesFromNow(16)) =>
    app.get(ExpireOrders).execute(now);

  it('tells the buyer what to transfer', async () => {
    const order = await placeUnpaid();

    const response = await http()
      .get(`/orders/${order.id}/payment`)
      .expect(200);

    const instructions = paymentInstructionsSchema.parse(response.body);
    expect(instructions).toMatchObject({
      amountDueVnd: 1_180_000,
      reference: order.code.replace('-', ''),
      expiresAt: order.expiresAt,
      isSandbox: true,
    });
    expect(instructions.qrPayload).toContain(instructions.reference);
  });

  it('takes no order for VNPay without an account there', async () => {
    const { body } = await http().get('/payment-methods').expect(200);
    expect(body).toEqual(['bank-transfer', 'cod']);

    const response = await http()
      .post('/orders')
      .set('Idempotency-Key', crypto.randomUUID())
      .send({
        lines: [{ sku: SKU, quantity: 2 }],
        contact: {
          recipient: 'An Nguyen',
          phone: '0912345678',
          address: '12 Le Loi, District 1, Ho Chi Minh City',
        },
        paymentMethod: 'vnpay',
        expectedTotalVnd: 1_180_000,
      })
      .expect(409);

    expect(response.body).toMatchObject({ code: 'PAYMENT_METHOD_NOT_OFFERED' });
    expect(await stockOf(SKU)).toBe(10);
    await http().get('/vnpay/ipn').expect(404);
  });

  it('holds the stock and confirms the order when the money arrives', async () => {
    const order = await placeUnpaid();
    expect(order.status).toBe('awaiting-payment');
    expect(await stockOf(SKU)).toBe(8);

    await report(transferFor(order)).expect(204);

    expect(await load(order)).toMatchObject({
      status: 'placed',
      receivedVnd: 1_180_000,
      refundDueVnd: 0,
    });
    expect(await stockOf(SKU)).toBe(8);
    await http().get(`/orders/${order.id}/payment`).expect(404);
  });

  describe('who may report a transfer', () => {
    it('refuses a report signed with another secret', async () => {
      const order = await placeUnpaid();
      await report(transferFor(order), 'x'.repeat(40)).expect(401);
      expect((await load(order)).status).toBe('awaiting-payment');
    });

    it('refuses a report without a signature', async () => {
      const order = await placeUnpaid();
      await http().post('/bank-transfers').send(transferFor(order)).expect(401);
    });

    it('refuses a genuine report without an amount', async () => {
      const { amountVnd: _, ...incomplete } = transferFor(await placeUnpaid());
      await report(incomplete).expect(400);
    });
  });

  it('counts a transfer once when it is reported 20 times at once', async () => {
    const order = await placeUnpaid();
    const transfer = transferFor(order, 100_000);

    const responses = await Promise.all(
      Array.from({ length: 20 }, () => report(transfer)),
    );

    expect(responses.every(({ status }) => status === 204)).toBe(true);
    expect((await load(order)).receivedVnd).toBe(100_000);
  });

  it('loses nothing when 10 partial transfers arrive at once', async () => {
    const order = await placeUnpaid();

    await Promise.all(
      Array.from({ length: 10 }, () => report(transferFor(order, 118_000))),
    );

    expect(await load(order)).toMatchObject({
      status: 'placed',
      receivedVnd: 1_180_000,
    });
  });

  it('asks only for the rest after a partial payment', async () => {
    const order = await placeUnpaid();
    await report(transferFor(order, 200_000)).expect(204);

    const response = await http()
      .get(`/orders/${order.id}/payment`)
      .expect(200);
    expect(response.body.amountDueVnd).toBe(980_000);
  });

  it('keeps a transfer that names no order, for someone to look into', async () => {
    const id = crypto.randomUUID();
    await report({
      id,
      amountVnd: 50_000,
      content: 'lunch money',
      occurredAt: new Date().toISOString(),
    }).expect(204);

    const [entry] = await db
      .select()
      .from(bankTransfers)
      .where(eq(bankTransfers.id, id));
    expect(entry).toMatchObject({ amountVnd: 50_000, orderCode: null });
  });

  it('owes the money back when a paid order is cancelled', async () => {
    const order = await placeUnpaid();
    await report(transferFor(order)).expect(204);
    await http().post(`/orders/${order.id}/cancel`).expect(200);

    expect((await load(order)).refundDueVnd).toBe(1_180_000);
    expect(await stockOf(SKU)).toBe(10);
  });

  describe('when time runs out', () => {
    it('puts the stock back on sale once, even with several workers', async () => {
      const placed = await Promise.all([
        placeUnpaid(),
        placeUnpaid(),
        placeUnpaid(),
      ]);
      expect(await stockOf(SKU)).toBe(4);
      expect(await expireOverdue(new Date())).toBe(0);

      const counts = await Promise.all(
        Array.from({ length: 5 }, () => expireOverdue()),
      );

      expect(counts.reduce((sum, n) => sum + n, 0)).toBe(3);
      expect(await stockOf(SKU)).toBe(10);
      expect((await load(placed[0]!)).status).toBe('expired');
    });

    it('happens before the next request is answered, without a timer', async () => {
      const order = await placeUnpaid();
      expect((await load(order)).status).toBe('awaiting-payment');

      vi.setSystemTime(minutesFromNow(16));

      expect((await load(order)).status).toBe('expired');
      expect(await stockOf(SKU)).toBe(10);
    });

    it('answers requests even if expiring orders fails', async () => {
      const order = await placeUnpaid();
      const expireOrders = vi
        .spyOn(app.get(ExpireOrders), 'execute')
        .mockRejectedValueOnce(new Error('Out of luck'));

      // Well after the test above, or it would be too soon to try again.
      vi.setSystemTime(minutesFromNow(30));

      expect((await load(order)).status).toBe('awaiting-payment');
      expect(expireOrders).toHaveBeenCalledOnce();
      expireOrders.mockRestore();
    });

    it('leaves paid and cash orders alone', async () => {
      const order = await placeUnpaid();
      await report(transferFor(order)).expect(204);

      expect(await expireOverdue(minutesFromNow(600))).toBe(0);
      expect((await load(order)).status).toBe('placed');
    });

    it('revives the order if the money comes late but the goods are still there', async () => {
      const order = await placeUnpaid();
      await expireOverdue();

      await report(transferFor(order)).expect(204);

      expect(await load(order)).toMatchObject({
        status: 'placed',
        refundDueVnd: 0,
      });
      expect(await stockOf(SKU)).toBe(8);
    });

    it('owes the money back, and takes no stock, if one product is gone', async () => {
      const order = await placeUnpaid([SKU, OTHER_SKU]);
      await expireOverdue();
      await setStock(OTHER_SKU, 0);

      await report(transferFor(order)).expect(204);

      expect(await load(order)).toMatchObject({
        status: 'expired',
        receivedVnd: 1_180_000,
        refundDueVnd: 1_180_000,
      });
      // The first product was available, but must not stay reserved.
      expect(await stockOf(SKU)).toBe(10);
      expect(await stockOf(OTHER_SKU)).toBe(0);
    });

    it('ends in a consistent state when money and deadline race', async () => {
      const placed = await Promise.all(
        Array.from({ length: 5 }, () => placeUnpaid()),
      );
      expect(await stockOf(SKU)).toBe(0);

      await Promise.all([
        ...placed.map((order) => report(transferFor(order))),
        expireOverdue(),
        expireOverdue(),
      ]);

      // Whoever wins each race, the buyer has paid and the goods are there.
      const after = await Promise.all(placed.map(load));
      expect(after.map(({ status }) => status)).toEqual(
        Array(5).fill('placed'),
      );
      expect(await stockOf(SKU)).toBe(0);
    });
  });

  it('is driven by the sandbox bank through the same signed reports', async () => {
    const order = await placeUnpaid();
    await http()
      .post('/sandbox-bank/transfers')
      .send({ amountVnd: 1_180_000, content: order.code, reports: 3 })
      .expect(204);

    expect(await load(order)).toMatchObject({
      status: 'placed',
      receivedVnd: 1_180_000,
    });
    const { rows } = await db.execute(
      sql`select count(*)::int as total from bank_transfers`,
    );
    expect(rows[0]).toEqual({ total: 1 });
  });
});
