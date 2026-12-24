import { DrizzleStaffAccounts } from '../../modules/identity/infrastructure/drizzle-staff.js';
import { ScryptPasswordHasher } from '../../modules/identity/infrastructure/scrypt-password-hasher.js';
import { Order, type OrderLine } from '../../modules/ordering/domain/order.js';
import { newOrderCode } from '../../modules/ordering/domain/order-code.js';
import {
  toLineRows,
  toRow,
} from '../../modules/ordering/infrastructure/drizzle-order.repository.js';
import {
  orderLines,
  orders,
} from '../../modules/ordering/infrastructure/ordering.schema.js';
import { Money } from '../../shared/domain/money.js';
import type { Database } from '../database.js';
import { DbSession } from '../db-session.js';
import { seedProducts } from './products.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Enough to compare the longest period of the report with the one before. */
const DAYS = 180;
/** Mixes kits, switches and keycaps. A large prime never hits one twice. */
const STRIDE = 997;

const accounts = [
  { email: 'admin@lachcach.example', name: 'Mai Tran', role: 'admin' },
  { email: 'staff@lachcach.example', name: 'Tu Nguyen', role: 'staff' },
] as const;

const people = [
  ['Khang Nguyen', '12 Le Loi, District 1, Ho Chi Minh City'],
  ['Ha Tran', '45 Tran Phu, Ba Dinh, Hanoi'],
  ['Phuc Le', '8 Nguyen Van Linh, Hai Chau, Da Nang'],
  ['Han Pham', '210 Vo Van Tan, District 3, Ho Chi Minh City'],
  ['Duc Anh Vo', '33 Hung Vuong, Ninh Kieu, Can Tho'],
  ['Ngoc Dang', '17 Ly Thuong Kiet, Hoan Kiem, Hanoi'],
  ['Huy Bui', '102 Lach Tray, Ngo Quyen, Hai Phong'],
  ['Linh Ho', '5 Tran Hung Dao, Hue'],
] as const;

/** Accounts and half a year of orders, so the admin pages have something to show. */
export async function seedDemo(
  db: Database,
  password: string,
): Promise<{ orders: number }> {
  const staff = new DrizzleStaffAccounts(new DbSession(db));
  for (const account of accounts) {
    await staff.add({
      ...account,
      id: crypto.randomUUID(),
      passwordHash: await new ScryptPasswordHasher().hash(password),
    });
  }

  if ((await db.$count(orders)) > 0) return { orders: 0 };
  const history = demoOrders(new Date());
  // One statement for all orders: the database may be on another continent.
  await db.transaction(async (tx) => {
    await tx
      .insert(orders)
      .values(history.map((order) => toRow(order, crypto.randomUUID())));
    await tx.insert(orderLines).values(history.flatMap(toLineRows));
  });
  return { orders: history.length };
}

/** For a shop that was tried out with sample data before it went online. */
export async function closeDemoAccounts(db: Database): Promise<void> {
  const staff = new DrizzleStaffAccounts(new DbSession(db));
  for (const { email } of accounts) await staff.disable(email);
}

/** Business grows slowly and is better on weekends. */
export function demoOrders(now: Date): Order[] {
  const random = seededRandom(20261223);
  const pick = <T>(items: readonly T[]): T =>
    items[Math.floor(random() * items.length)]!;
  const result: Order[] = [];

  for (let daysAgo = DAYS; daysAgo >= 0; daysAgo -= 1) {
    const day = new Date(now.getTime() - daysAgo * DAY_MS);
    const isWeekend = [0, 6].includes(day.getUTCDay());
    const expected = 1.2 + (DAYS - daysAgo) / 75 + (isWeekend ? 1.6 : 0);
    const count = Math.floor(expected + random() * 2);

    for (let i = 0; i < count; i += 1) {
      const placedAt = new Date(day.getTime() - random() * 9 * 60 * 60 * 1000);
      const [recipient, address] = pick(people);
      // Leaves a refund to settle in the demo.
      const paysTooLate = daysAgo === 2 && i === 0;
      const order = Order.place({
        id: crypto.randomUUID(),
        code: newOrderCode(),
        contact: {
          recipient,
          address,
          phone: `09000000${String(Math.floor(random() * 100)).padStart(2, '0')}`,
          note: '',
        },
        lines: demoLines(random),
        placedAt,
        paymentMethod: random() < 0.6 || paysTooLate ? 'bank-transfer' : 'cod',
      });
      if (paysTooLate) {
        order.expire(now);
        order.receive(order.total);
      } else {
        settle(order, daysAgo, random(), now);
      }
      result.push(order);
    }
  }
  return result;
}

function settle(order: Order, daysAgo: number, luck: number, now: Date): void {
  const isTransfer = order.paymentMethod === 'bank-transfer';
  if (isTransfer && daysAgo >= 1 && luck < 0.05) {
    order.expire(now);
    return;
  }
  if (isTransfer) order.receive(order.total);
  if (daysAgo >= 5 && luck > 0.94) {
    order.cancel();
    if (order.refundDue.amount > 0) order.refund(order.refundDue);
    return;
  }
  if (daysAgo >= 2) order.ship();
  if (daysAgo < 5) return;
  if (!isTransfer && luck < 0.04) order.takeBack();
  else order.deliver();
}

function demoLines(random: () => number): OrderLine[] {
  const count = random() < 0.65 ? 1 : 2;
  // Squared, so that the first few products sell best.
  const chosen = new Set(
    Array.from({ length: count }, () =>
      Math.floor(random() ** 2 * seedProducts.length),
    ),
  );
  return [...chosen].map((index) => {
    const product = seedProducts[(index * STRIDE) % seedProducts.length]!;
    const [sku, variantName, priceVnd] =
      product.variants[Math.floor(random() * product.variants.length)]!;
    return {
      sku,
      productName: product.name,
      variantName,
      unitPrice: Money.vnd(priceVnd),
      quantity: product.specs.kind === 'switch' && random() < 0.7 ? 2 : 1,
    };
  });
}

/** Mulberry32: the demo looks the same every time it is set up. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}
