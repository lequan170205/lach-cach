import {
  orderSchema,
  paymentInstructionsSchema,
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

  let lastId = 92_704;
  const transferFor = (order: Order, amountVnd = order.totalVnd) =>
    transaction({
      transferAmount: amountVnd,
      content: `MBVCB.7051.${order.code.replace('-', '')}.CT tu NGUYEN AN`,
    });

  /** As SePay's documentation shows it. */
  const transaction = (details: object) => ({
    id: (lastId += 1),
    gateway: 'Vietcombank',
    transactionDate: '2024-07-02 11:08:33',
    accountNumber: '1017588888',
    subAccount: '',
    code: null,
    content: 'lunch money',
    transferType: 'in',
    description: 'NGUYEN VAN A chuyen tien',
    transferAmount: 50_000,
    accumulated: 105_000_000,
    referenceCode: 'FT24012345678',
    ...details,
  });

  const report = (transfer: object, secret = TEST_BANK_SECRET) => {
    const body = JSON.stringify(transfer);
    const timestamp = String(Math.floor(Date.now() / 1000));
    return http()
      .post('/bank-transfers')
      .set('Content-Type', 'application/json')
      .set('X-SePay-Timestamp', timestamp)
      .set('X-SePay-Signature', sign(secret, timestamp, Buffer.from(body)))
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

  it('holds the stock and confirms the order when the money arrives', async () => {
    const order = await placeUnpaid();
    expect(order.status).toBe('awaiting-payment');
    expect(await stockOf(SKU)).toBe(8);

    await report(transferFor(order)).expect(200);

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
      const { transferAmount: _, ...incomplete } = transferFor(
        await placeUnpaid(),
      );
      await report(incomplete).expect(400);
    });
  });

  it('counts a transfer once when it is reported 20 times at once', async () => {
    const order = await placeUnpaid();
    const transfer = transferFor(order, 100_000);

    const responses = await Promise.all(
      Array.from({ length: 20 }, () => report(transfer)),
    );

    expect(responses.every(({ status }) => status === 200)).toBe(true);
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
    await report(transferFor(order, 200_000)).expect(200);

    const response = await http()
      .get(`/orders/${order.id}/payment`)
      .expect(200);
    expect(response.body.amountDueVnd).toBe(980_000);
  });

  it('answers what SePay expects and keeps the time in Vietnam', async () => {
    const order = await placeUnpaid();
    const transfer = transferFor(order);

    const response = await report(transfer).expect(200);

    expect(response.body).toEqual({ success: true });
    expect(await db.select().from(bankTransfers)).toEqual([
      expect.objectContaining({
        id: String(transfer.id),
        amountVnd: 1_180_000,
        orderCode: order.code,
        occurredAt: new Date('2024-07-02T04:08:33Z'),
      }),
    ]);
  });

  it('keeps a transfer with an unknown order code, for someone to look into', async () => {
    await report(transaction({ content: 'LC0000000X' })).expect(200);

    expect(await db.select().from(bankTransfers)).toEqual([
      expect.objectContaining({ amountVnd: 50_000, orderCode: null }),
    ]);
  });

  it('does not store what else happens on the account', async () => {
    const order = await placeUnpaid();
    const outgoing = { ...transferFor(order), transferType: 'out' };

    await report(transaction({ content: 'lunch money' })).expect(200);
    await report(outgoing).expect(200);

    expect(await db.select().from(bankTransfers)).toEqual([]);
    expect((await load(order)).receivedVnd).toBe(0);
  });

  it('owes the money back when a paid order is cancelled', async () => {
    const order = await placeUnpaid();
    await report(transferFor(order)).expect(200);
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
      await report(transferFor(order)).expect(200);

      expect(await expireOverdue(minutesFromNow(600))).toBe(0);
      expect((await load(order)).status).toBe('placed');
    });

    it('revives the order if the money comes late but the goods are still there', async () => {
      const order = await placeUnpaid();
      await expireOverdue();

      await report(transferFor(order)).expect(200);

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

      await report(transferFor(order)).expect(200);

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
