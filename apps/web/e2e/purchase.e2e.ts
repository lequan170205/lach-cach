import { expect, test } from '@playwright/test';
import {
  addToCart,
  checkOut,
  expectNoSidewaysScroll,
  fillContact,
  setStock,
  stockOf,
} from './support';

test.beforeEach(async () => {
  await setStock('NHIPDO-35', 10);
  await setStock('HAIDANG-CHERRY', 10);
});

test('buys two products, then cancels the order', async ({ page }) => {
  await addToCart(page, 'nhip-do');
  await addToCart(page, 'hai-dang');
  await expect(page.getByTestId('cart-count')).toHaveText('2');

  await page.getByRole('link', { name: 'Xem giỏ hàng' }).click();
  await page.getByRole('button', { name: 'Thêm một Nhịp Đỏ' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('3');
  // 2 × 175.000 + 850.000 passes the free shipping threshold.
  await expect(page.getByText('Miễn phí', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Đặt hàng' }).click();
  await fillContact(page);
  await page.getByLabel(/tiền mặt/).check();
  await page.getByRole('button', { name: 'Đặt hàng' }).click();

  await expect(
    page.getByRole('heading', { name: /^Đã nhận đơn LC-/ }),
  ).toBeVisible();
  await expect(page.getByText('0912345678')).toBeVisible();
  await expect(page.getByTestId('cart-count')).toBeHidden();
  expect(await stockOf('NHIPDO-35')).toBe(8);
  expect(await stockOf('HAIDANG-CHERRY')).toBe(9);

  await page.getByText('Hủy đơn này').click();
  await page.getByRole('button', { name: 'Xác nhận hủy đơn' }).click();
  await expect(
    page.getByRole('heading', { name: /^Đã hủy đơn LC-/ }),
  ).toBeVisible();
  expect(await stockOf('NHIPDO-35')).toBe(10);
});

test('points at each invalid field and keeps what was typed', async ({
  page,
}) => {
  await addToCart(page, 'nhip-do');
  await page.goto('/dat-hang');
  await page.getByLabel('Người nhận').fill('Nguyễn An');
  await page.getByLabel('Số điện thoại').fill('123');
  await page.getByLabel(/tiền mặt/).check();
  await page.getByRole('button', { name: 'Đặt hàng' }).click();

  await expect(page.getByText(/Nhập số di động Việt Nam/)).toBeVisible();
  await expect(page.getByText(/Nhập địa chỉ đầy đủ/)).toBeVisible();
  await expect(page.getByLabel('Người nhận')).toHaveValue('Nguyễn An');
  await expect(page.getByLabel('Số điện thoại')).toHaveValue('123');
  await expect(page.getByLabel(/tiền mặt/)).toBeChecked();
});

test('explains it when someone else buys the last one first', async ({
  page,
}) => {
  await addToCart(page, 'nhip-do');
  await page.goto('/dat-hang');
  await fillContact(page);
  await setStock('NHIPDO-35', 0);
  await page.getByRole('button', { name: 'Đặt hàng' }).click();

  await expect(page.getByText(/Có món vừa hết hàng/)).toBeVisible();
  await expect(page.getByText('Đã hết hàng', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Người nhận')).toHaveValue('Nguyễn An');
  await page.getByRole('link', { name: 'Sửa giỏ hàng' }).first().click();
  await expect(page.getByText(/Bỏ khỏi giỏ để đặt/)).toBeVisible();
});

test('does not order twice when the first answer was lost', async ({
  page,
  context,
}) => {
  await addToCart(page, 'nhip-do');
  const cartBefore = await context.cookies();
  const order = async () => {
    await checkOut(page, 'tiền mặt');
    await page.waitForURL('**/don-hang/*');
    return page.url();
  };

  const first = await order();
  // The browser never saw the answer, so it still holds the full cart.
  await context.addCookies(cartBefore);
  const second = await order();

  expect(second).toBe(first);
  expect(await stockOf('NHIPDO-35')).toBe(9);
});

test('fits a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await addToCart(page, 'dem-tkl');
  await expectNoSidewaysScroll(page);
  for (const path of [
    '/',
    '/san-pham',
    '/rap-phim',
    '/rap-phim?kit=DEMTKL-MIDNIGHT&switch=MOCNAU-35&keycap=CHONOI-CHERRY',
    '/gio-hang',
    '/dat-hang',
    '/tra-cuu-don',
    '/giao-hang',
    '/doi-tra',
    '/bao-hanh',
    '/lien-he',
  ]) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await expectNoSidewaysScroll(page);
  }
});

test('works while the scripts are still loading', async ({ page }) => {
  // The HTML is here, the bundles are not: a slow connection.
  await page.route('**/_next/static/**/*.js', (route) => route.abort());

  await page.goto('/san-pham/nhip-do');
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).click();
  await expect(page.getByText('Đã thêm vào giỏ.')).toBeVisible();
  await page.goto('/gio-hang');
  await page.getByRole('button', { name: 'Thêm một Nhịp Đỏ' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('2');
  await checkOut(page, 'tiền mặt');

  await expect(
    page.getByRole('heading', { name: /^Đã nhận đơn LC-/ }),
  ).toBeVisible();
  expect(await stockOf('NHIPDO-35')).toBe(8);
});
