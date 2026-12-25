import { expect, test, type Page } from '@playwright/test';
import {
  addToCart,
  checkOut,
  db,
  expectNoSidewaysScroll,
  heading,
  setStock,
  stockOf,
} from './support';

const atVnpay = (page: Page) => page.getByRole('heading', { name: /VND$/ });
const choose = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true }).click();

test.beforeEach(async ({ page }) => {
  await setStock('BOXNAVY-35', 10);
  await addToCart(page, 'kailh-box-navy');
  await checkOut(page, 'VNPay');
  await page.getByRole('button', { name: 'Pay at VNPay' }).click();
  await expect(atVnpay(page)).toHaveText('520000 VND');
});

test('takes the buyer to VNPay and back to a paid order', async ({ page }) => {
  await choose(page, 'Pay');

  await expect(heading(page, / paid$/)).toBeVisible();
  // Nothing of VNPay stays in the address, which people share and bookmark.
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
  expect(await stockOf('BOXNAVY-35')).toBe(9);
});

test('confirms the order even if the report of VNPay gets lost', async ({
  page,
}) => {
  await choose(page, 'Pay, but lose the report');
  await expect(heading(page, / paid$/)).toBeVisible();
});

test('confirms the order even if the buyer never comes back', async ({
  page,
}) => {
  await choose(page, 'Pay and close the tab');
  await expect(page.getByRole('heading', { name: 'Paid' })).toBeVisible();

  const { rows } = await db.query<{ id: string }>(
    'select id from orders order by placed_at desc limit 1',
  );
  await page.goto(`/orders/${rows[0]!.id}`);
  await expect(heading(page, / paid$/)).toBeVisible();
});

test('lets a buyer who cancelled or was declined try again', async ({
  page,
}) => {
  const alert = page
    .getByRole('region', { name: 'Payment' })
    .getByRole('alert');

  await choose(page, 'Cancel');
  await expect(heading(page, /awaits payment$/)).toBeVisible();
  await expect(alert).toHaveText(/You left VNPay without paying/);
  await expect(page.getByText(/1[45]:\d\d left/)).toBeVisible();
  await expect(page.getByText('9704 1985 2619 1432 198')).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole('button', { name: 'Pay at VNPay' }).click();
  await expect(atVnpay(page)).toBeVisible();
  await choose(page, 'Card declined');
  await expect(alert).toHaveText(/could not complete the payment/);

  await page.getByRole('button', { name: 'Pay at VNPay' }).click();
  await choose(page, 'Pay');
  await expect(heading(page, / paid$/)).toBeVisible();
  expect(await stockOf('BOXNAVY-35')).toBe(9);
});

test('does not believe an address that somebody made up', async ({ page }) => {
  await choose(page, 'Cancel');
  await expect(heading(page, /awaits payment$/)).toBeVisible();
  const order = page.url().split('?')[0]!;
  const { rows } = await db.query<{ reference: string }>(
    'select reference from vnpay_payments order by started_at desc limit 1',
  );

  const result = new URLSearchParams({
    vnp_Amount: '52000000',
    vnp_ResponseCode: '00',
    vnp_TmnCode: 'E2ETESTS',
    vnp_TransactionStatus: '00',
    vnp_TxnRef: rows[0]!.reference,
    vnp_SecureHash: 'f'.repeat(128),
  });
  await page.goto(`/orders/vnpay?${result}`);

  await expect(page).toHaveURL(/\/track-order$/);
  await page.goto(order);
  await expect(heading(page, /awaits payment$/)).toBeVisible();
});
