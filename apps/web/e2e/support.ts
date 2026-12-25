import { expect, type APIRequestContext, type Page } from '@playwright/test';
import type { StaffRole } from '@shop/contracts';
import pg from 'pg';
import { API_KEY, DEMO_PASSWORD, EMAILS } from './credentials';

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
  await page.goto(`/products/${slug}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByText('Added to your cart.')).toBeVisible();
}

export async function checkOut(page: Page, payment: 'QR' | 'VNPay' | 'Cash') {
  await page.goto('/checkout');
  await fillContact(page);
  await page.getByLabel(new RegExp(payment)).check();
  await page.getByRole('button', { name: 'Place order' }).click();
}

const phones = new WeakMap<Page, string>();

/** One for every buyer, because a number may order only a few times an hour. */
export function phoneOf(buyer: Page): string {
  const digits = Math.random().toFixed(6).slice(2);
  const phone = phones.get(buyer) ?? `0912${digits}`;
  phones.set(buyer, phone);
  return phone;
}

export async function fillContact(page: Page) {
  await page.getByLabel('Recipient').fill('An Nguyen');
  await page.getByLabel('Phone number').fill(phoneOf(page));
  await page
    .getByLabel('Delivery address')
    .fill('12 Le Loi, District 1, Ho Chi Minh City');
}

/** On a phone the viewport grows with its content, so compare with the device. */
export async function expectNoSidewaysScroll(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
}

export const heading = (page: Page, name: string | RegExp) =>
  page.getByRole('heading', { level: 1, name });

export async function logIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

export async function enterAs(page: Page, role: StaffRole) {
  await page.goto('/admin/login');
  await logIn(page, EMAILS[role], DEMO_PASSWORD);
  await expect(heading(page, 'Overview')).toBeVisible();
}

/** The buyer stays on the order page. @returns the code of the order. */
export async function placeOrder(
  buyer: Page,
  payment: 'QR' | 'VNPay' | 'Cash',
) {
  await addToCart(buyer, 'kailh-box-navy');
  await checkOut(buyer, payment);
  const title = heading(buyer, /LC-[0-9A-Z]{8}/);
  await expect(title).toBeVisible();
  return /LC-[0-9A-Z]{8}/.exec(await title.innerText())![0];
}
