import { loadEnv } from '../../config/env.js';
import { createDatabase } from '../database.js';
import { seedDemo } from './demo.js';
import { seed } from './seed.js';

const env = loadEnv();
const db = createDatabase(env.DATABASE_URL);
console.log(`Seeded ${await seed(db)} products`);
if (env.DEMO_PASSWORD) {
  const { orders } = await seedDemo(db, env.DEMO_PASSWORD);
  console.log(`Seeded demo accounts and ${orders} orders`);
}
await db.$client.end();
