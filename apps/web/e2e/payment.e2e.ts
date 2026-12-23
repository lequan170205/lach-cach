import { expect, test, type Page } from '@playwright/test';
import {
  addToCart,
  API_URL,
  checkOut,
  db,
  expectNoSidewaysScroll,
  setStock,
  stockOf,
} from './support';

const headline = (page: Page, text: RegExp) =>
  page.getByRole('heading', { level: 1, name: text });

const orderId = (page: Page) => page.url().split('/').at(-1)!;

test.beforeEach(async ({ page }) => {
  await setStock('NHIPDO-35', 10);
  await addToCart(page, 'nhip-do');
  await checkOut(page, 'QR');
  await expect(headline(page, /^Chờ thanh toán đơn/)).toBeVisible();
});

test('confirms the order once, however often the bank reports it', async ({
  page,
}) => {
  await expect(page.getByRole('img', { name: /Mã VietQR/ })).toBeVisible();
  await expect(page.getByText(/còn 1[45]:\d\d/)).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole('button', { name: /báo 3 lần/ }).click();

  await expect(headline(page, /^Đã thanh toán đơn/)).toBeVisible();
  await expect(page.getByText(/cần hoàn lại/)).toBeHidden();
  expect(await stockOf('NHIPDO-35')).toBe(9);
});

test('asks for the rest after a partial payment', async ({ page }) => {
  const code = page.getByRole('img', { name: /Mã VietQR/ });
  await expect(code).toHaveAccessibleName(/205\.000/);

  await page.getByRole('button', { name: 'Chuyển một nửa' }).click();
  await expect(page.getByText(/Shop đã nhận 102\.500/)).toBeVisible();
  await expect(code).toHaveAccessibleName(/102\.500/);

  await page.getByRole('button', { name: 'Chuyển đủ tiền' }).click();
  await expect(headline(page, /^Đã thanh toán đơn/)).toBeVisible();
});

test('shows a payment made on another device without a reload', async ({
  page,
  request,
}) => {
  const reference = page.getByText(/^LC[0-9A-Z]{8}$/);
  await request.post(`${API_URL}/sandbox-bank/transfers`, {
    data: { amountVnd: 205_000, content: await reference.innerText() },
  });

  await expect(headline(page, /^Đã thanh toán đơn/)).toBeVisible({
    timeout: 8_000,
  });
});

test('expires in front of the buyer and releases the stock', async ({
  page,
}) => {
  expect(await stockOf('NHIPDO-35')).toBe(9);
  await db.query(
    `update orders set expires_at = now() - interval '1 second' where id = $1`,
    [orderId(page)],
  );

  // The page asks every 3 seconds, and the API looks for overdue orders at most
  // every 5.
  await expect(headline(page, /đã hết hạn$/)).toBeVisible({ timeout: 15_000 });
  expect(await stockOf('NHIPDO-35')).toBe(10);
});

test('explains the refund when the money comes after the goods are gone', async ({
  page,
  request,
}) => {
  const reference = await page.getByText(/^LC[0-9A-Z]{8}$/).innerText();
  await db.query(
    `update orders set expires_at = now() - interval '1 second' where id = $1`,
    [orderId(page)],
  );
  await expect(headline(page, /đã hết hạn$/)).toBeVisible({ timeout: 15_000 });
  await setStock('NHIPDO-35', 0);

  await request.post(`${API_URL}/sandbox-bank/transfers`, {
    data: { amountVnd: 205_000, content: reference },
  });

  await expect(page.getByText(/hàng đã có người khác mua/)).toBeVisible({
    timeout: 8_000,
  });
  await expect(page.getByText(/cần hoàn lại bạn 205\.000/)).toBeVisible();
  await expectNoSidewaysScroll(page);
});
