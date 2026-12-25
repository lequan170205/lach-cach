import { createHmac } from 'node:crypto';
import {
  orderSchema,
  vnpayDueSchema,
  vnpayPageSchema,
  type Order,
} from '@shop/contracts';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { stockItems } from '../src/modules/inventory/infrastructure/inventory.schema.js';
import { ExpireOrders } from '../src/modules/ordering/application/expire-orders.js';
import { orders } from '../src/modules/ordering/infrastructure/ordering.schema.js';
import { vnpayPayments } from '../src/modules/payment/infrastructure/payment.schema.js';
import { startTestApp, type TestApp } from './test-app.js';

const API_KEY = 'integration-tests-only-api-key-0000';
const HASH_SECRET = 'INTEGRATIONTESTSONLY000000000000';
const SKU = 'MXRED-45';
const TOTAL = 1_180_000;

const PAID = '00';
const CANCELLED = '24';

const buyer = {
  recipient: 'An Nguyen',
  phone: '0912345678',
  address: '12 Le Loi, District 1, Ho Chi Minh City',
};

describe('Paying at VNPay', () => {
  let app: TestApp['app'];
  let db: TestApp['db'];

  beforeAll(async () => {
    vi.stubEnv('API_KEY', API_KEY);
    vi.stubEnv('VNPAY_TMN_CODE', 'TESTSHOP');
    vi.stubEnv('VNPAY_HASH_SECRET', HASH_SECRET);
    ({ app, db } = await startTestApp());
  });

  beforeEach(async () => {
    await db.delete(orders);
    await db.delete(vnpayPayments);
    await setStock(10);
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });

  const web = () =>
    request.agent(app.getHttpServer()).set('X-Api-Key', API_KEY);

  const setStock = (available: number) =>
    db.update(stockItems).set({ available }).where(eq(stockItems.sku, SKU));

  const place = async (paymentMethod = 'vnpay'): Promise<Order> => {
    const response = await web()
      .post('/orders')
      .set('Idempotency-Key', crypto.randomUUID())
      .send({
        lines: [{ sku: SKU, quantity: 2 }],
        contact: buyer,
        paymentMethod,
        expectedTotalVnd: TOTAL,
      })
      .expect(201);
    return orderSchema.parse(response.body);
  };

  const load = async ({ id }: Order): Promise<Order> => {
    const { body } = await web().get(`/orders/${id}`).expect(200);
    return orderSchema.parse(body);
  };

  /** Presses "Pay". @returns what VNPay is told. */
  const start = async ({ id }: Order): Promise<URLSearchParams> => {
    const { body } = await web()
      .post(`/orders/${id}/vnpay`)
      .send({
        returnUrl: 'https://shop.example/orders/vnpay',
        ipAddress: '113.161.1.2',
      })
      .expect(201);
    return new URL(vnpayPageSchema.parse(body).url).searchParams;
  };

  let lastTransaction = 14_000_000;

  /** What VNPay sends about a payment, signed by this test and not by the shop. */
  const resultOf = (
    asked: URLSearchParams,
    code = PAID,
    changes: Record<string, string> = {},
    secret = HASH_SECRET,
  ): Record<string, string> => {
    const parameters: Record<string, string> = {
      vnp_Amount: asked.get('vnp_Amount')!,
      vnp_BankCode: 'NCB',
      vnp_OrderInfo: asked.get('vnp_OrderInfo')!,
      vnp_PayDate: '20261225153500',
      vnp_ResponseCode: code,
      vnp_TmnCode: asked.get('vnp_TmnCode')!,
      vnp_TransactionNo: String(++lastTransaction),
      vnp_TransactionStatus: code === PAID ? PAID : '02',
      vnp_TxnRef: asked.get('vnp_TxnRef')!,
      ...changes,
    };
    const query = Object.keys(parameters)
      .sort()
      .map((name) => `${name}=${parameters[name]!.replaceAll(' ', '+')}`)
      .join('&');
    return {
      ...parameters,
      vnp_SecureHash: createHmac('sha512', secret).update(query).digest('hex'),
    };
  };

  /** VNPay itself, which has no key of ours. */
  const report = async (result: Record<string, string>): Promise<string> => {
    const { body } = await request(app.getHttpServer())
      .get('/vnpay/ipn')
      .query(result)
      .expect(200);
    return (body as { RspCode: string }).RspCode;
  };

  const comeBack = (result: Record<string, string>) =>
    web().post('/vnpay/returns').send(result);

  const expireOverdue = () =>
    app.get(ExpireOrders).execute(new Date(Date.now() + 16 * 60_000));

  it('is offered', async () => {
    const { body } = await web().get('/payment-methods').expect(200);
    expect(body).toEqual(['bank-transfer', 'vnpay', 'cod']);
  });

  it('sends the buyer to VNPay with the right amount and deadline', async () => {
    const order = await place();
    expect(order.status).toBe('awaiting-payment');

    const { body } = await web().get(`/orders/${order.id}/vnpay`).expect(200);
    expect(vnpayDueSchema.parse(body)).toEqual({
      amountDueVnd: TOTAL,
      expiresAt: order.expiresAt,
      isSandbox: true,
    });

    const asked = await start(order);
    expect(asked.get('vnp_Amount')).toBe('118000000');
    expect(asked.get('vnp_TxnRef')).toContain(order.code.replace('-', ''));
    const expiry = new Date(Date.parse(order.expiresAt!) + 7 * 3_600_000);
    expect(asked.get('vnp_ExpireDate')).toBe(
      expiry.toISOString().slice(0, 19).replace(/\D/g, ''),
    );
  });

  it('confirms the order when VNPay reports the money', async () => {
    const order = await place();
    const result = resultOf(await start(order));

    expect(await report(result)).toBe('00');

    expect(await load(order)).toMatchObject({
      status: 'placed',
      receivedVnd: TOTAL,
      refundDueVnd: 0,
    });
    const [payment] = await db.select().from(vnpayPayments);
    expect(payment!.transactionNumber).toBe(result.vnp_TransactionNo);
    await web().get(`/orders/${order.id}/vnpay`).expect(404);
  });

  it('confirms it as well when only the buyer comes back', async () => {
    const order = await place();
    const result = resultOf(await start(order));

    const { body } = await comeBack(result).expect(200);

    expect(body).toEqual({ orderId: order.id, outcome: 'paid' });
    expect((await load(order)).status).toBe('placed');
    // The report comes late, and tells nothing new.
    expect(await report(result)).toBe('02');
    expect((await load(order)).receivedVnd).toBe(TOTAL);
  });

  it('counts a payment once, even if it is reported 20 times at once', async () => {
    const order = await place();
    const result = resultOf(await start(order));

    const codes = await Promise.all(
      Array.from({ length: 20 }, async (_, index) =>
        index % 2 ? report(result) : (await comeBack(result)).body.outcome,
      ),
    );

    expect(codes.filter((code) => code === 'paid')).toHaveLength(10);
    expect(codes.filter((code) => code === '00').length).toBeLessThan(2);
    expect(await load(order)).toMatchObject({
      status: 'placed',
      receivedVnd: TOTAL,
      refundDueVnd: 0,
    });
  });

  it('lets a buyer who gave up try again', async () => {
    const order = await place();
    const first = await start(order);

    const { body } = await comeBack(resultOf(first, CANCELLED)).expect(200);
    expect(body).toEqual({ orderId: order.id, outcome: 'cancelled' });
    expect(await report(resultOf(first, '51'))).toBe('00');
    expect((await load(order)).status).toBe('awaiting-payment');

    const second = await start(order);
    expect(second.get('vnp_TxnRef')).not.toBe(first.get('vnp_TxnRef'));
    expect(await report(resultOf(second))).toBe('00');
    expect((await load(order)).status).toBe('placed');
  });

  it('keeps the money when a failure is reported after it', async () => {
    const order = await place();
    const asked = await start(order);
    expect(await report(resultOf(asked))).toBe('00');

    expect(await report(resultOf(asked, CANCELLED))).toBe('02');

    expect((await load(order)).status).toBe('placed');
  });

  it('owes a refund to a buyer who paid twice in two tabs', async () => {
    const order = await place();
    const tabs = [await start(order), await start(order)];

    for (const tab of tabs) expect(await report(resultOf(tab))).toBe('00');

    expect(await load(order)).toMatchObject({
      status: 'placed',
      receivedVnd: 2 * TOTAL,
      refundDueVnd: TOTAL,
    });
  });

  it('brings an expired order back when the money comes late', async () => {
    const order = await place();
    const asked = await start(order);
    await expireOverdue();
    expect((await load(order)).status).toBe('expired');

    expect(await report(resultOf(asked))).toBe('00');

    expect((await load(order)).status).toBe('placed');
  });

  it('owes a refund when the money comes late and the goods are gone', async () => {
    const order = await place();
    const asked = await start(order);
    await expireOverdue();
    await setStock(0);

    expect(await report(resultOf(asked))).toBe('00');

    expect(await load(order)).toMatchObject({
      status: 'expired',
      refundDueVnd: TOTAL,
    });
  });

  describe('does not believe', () => {
    let order: Order;
    let asked: URLSearchParams;

    beforeEach(async () => {
      order = await place();
      asked = await start(order);
    });

    afterEach(async () => {
      expect(await load(order)).toMatchObject({
        status: 'awaiting-payment',
        receivedVnd: 0,
      });
    });

    it('a report signed by somebody else', async () => {
      const forged = resultOf(asked, PAID, {}, 'x'.repeat(32));
      expect(await report(forged)).toBe('97');
      await comeBack(forged).expect(409);
    });

    it('a report that was changed on the way', async () => {
      const cancelled = resultOf(asked, CANCELLED);
      const changed = {
        ...cancelled,
        vnp_ResponseCode: PAID,
        vnp_TransactionStatus: PAID,
      };
      expect(await report(changed)).toBe('97');
    });

    it('a report without anything in it', async () => {
      expect(await report({})).toBe('97');
      await request(app.getHttpServer())
        .get('/vnpay/ipn?vnp_TxnRef=a&vnp_TxnRef=b')
        .expect(200, { RspCode: '97', Message: 'Invalid signature' });
    });

    it('another amount than it asked for', async () => {
      const less = resultOf(asked, PAID, { vnp_Amount: '100' });
      expect(await report(less)).toBe('04');
    });

    it('a payment that it never started', async () => {
      const unknown = resultOf(asked, PAID, {
        vnp_TxnRef: `${order.code.replace('-', '')}ffffffff`,
      });
      expect(await report(unknown)).toBe('01');
    });
  });

  it('keeps the ways to pay apart', async () => {
    const byTransfer = await place('bank-transfer');
    await web().get(`/orders/${byTransfer.id}/vnpay`).expect(404);
    await web().get(`/orders/${byTransfer.id}/payment`).expect(200);
    const atVnpay = await place();
    await web().get(`/orders/${atVnpay.id}/payment`).expect(404);
  });

  it('answers only its own web server, apart from the report', async () => {
    const stranger = request(app.getHttpServer());
    const order = await place();
    await stranger.get(`/orders/${order.id}/vnpay`).expect(403);
    await stranger.post(`/orders/${order.id}/vnpay`).expect(403);
    await stranger.post('/vnpay/returns').expect(403);
    await stranger.get('/vnpay/ipn').expect(200);
  });
});
