import type { StaffRole } from '@shop/contracts';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { EMAILS } from './credentials';
import {
  db,
  enterAs,
  expectNoSidewaysScroll,
  heading,
  logIn,
  placeOrder,
  setStock,
  stockOf,
  transfer,
} from './support';

const SKU = 'BOXNAVY-35';
/** Someone else, with a browser of their own. */
async function newPerson(browser: Browser, role: StaffRole): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await enterAs(page, role);
  return page;
}

async function openOrder(page: Page, code: string) {
  await page.goto('/admin/orders');
  await page.getByLabel('Search orders').fill(code);
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/q=/);
  await page.getByRole('main').getByRole('link', { name: code }).click();
  await expect(heading(page, code)).toBeVisible();
}

test.beforeEach(() => setStock(SKU, 10));

test('lets nobody in without the right password', async ({ page }) => {
  await page.goto('/admin/orders');
  await expect(heading(page, 'Admin login')).toBeVisible();
  // The form is the only way in.
  await expect(page.getByRole('button')).toHaveCount(1);

  await logIn(page, EMAILS.admin, 'not the password');

  await expect(page.getByText('Wrong email or password.')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue(EMAILS.admin);
});

test('is not advertised to customers', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);

  // No other site can put the admin pages in a frame and steal clicks.
  const response = await page.goto('/admin/login');
  expect(response!.headers()['content-security-policy']).toBe(
    "frame-ancestors 'none'",
  );
});

test('forgets the session on logging out', async ({ page }) => {
  await enterAs(page, 'staff');
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(heading(page, 'Admin login')).toBeVisible();

  await page.goto('/admin/products');
  await expect(heading(page, 'Admin login')).toBeVisible();
});

test('staff deliver an order while the buyer watches', async ({
  page: buyer,
  browser,
}) => {
  const code = await placeOrder(buyer, 'Cash');
  const staff = await newPerson(browser, 'staff');
  await openOrder(staff, code);
  await expectNoSidewaysScroll(staff);

  await staff.getByRole('button', { name: 'Handed to the courier' }).click();
  const deliver = staff.getByRole('button', {
    name: /^Delivered, collected ₫520,000/,
  });
  await expect(deliver).toBeVisible();
  await buyer.reload();
  await expect(heading(buyer, `Order ${code} is on its way`)).toBeVisible();
  await expect(buyer.getByText('Cancel this order')).toBeHidden();

  await deliver.click();
  await expect(staff.getByText('Delivered', { exact: true })).toBeVisible();
  await buyer.reload();
  await expect(heading(buyer, `Order ${code} delivered`)).toBeVisible();
});

test('takes back goods that nobody accepted', async ({
  page: buyer,
  browser,
}) => {
  const code = await placeOrder(buyer, 'Cash');
  expect(await stockOf(SKU)).toBe(9);
  const staff = await newPerson(browser, 'staff');
  await openOrder(staff, code);

  await staff.getByRole('button', { name: 'Handed to the courier' }).click();
  await staff.getByText('Not accepted by the customer').click();
  await staff.getByRole('button', { name: 'The items are back' }).click();

  await expect(staff.getByText('Returned')).toBeVisible();
  expect(await stockOf(SKU)).toBe(10);
});

test('says so when someone else was faster', async ({ page, browser }) => {
  const buyer = await (await browser.newContext()).newPage();
  const code = await placeOrder(buyer, 'Cash');
  await enterAs(page, 'staff');
  await openOrder(page, code);

  await buyer.getByText('Cancel this order').click();
  await buyer.getByRole('button', { name: 'Yes, cancel the order' }).click();
  await expect(heading(buyer, /^Order LC-\w+ cancelled$/)).toBeVisible();

  await page.getByRole('button', { name: 'Handed to the courier' }).click();
  await expect(
    page.getByText(/^This order was just changed somewhere else/),
  ).toBeVisible();
  await expect(page.getByText('Cancelled', { exact: true })).toBeVisible();
  expect(await stockOf(SKU)).toBe(10);
});

