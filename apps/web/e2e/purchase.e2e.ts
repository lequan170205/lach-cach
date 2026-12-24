import { expect, test } from '@playwright/test';
import {
  addToCart,
  checkOut,
  expectNoSidewaysScroll,
  fillContact,
  heading,
  phoneOf,
  setStock,
  stockOf,
} from './support';

test.beforeEach(async () => {
  await setStock('BOXNAVY-35', 10);
  await setStock('AKKO-9009', 10);
});

test('buys two products, then cancels the order', async ({ page }) => {
  await addToCart(page, 'kailh-box-navy');
  await addToCart(page, 'akko-9009-retro');
  await expect(page.getByTestId('cart-count')).toHaveText('2');

  await page.getByRole('link', { name: 'View cart' }).click();
  await page.getByRole('button', { name: 'One more Kailh BOX Navy' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('3');
  // 2 × 490,000 + 1,560,000 passes the free shipping threshold.
  await expect(page.getByText('Free', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Check out' }).click();
  await fillContact(page);
  await page.getByLabel(/Cash on delivery/).check();
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(
    page.getByRole('heading', { name: /^Order LC-\w+ received$/ }),
  ).toBeVisible();
  await expect(page.getByText(phoneOf(page))).toBeVisible();
  await expect(page.getByTestId('cart-count')).toBeHidden();
  expect(await stockOf('BOXNAVY-35')).toBe(8);
  expect(await stockOf('AKKO-9009')).toBe(9);

  await page.getByText('Cancel this order').click();
  await page.getByRole('button', { name: 'Yes, cancel the order' }).click();
  await expect(
    page.getByRole('heading', { name: /^Order LC-\w+ cancelled$/ }),
  ).toBeVisible();
  expect(await stockOf('BOXNAVY-35')).toBe(10);
});

test('points at each invalid field and keeps what was typed', async ({
  page,
}) => {
  await addToCart(page, 'kailh-box-navy');
  await page.goto('/checkout');
  await page.getByLabel('Recipient').fill('An Nguyen');
  await page.getByLabel('Phone number').fill('123');
  await page.getByLabel(/Cash on delivery/).check();
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(
    page.getByText(/Enter a Vietnamese mobile number/),
  ).toBeVisible();
  await expect(page.getByText(/Enter the full address/)).toBeVisible();
  await expect(page.getByLabel('Recipient')).toHaveValue('An Nguyen');
  await expect(page.getByLabel('Phone number')).toHaveValue('123');
  await expect(page.getByLabel(/Cash on delivery/)).toBeChecked();
  // On a phone the button is a long way below the first mistake.
  await expect(page.getByLabel('Phone number')).toBeFocused();
  await expect(page.getByLabel('Phone number')).toBeInViewport();
});

test('lets nobody take all there is of a product', async ({ page }) => {
  await setStock('BOXNAVY-35', 25);
  await addToCart(page, 'kailh-box-navy');
  await page.goto('/cart');
  for (let count = 2; count <= 12; count += 1) {
    await page.getByRole('button', { name: 'One more Kailh BOX Navy' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText(String(count));
  }
  await checkOut(page, 'Cash');
  await page.waitForURL('**/orders/*');

  await addToCart(page, 'kailh-box-navy');
  await checkOut(page, 'Cash');
  await expect(
    page.getByText(/One phone number can order 12 of the same product/),
  ).toBeInViewport();
  expect(await stockOf('BOXNAVY-35')).toBe(13);
});

test('explains it when someone else buys the last one first', async ({
  page,
}) => {
  await addToCart(page, 'kailh-box-navy');
  await page.goto('/checkout');
  await fillContact(page);
  await setStock('BOXNAVY-35', 0);
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByText(/Something sold out while/)).toBeVisible();
  await expect(page.getByText('Sold out', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Recipient')).toHaveValue('An Nguyen');
  await page.getByRole('link', { name: 'Edit cart' }).first().click();
  await expect(page.getByText(/Remove it to order the rest/)).toBeVisible();
});

test('does not order twice when the first answer was lost', async ({
  page,
  context,
}) => {
  await addToCart(page, 'kailh-box-navy');
  const cartBefore = await context.cookies();
  const order = async () => {
    await checkOut(page, 'Cash');
    await page.waitForURL('**/orders/*');
    return page.url();
  };

  const first = await order();
  // The browser never saw the answer, so it still holds the full cart.
  await context.addCookies(cartBefore);
  const second = await order();

  expect(second).toBe(first);
  expect(await stockOf('BOXNAVY-35')).toBe(9);
});

test('fits a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await addToCart(page, 'qwertykeys-neo80-v2');
  await expectNoSidewaysScroll(page);
  for (const path of [
    '/',
    '/products',
    '/builder',
    '/builder?kit=NEO80-BLUE&switch=RASPBERRY-36&keycap=GMK-OLIVIA',
    '/builder?step=kit',
    '/builder?kit=NEO80-BLUE&step=switches',
    '/builder/guide?kit=NEO80-BLUE',
    '/find',
    '/assembly',
    '/cart',
    '/checkout',
    '/track-order',
    '/shipping',
    '/returns',
    '/warranty',
    '/contact',
  ]) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await expectNoSidewaysScroll(page);
  }
});

test('keeps the page still while it loads', async ({ page }) => {
  // Long enough to show the text in another font first.
  await page.route('**/*.woff2', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await page.addInitScript(() => {
    const shifts = { total: 0 };
    Object.assign(window, { shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        shifts.total += (entry as unknown as { value: number }).value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  for (const path of [
    '/',
    '/products',
    '/products/kailh-box-navy',
    '/builder',
    '/builder?kit=NEO80-BLUE&switch=RASPBERRY-36&keycap=GMK-OLIVIA',
    '/builder/guide?kit=NEO80-BLUE&switch=RASPBERRY-36&keycap=GMK-OLIVIA',
    '/find',
  ]) {
    await page.goto(path, { waitUntil: 'networkidle' });
    const total = await page.evaluate(
      () => (window as unknown as { shifts: { total: number } }).shifts.total,
    );
    // What Google still calls good.
    expect(total, path).toBeLessThan(0.1);
  }
});

test('works while the scripts are still loading', async ({ page }) => {
  // The HTML is here, the bundles are not: a slow connection.
  await page.route('**/_next/static/**/*.js', (route) => route.abort());

  await page.goto('/products/kailh-box-navy');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByText('Added to your cart.')).toBeVisible();
  await page.goto('/cart');
  await page.getByRole('button', { name: 'One more Kailh BOX Navy' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('2');
  await checkOut(page, 'Cash');

  await expect(
    page.getByRole('heading', { name: /^Order LC-\w+ received$/ }),
  ).toBeVisible();
  expect(await stockOf('BOXNAVY-35')).toBe(8);
});

test('finds switches by words in any order, also misspelt', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  // On a phone, the field opens first.
  if (isMobile) {
    await page.getByRole('button', { name: 'Search products' }).click();
  }
  const field = page.getByRole('searchbox', { name: 'Search products' });
  if (isMobile) await expect(field).toBeFocused();
  await field.fill('red chery');
  await field.press('Enter');

  await expect(page).toHaveURL('/products?q=red+chery');
  await expect(
    page.getByRole('link', { name: 'Cherry MX Red' }).first(),
  ).toBeVisible();
  if (isMobile) {
    await expect(
      page.getByRole('button', { name: 'Search products' }),
    ).toHaveAttribute('aria-expanded', 'false');
  }
});

test('keeps an order in shape when a word is very long', async ({ page }) => {
  await addToCart(page, 'cherry-mx-red');
  await page.goto('/checkout');
  await fillContact(page);
  await page.getByLabel('Recipient').fill('W'.repeat(100));
  await page.getByLabel('Delivery address').fill('X'.repeat(300));
  await page.getByLabel(/note/i).fill('Y'.repeat(500));
  await page.getByLabel(/Cash/).check();
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(heading(page, /received/)).toBeVisible();
  await expectNoSidewaysScroll(page);
});
