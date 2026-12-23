import request from 'supertest';
import { startTestApp, type TestApp } from './test-app.js';

const API_KEY = 'integration-tests-only-api-key-0000';

interface Layer {
  route?: { path: string; methods: Record<string, boolean> };
}

describe('An API that the internet can reach', () => {
  let app: TestApp['app'];

  beforeAll(async () => {
    vi.stubEnv('API_KEY', API_KEY);
    ({ app } = await startTestApp());
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });

  const allRoutes = () => {
    const { router } = app.getHttpAdapter().getInstance() as {
      router: { stack: Layer[] };
    };
    return router.stack.flatMap(({ route }) =>
      route
        ? Object.keys(route.methods).map((method) => ({
            method: method as 'get' | 'post' | 'put' | 'delete',
            path: route.path,
          }))
        : [],
    );
  };

  it('refuses strangers everywhere, except where they are expected', async () => {
    const routes = allRoutes();
    expect(routes.length).toBeGreaterThan(20);

    const open: string[] = [];
    for (const { method, path } of routes) {
      const { status } = await request(app.getHttpServer())[method](path);
      if (status !== 403) open.push(`${method} ${path} ${status}`);
    }

    // The bank signs its reports instead.
    expect(open.sort()).toEqual([
      'get /health 200',
      'post /bank-transfers 401',
    ]);
  });

  it('refuses a wrong key', async () => {
    for (const key of ['', 'x', `${API_KEY}0`, API_KEY.slice(0, -1)]) {
      await request(app.getHttpServer())
        .get('/products')
        .set('X-Api-Key', key)
        .expect(403);
    }
  });

  it('answers the web server', () =>
    request(app.getHttpServer())
      .get('/products')
      .set('X-Api-Key', API_KEY)
      .expect(200));

  it('still asks staff to log in', () =>
    request(app.getHttpServer())
      .get('/admin/orders')
      .set('X-Api-Key', API_KEY)
      .expect(401));
});
