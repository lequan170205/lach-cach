import { orderSchema, paymentInstructionsSchema } from '@shop/contracts';
import request from 'supertest';
import { startTestApp, type TestApp } from './test-app.js';

const ACCOUNT = {
  BANK_NAME: 'MB Bank',
  BANK_BIN: '970422',
  BANK_ACCOUNT_NUMBER: '0123456789',
  BANK_ACCOUNT_NAME: 'NGUYEN VAN A',
};

describe('With a real bank account', () => {
  let app: TestApp['app'];

  beforeAll(async () => {
    Object.assign(process.env, ACCOUNT);
    ({ app } = await startTestApp());
  });

  afterAll(async () => {
    for (const name of Object.keys(ACCOUNT)) delete process.env[name];
    await app?.close();
  });

  const http = () => request(app.getHttpServer());

  it('asks for money there, and nobody can pretend to have paid', async () => {
    const placed = await http()
      .post('/orders')
      .set('Idempotency-Key', crypto.randomUUID())
      .send({
        lines: [{ sku: 'MXRED-45', quantity: 2 }],
        contact: {
          recipient: 'An Nguyen',
          phone: '0912345678',
          address: '12 Le Loi, District 1, Ho Chi Minh City',
        },
        paymentMethod: 'bank-transfer',
        expectedTotalVnd: 1_180_000,
      })
      .expect(201);
    const { id, code } = orderSchema.parse(placed.body);

    const { body } = await http().get(`/orders/${id}/payment`).expect(200);
    const instructions = paymentInstructionsSchema.parse(body);
    expect(instructions).toMatchObject({
      bankName: 'MB Bank',
      accountNumber: '0123456789',
      accountName: 'NGUYEN VAN A',
      isSandbox: false,
    });
    expect(instructions.qrPayload).toContain('970422');

    await http()
      .post('/sandbox-bank/transfers')
      .send({ amountVnd: 1_180_000, content: code })
      .expect(404);
    const after = await http().get(`/orders/${id}`).expect(200);
    expect(after.body.status).toBe('awaiting-payment');
  });
});