test('only an admin refunds, and it is on record', async ({
  page: buyer,
  browser,
  request,
}) => {
  const code = await placeOrder(buyer, 'QR');
  const content = await buyer.getByText(/^LC[0-9A-Z]{8}$/).innerText();
  // Pays twice by mistake.
  for (let paid = 0; paid < 2; paid++) {
    await transfer(request, { amountVnd: 520_000, content });
  }

  const staff = await newPerson(browser, 'staff');
  await openOrder(staff, code);
  await expect(
    staff.getByText(/Waiting for an admin to refund ₫520,000/),
  ).toBeVisible();
  await expect(staff.getByLabel('Transaction number')).toBeHidden();

  const admin = await newPerson(browser, 'admin');
  await openOrder(admin, code);
  await admin.getByLabel('Transaction number').fill('FT26357001');
  await admin.getByRole('button', { name: 'Record the refund' }).click();

  await expect(admin.getByRole('term').getByText('Refunded')).toBeVisible();
  await expect(admin.getByText(/transaction FT26357001$/)).toBeVisible();
  await buyer.reload();
  await expect(
    buyer.getByText(/We have sent ₫520,000 back to you/),
  ).toBeVisible();
});

test('staff see neither the revenue nor the audit log', async ({ page }) => {
  await enterAs(page, 'staff');
  await expect(page.getByText('To do')).toBeVisible();
  // What the server sends, including anything the page would not show.
  const response = await page.request.get('/admin');
  const html = await response.text();
  expect(html).toContain('To do');
  expect(html).not.toMatch(/revenue/i);
  await expect(page.getByRole('link', { name: 'Activity' })).toHaveCount(0);

  for (const path of ['/admin/activity', '/admin/products/new']) {
    await page.goto(path);
    await expect(heading(page, 'Page not found')).toBeVisible();
  }
});

test('the sales chart can be read with the keyboard', async ({ page }) => {
  await enterAs(page, 'admin');
  const chart = page.getByRole('slider', { name: 'Revenue by day' });
  await expect(chart).toHaveAttribute('aria-valuemax', '30');
  await expectNoSidewaysScroll(page);

  await chart.focus();
  await page.keyboard.press('Home');
  await expect(chart).toHaveAttribute('aria-valuenow', '1');
  await page.keyboard.press('ArrowRight');
  await expect(chart).toHaveAttribute('aria-valuenow', '2');
  await expect(chart).toHaveAttribute(
    'aria-valuetext',
    /: ₫[\d,]+, \d+ orders?$/,
  );

  await page.getByRole('link', { name: '7 days', exact: true }).click();
  await expect(chart).toHaveAttribute('aria-valuemax', '7');
});

test('counts stock up and down, but never below zero', async ({ page }) => {
  await enterAs(page, 'staff');
  await page.goto(`/admin/products?q=${SKU}`);
  await page
    .getByRole('main')
    .getByRole('link', { name: 'Kailh BOX Navy' })
    .click();
  await expect(heading(page, 'Kailh BOX Navy')).toBeVisible();
  // Staff count goods, they do not set prices.
  await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(
    0,
  );

  const row = page.getByRole('listitem').filter({ hasText: SKU });
  const adjust = async (change: string, reason: string) => {
    await row.getByRole('spinbutton').fill(change);
    await row.getByRole('combobox').selectOption(reason);
    await row.getByRole('button', { name: 'Adjust stock' }).click();
  };

  await adjust('20', 'Delivery');
  await expect(row.getByText('Saved, 30 left.')).toBeVisible();
  await adjust('-31', 'Damaged');
  await expect(row.getByText(/not that much in stock/)).toBeVisible();
  expect(await stockOf(SKU)).toBe(30);
});

