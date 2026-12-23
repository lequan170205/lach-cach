import { expect, test, type Page } from '@playwright/test';
import { setStock } from './support';

const COMPLETE =
  '/builder?kit=SKY75-GRAPHITE&switch=TIMBERBROWN-35&keycap=FLOATINGMARKET-CHERRY';

// 3,390,000 + 245,000 + 469,000 + 890,000
const TOTAL = /₫4,994,000/;

test.beforeEach(async () => {
  for (const sku of [
    ...['SKY75-GRAPHITE', 'CANOE60-WHITE', 'FLOATINGMARKET-CHERRY'],
    ...['TIMBERBROWN-35', 'TIMBERBROWN-70', 'CLOUD65L-INK', 'SNAPPYBLUE-35'],
  ]) {
    await setStock(sku, 25);
  }
});

const bill = (page: Page) => page.getByRole('region', { name: 'Your build' });
const part = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true });

test('builds a keyboard and puts all of it into the cart', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Keyboard Builder' })
    .click();
  await expect(bill(page)).toContainText('Choose a kit, switches and keycaps');

  await part(page, 'Sky 75, Graphite').click();
  await expect(bill(page)).toContainText('Sky 75, Graphite');
  await part(page, 'Timber Brown').click();
  await expect(bill(page)).toContainText(
    '82 keys: 1 box of 35 and 1 box of 70, 23 spare',
  );
  await expect(bill(page)).toContainText('Choose keycaps');
  await part(page, 'Floating Market').click();
  await expect(page).toHaveURL(COMPLETE);
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByText('Added everything to your cart.')).toBeVisible();
  await expect(page.getByTestId('build-total')).toHaveText(TOTAL);
  await expect(page.getByTestId('cart-count')).toHaveText('4');
  await page.getByRole('link', { name: 'View cart' }).click();
  await expect(page.getByRole('main')).toContainText(TOTAL);
});

test('starts from a keyboard on the home page', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await page.getByRole('button', { name: 'Floating Market' }).click();
  await expect(page.getByText('Cloud 65 Lite, Ink')).toBeVisible();
  await page.getByRole('button', { name: 'Hear the Chestnut switch' }).click();
  await page.getByRole('link', { name: 'Open this build' }).click();

  await expect(page).toHaveURL(
    '/builder?kit=CLOUD65L-INK&switch=SNAPPYBLUE-35&keycap=FLOATINGMARKET-CHERRY',
  );
  await expect(bill(page)).toContainText('Cloud 65 Lite, Ink');
  expect(errors).toEqual([]);
});

test('leaves out what does not fit, and says why', async ({ page }) => {
  await page.goto(COMPLETE);
  await part(page, 'Canoe 60').click();

  await expect(bill(page)).toContainText(
    'Removed Timber Brown. This kit only takes 3-pin switches.',
  );
  await expect(part(page, 'Timber Brown')).toHaveCount(0);
  // What fits is listed first.
  await expect(
    page
      .getByRole('region', { name: 'Switch' })
      .getByRole('heading', { level: 3 })
      .first(),
  ).toHaveText('Snappy Blue');
  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeHidden();

  // Going back to the kit brings the switch back.
  await part(page, 'Sky 75, Graphite').click();
  await expect(bill(page)).toContainText('82 keys');
  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeVisible();
});

test('opens the same keyboard from a shared link', async ({
  page,
  context,
  browser,
  request,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(COMPLETE);
  await page.getByRole('button', { name: 'Share this build' }).click();
  await expect(page.getByText('Link copied.')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const friend = await (await browser.newContext()).newPage();
  await friend.goto(link);
  await expect(bill(friend).getByRole('definition')).toHaveText([
    'Sky 75, Graphite',
    /3,390,000/,
    /^Timber Brown82 keys/,
    /714,000/,
    /^Floating Market/,
    /890,000/,
    TOTAL,
  ]);
  await expect(friend).toHaveTitle(
    'Sky 75 + Timber Brown + Floating Market | Lach Cach',
  );

  // The picture that a chat app shows with the link.
  const image = await friend
    .locator('meta[property="og:image"]')
    .getAttribute('content');
  const { pathname, search } = new URL(image!);
  const picture = await request.get(pathname + search);
  expect(picture.headers()['content-type']).toBe('image/png');
  expect((await picture.body()).length).toBeGreaterThan(10_000);
  await friend.context().close();
});

test('explains a link with a part that is no longer sold', async ({ page }) => {
  await page.goto('/builder?kit=NOT-SOLD&switch=TIMBERBROWN-35');

  await expect(
    page.getByText('1 part in this link is no longer on sale.'),
  ).toBeVisible();
  await expect(bill(page)).toContainText('Timber Brown');
});

test('works around boxes that are sold out', async ({ page }) => {
  await setStock('TIMBERBROWN-70', 0);
  await page.goto(COMPLETE);
  await expect(bill(page)).toContainText('82 keys: 3 boxes of 35');

  await setStock('TIMBERBROWN-35', 2);
  await page.reload();
  await expect(bill(page)).toContainText(
    'Timber Brown is sold out. Pick something else to order the whole build.',
  );
});

test('chooses for someone who cannot', async ({ page }) => {
  await page.goto('/builder');
  await page.getByRole('button', { name: 'Pick a build for me' }).click();

  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeVisible();
});

test('starts from a keyboard the shop put together', async ({ page }) => {
  await page.goto('/builder');
  await page.getByRole('button', { name: 'Floating Market' }).click();

  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeVisible();
});

test('starts from a product', async ({ page }) => {
  await page.goto('/products/timber-brown');
  await page.getByRole('link', { name: 'Build with these switches' }).click();

  await expect(page).toHaveURL('/builder?switch=TIMBERBROWN-35');
  await expect(bill(page)).toContainText('Timber Brown');
});

test('types along, with sound', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto(COMPLETE);
  const pressed = page.locator('.key[data-pressed="true"]');

  // Keys count from the moment the scripts have loaded.
  await expect(async () => {
    await page.keyboard.down('KeyA');
    await expect(pressed).toHaveCount(1, { timeout: 500 });
  }).toPass();
  await page.keyboard.up('KeyA');
  await expect(pressed).toHaveCount(0);

  await page.getByRole('button', { name: 'Hear how it sounds' }).click();
  await expect(page.getByText(/The sound is simulated/)).toBeVisible();
  // Plays a few keys by itself.
  await expect(pressed).toHaveCount(1);
  // The space bar is a key here. It neither scrolls nor presses the button.
  await page.keyboard.press('Space');
  await expect(page.getByText(/The sound is simulated/)).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole('button', { name: 'Turn the sound off' }).click();
  await expect(pressed).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('works while the scripts are still loading', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', (route) => route.abort());

  await page.goto(
    '/builder?switch=TIMBERBROWN-35&keycap=FLOATINGMARKET-CHERRY',
  );
  await part(page, 'Sky 75, Graphite').click();
  await expect(bill(page)).toContainText('82 keys');
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('4');
});
