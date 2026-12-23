import { expect, test, type Page } from '@playwright/test';
import {
  addToCart,
  checkOut,
  db,
  expectNoSidewaysScroll,
  setStock,
  stockOf,
  transfer,
} from './support';

const headline = (page: Page, text: RegExp) =>
  page.getByRole('heading', { level: 1, name: text });

const orderId = (page: Page) => page.url().split('/').at(-1)!;

test.beforeEach(async ({ page }) => {
  await setStock('STEADYRED-35', 10);
  await addToCart(page, 'steady-red');
  await checkOut(page, 'QR');
  await expect(headline(page, /awaits payment$/)).toBeVisible();
});

test('confirms the order once, however often the bank reports it', async ({
  page,
}) => {
  await expect(page.getByRole('img', { name: /VietQR code/ })).toBeVisible();
  await expect(page.getByText(/1[45]:\d\d left/)).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole('button', { name: /reported 3 times/ }).click();

  await expect(headline(page, / paid$/)).toBeVisible();
  await expect(page.getByText(/owe you/)).toBeHidden();
  expect(await stockOf('STEADYRED-35')).toBe(9);
});

test('asks for the rest after a partial payment', async ({ page }) => {
  const code = page.getByRole('img', { name: /VietQR code/ });
  await expect(code).toHaveAccessibleName(/205,000/);

  await page.getByRole('button', { name: 'Pay half' }).click();
  await expect(page.getByText(/We received ₫102,500/)).toBeVisible();
  await expect(code).toHaveAccessibleName(/102,500/);

  await page.getByRole('button', { name: 'Pay in full', exact: true }).click();
  await expect(headline(page, / paid$/)).toBeVisible();
});

test('shows a payment made on another device without a reload', async ({
  page,
  request,
}) => {
  const reference = page.getByText(/^LC[0-9A-Z]{8}$/);
  await transfer(request, {
    amountVnd: 205_000,
    content: await reference.innerText(),
  });

  await expect(headline(page, / paid$/)).toBeVisible({
    timeout: 8_000,
  });
});

test('expires in front of the buyer and releases the stock', async ({
  page,
}) => {
  expect(await stockOf('STEADYRED-35')).toBe(9);
  await db.query(
    `update orders set expires_at = now() - interval '1 second' where id = $1`,
    [orderId(page)],
  );

  // The page asks every 3 seconds, and the API looks for overdue orders at most
  // every 5.
  await expect(headline(page, /has expired$/)).toBeVisible({ timeout: 15_000 });
  expect(await stockOf('STEADYRED-35')).toBe(10);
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
  await expect(headline(page, /has expired$/)).toBeVisible({ timeout: 15_000 });
  await setStock('STEADYRED-35', 0);

  await transfer(request, { amountVnd: 205_000, content: reference });

  await expect(
    page.getByText(/someone else had already bought them/),
  ).toBeVisible({
    timeout: 8_000,
  });
  await expect(page.getByText(/owe you ₫205,000/)).toBeVisible();
  await expectNoSidewaysScroll(page);
});
