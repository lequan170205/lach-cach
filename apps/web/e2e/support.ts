import { expect, type APIRequestContext, type Page } from '@playwright/test';
import pg from 'pg';
import { API_KEY } from './credentials';

const API_URL = `http://localhost:${process.env.E2E_API_PORT ?? 4100}`;

/** Shared by all test files, so none of them may close it. */
export const db = new pg.Pool({
  connectionString: process.env.TEST_DATABASE_URL,
  allowExitOnIdle: true,
});

export const setStock = (sku: string, available: number) =>
  db.query('update stock_items set available = $2 where sku = $1', [
    sku,
    available,
  ]);

export const stockOf = async (sku: string): Promise<number> => {
  const { rows } = await db.query<{ available: number }>(
    'select available from stock_items where sku = $1',
    [sku],
  );
  return rows[0]!.available;
};

/** Pays from outside the shop's pages, as a banking app would. */
export async function transfer(
  request: APIRequestContext,
  payment: { amountVnd: number; content: string },
) {
  const response = await request.post(`${API_URL}/sandbox-bank/transfers`, {
    headers: { 'X-Api-Key': API_KEY },
    data: payment,
  });
  expect(response.ok()).toBe(true);
}

export async function addToCart(page: Page, slug: string) {
  await page.goto(`/san-pham/${slug}`);
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).click();
  await expect(page.getByText('Đã thêm vào giỏ.')).toBeVisible();
}

export async function checkOut(page: Page, payment: 'QR' | 'tiền mặt') {
  await page.goto('/dat-hang');
  await fillContact(page);
  await page.getByLabel(new RegExp(payment)).check();
  await page.getByRole('button', { name: 'Đặt hàng' }).click();
}

export async function fillContact(page: Page) {
  await page.getByLabel('Người nhận').fill('Nguyễn An');
  await page.getByLabel('Số điện thoại').fill('0912 345 678');
  await page.getByLabel('Địa chỉ nhận hàng').fill('12 Lê Lợi, Quận 1, TP.HCM');
}

/** On a phone the viewport grows with its content, so compare with the device. */
export async function expectNoSidewaysScroll(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
}