test.describe('a new product', () => {
  // The audit log cannot be cleaned up, so every run needs its own product.
  const RUN = Date.now().toString(36);
  const NEW_NAME = `Early Mist ${RUN}`;
  const NEW_SLUG = `early-mist-${RUN}`;
  const NEW_SKU = `E2E-${RUN.toUpperCase()}`;
  const remove = async () => {
    await db.query('delete from products where slug = $1', [NEW_SLUG]);
    await db.query('delete from stock_items where sku = $1', [NEW_SKU]);
  };
  test.beforeEach(remove);
  test.afterEach(remove);

  test('goes on sale, changes its price and leaves the shop', async ({
    page,
    browser,
  }) => {
    await enterAs(page, 'admin');
    await page.goto('/admin/products');
    await page.getByRole('link', { name: 'Add product' }).click();
    await page.getByLabel('Name', { exact: true }).fill(NEW_NAME);
    await expect(page.getByLabel('Address')).toHaveValue(NEW_SLUG);
    await page.getByRole('button', { name: 'Create product' }).click();

    // Nothing is lost when something is missing.
    await expect(page.getByText('Enter a brand.')).toBeVisible();
    await expect(page.getByText('Enter a price above 0.')).toBeVisible();
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
      NEW_NAME,
    );

    await page.getByLabel('Brand').fill('Gateron');
    await page
      .getByLabel('Description')
      .fill('A smooth linear switch with a light spring.');
    await page.getByLabel('Status').selectOption('On sale');
    await page.getByLabel('Variant name').fill('Box of 35');
    await page.getByLabel('SKU').fill(NEW_SKU.toLowerCase());
    await page.getByLabel('Price (₫)').fill('250,000');
    await page.getByRole('button', { name: 'Create product' }).click();
    await expect(heading(page, NEW_NAME)).toBeVisible();
    await expectNoSidewaysScroll(page);

    const customer = await (await browser.newContext()).newPage();
    await customer.goto(`/products/${NEW_SLUG}`);
    await expect(customer.getByText('250,000')).toBeVisible();
    await expect(customer.getByText('Sold out').first()).toBeVisible();

    await page.getByLabel('Price (₫)').fill('199000');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText(/^Saved\. Customers see/)).toBeVisible();
    await expect(
      page.getByText(`Price of ${NEW_SKU}: ₫250,000 → ₫199,000`),
    ).toBeVisible();
    await customer.reload();
    await expect(customer.getByText('199,000')).toBeVisible();

    await page.getByLabel('Status').selectOption('Discontinued');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText(/^Status: On sale → /)).toBeVisible();
    await customer.reload();
    await expect(customer.getByText('199,000')).toBeHidden();
  });

  test('takes no input until the page is ready for it', async ({ page }) => {
    const { rows } = await db.query<{ id: string }>(
      `select id from products where slug = 'kailh-box-navy'`,
    );
    await enterAs(page, 'admin');
    const slowNetwork = Promise.withResolvers<void>();
    await page.route('**/_next/static/**/*.js*', async (route) => {
      await slowNetwork.promise;
      await route.continue();
    });
    await page.goto(`/admin/products/${rows[0]!.id}`, {
      waitUntil: 'commit',
    });
    const description = page.getByLabel('Description');
    await expect(description).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Save changes' }),
    ).toBeDisabled();

    slowNetwork.resolve();
    await description.fill('Rewritten');
    await expect(description).toHaveValue('Rewritten');
  });

  test('is not overwritten by someone with an older copy', async ({
    page,
    browser,
  }) => {
    const { rows } = await db.query<{ id: string }>(
      `select id from products where slug = 'kailh-box-navy'`,
    );
    const path = `/admin/products/${rows[0]!.id}`;
    await enterAs(page, 'admin');
    await page.goto(path);
    const description = page.getByLabel('Description');
    const original = await description.inputValue();

    const colleague = await newPerson(browser, 'admin');
    await colleague.goto(path);
    await colleague.getByLabel('Description').fill(`${original} New in.`);
    await colleague.getByRole('button', { name: 'Save changes' }).click();
    await expect(colleague.getByText(/^Saved\./)).toBeVisible();

    await description.fill('The old one');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText(/someone else has just edited/)).toBeVisible();
    await page
      .getByRole('button', { name: 'Reload the latest version' })
      .click();
    await expect(description).toHaveValue(`${original} New in.`);

    await description.fill(original);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText(/^Saved\./)).toBeVisible();
  });
});
