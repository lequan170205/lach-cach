import { expect, test } from '@playwright/test';
import {
  db,
  enterAs,
  expectNoSidewaysScroll,
  heading,
  phoneOf,
  placeOrder,
  setStock,
} from './support';

test.beforeEach(() => setStock('BOXNAVY-35', 10));

test('finds an order again by its code and phone number', async ({ page }) => {
  const code = await placeOrder(page, 'Cash');
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Track an order' })
    .click();

  await page.getByLabel('Order code').fill(code.toLowerCase());
  await page.getByLabel('Phone number on the order').fill('0987 654 321');
  await page.getByRole('button', { name: 'Find order' }).click();
  await expect(page.getByText(/No order matches/)).toBeVisible();

  // What was typed is still there, so only the mistake needs fixing.
  await expect(page.getByLabel('Order code')).toHaveValue(code.toLowerCase());
  await page.getByLabel('Phone number on the order').fill(phoneOf(page));
  await page.getByRole('button', { name: 'Find order' }).click();
  await expect(heading(page, new RegExp(code))).toBeVisible();
});

test('brings a question to the staff', async ({ page, browser }) => {
  // A phone number may send only a few messages an hour.
  await db.query('delete from messages');
  const question = `When will the Holy Panda X be back? ${crypto.randomUUID()}`;
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Enter your name.')).toBeVisible();

  await page.getByLabel('Your name').fill('An Nguyen');
  await page.getByLabel('Phone number').fill('0912 345 678');
  await page.getByLabel('How can we help?').fill(question);
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('We got your message')).toBeVisible();

  const staff = await (await browser.newContext()).newPage();
  await enterAs(staff, 'staff');
  await staff.getByRole('link', { name: /Messages to answer/ }).click();
  const message = staff.getByRole('listitem').filter({ hasText: question });
  await message.getByRole('button', { name: 'Mark as answered' }).click();
  await expect(message).toHaveCount(0);
  await staff.getByRole('link', { name: 'All' }).click();
  await expect(message).toContainText('Answered by');
  await staff.setViewportSize({ width: 360, height: 740 });
  await expectNoSidewaysScroll(staff);
});

test('works on support pages while the scripts are loading', async ({
  page,
}) => {
  await page.route('**/_next/static/**/*.js', (route) => route.abort());
  await page.goto('/track-order');
  await page.getByLabel('Order code').fill('LC-00000000');
  await page.getByLabel('Phone number on the order').fill('0912345678');
  await page.getByRole('button', { name: 'Find order' }).click();

  await expect(page.getByText(/No order matches/)).toBeVisible();
});

test('tells search engines and chat apps what a page is', async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const path of [
    '/products/kailh-box-navy',
    '/builder',
    '/find',
    '/returns',
  ]) {
    expect(sitemap).toContain(`${path}</loc>`);
  }
  expect(await (await request.get('/robots.txt')).text()).toContain(
    'Disallow: /admin',
  );

  for (const [path, title] of [
    ['/', /Lach Cach/],
    ['/products/kailh-box-navy', /Kailh BOX Navy/],
    ['/warranty', /Warranty/],
  ] as const) {
    await page.goto(path);
    const property = (name: string) =>
      page.locator(`meta[property="og:${name}"]`).getAttribute('content');
    expect(await property('title')).toMatch(title);
    const picture = await request.get(
      new URL((await property('image'))!).pathname,
    );
    expect(picture.headers()['content-type']).toBe('image/png');
  }
});
