import { messagePageSchema } from '@shop/contracts';
import request from 'supertest';
import { closeDemoAccounts } from '../src/database/seed/demo.js';
import { StaffAccounts } from '../src/modules/identity/application/ports.js';
import { messages } from '../src/modules/support/infrastructure/support.schema.js';
import { startTestApp, TEST_PASSWORD, type TestApp } from './test-app.js';

const message = {
  name: 'Nguyễn An',
  phone: '0912345678',
  text: 'Kit Sương 65 có cắm được switch 5 chân không shop?',
};

describe('Support', () => {
  let app: TestApp['app'];
  let db: TestApp['db'];
  let staff: Record<string, string>;

  beforeAll(async () => {
    const testApp = await startTestApp();
    ({ app, db } = testApp);
    staff = await testApp.logInAs('staff');
  });

  beforeEach(async () => {
    await db.delete(messages);
  });

  afterAll(() => app?.close());

  const http = () => request(app.getHttpServer());

  const send = (overrides: object = {}) =>
    http()
      .post('/messages')
      .send({ ...message, ...overrides });

  const inbox = async (query: object = {}) => {
    const response = await http()
      .get('/admin/messages')
      .query(query)
      .set(staff)
      .expect(200);
    return messagePageSchema.parse(response.body);
  };

  it('brings a message to the shop, which marks it as answered', async () => {
    await send().expect(204);
    const [received] = (await inbox()).items;
    expect(received).toMatchObject({ ...message, answered: null });

    await http()
      .post(`/admin/messages/${received!.id}/answered`)
      .set(staff)
      .expect(204);

    expect(await inbox()).toMatchObject({ items: [], open: 0 });
    expect((await inbox({ filter: 'all' })).items).toMatchObject([
      { answered: { by: 'Test staff' } },
    ]);
  });

  it('shows messages to nobody but the staff', async () => {
    await http().get('/admin/messages').expect(401);
    await http().post('/admin/messages/1/answered').expect(401);
  });

  it('answers 404 for a message that does not exist', async () => {
    await http().post('/admin/messages/999/answered').set(staff).expect(404);
  });

  it.each([{ phone: '12345' }, { text: 'alo' }, { name: ' ' }])(
    'refuses %j',
    async (invalid) => {
      await send(invalid).expect(400);
    },
  );

  it('stops one number that writes too much, and no one else', async () => {
    for (let count = 0; count < 5; count++) await send().expect(204);

    const refused = await send().expect(429);

    expect(refused.body).toMatchObject({ code: 'TOO_MANY_MESSAGES' });
    await send({ phone: '0987654321' }).expect(204);
  });

  it('pages through old messages without a gap', async () => {
    await db.insert(messages).values(Array.from({ length: 23 }, () => message));

    const first = await inbox();
    const second = await inbox({ before: first.next });

    expect(first).toMatchObject({ open: 23 });
    expect(second.next).toBeNull();
    const ids = [...first.items, ...second.items].map(({ id }) => id);
    expect(new Set(ids).size).toBe(23);
  });

  it('closes the sample accounts of a shop that goes online', async () => {
    const accounts = app.get(StaffAccounts);
    await accounts.add({
      id: crypto.randomUUID(),
      email: 'admin@lachcach.example',
      name: 'Demo',
      role: 'admin',
      passwordHash: 'unused',
    });

    await closeDemoAccounts(db);

    expect(await accounts.findByEmail('admin@lachcach.example')).toBeNull();
    await http()
      .post('/admin/session')
      .send({ email: 'admin@example.com', password: TEST_PASSWORD })
      .expect(({ status }) => expect(status).toBeLessThan(300));
  });
});
