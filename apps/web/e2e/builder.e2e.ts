import { expect, test, type Page } from '@playwright/test';
import { setStock } from './support';

const COMPLETE =
  '/builder?kit=Q1MAX-BLACK&switch=RASPBERRY-36&keycap=KCXDA-RETRO';

// 5,450,000 + 819,000 + 1,190,000
const TOTAL = /₫7,459,000/;

test.beforeEach(async () => {
  for (const sku of [
    ...['Q1MAX-BLACK', 'TOFU60-BLACK', 'KCXDA-RETRO', 'AKKO-9009'],
    ...['RASPBERRY-36', 'RASPBERRY-90', 'NEO65-RETRO', 'NKCREAM-35'],
  ]) {
    await setStock(sku, 25);
  }
});

/** How loud each sound was that the page has played so far. */
async function recordSounds(page: Page) {
  await page.addInitScript(() => {
    const peaks: number[] = [];
    Object.assign(window, { peaks });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, from = 0, length) {
      const { sampleRate } = this.buffer!;
      const samples = this.buffer!.getChannelData(0).subarray(
        from * sampleRate,
        (from + length!) * sampleRate,
      );
      peaks.push(samples.reduce((max, each) => Math.max(max, each), 0));
      return start.call(this, when, from, length);
    };
  });
  return () =>
    page.evaluate(() => (window as unknown as { peaks: number[] }).peaks);
}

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

  await part(page, 'Keychron Q1 Max, Carbon Black').click();
  await expect(bill(page)).toContainText('Keychron Q1 Max, Carbon Black');
  await part(page, 'NuPhy Raspberry').click();
  await expect(bill(page)).toContainText('82 keys: 1 box of 90, 8 spare');
  await expect(bill(page)).toContainText('Choose keycaps');
  await part(page, 'Keychron XDA Retro').click();
  await expect(page).toHaveURL(COMPLETE);
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByText('Added everything to your cart.')).toBeVisible();
  await expect(page.getByTestId('build-total')).toHaveText(TOTAL);
  await expect(page.getByTestId('cart-count')).toHaveText('3');
  await page.getByRole('link', { name: 'View cart' }).click();
  await expect(page.getByRole('main')).toContainText(TOTAL);
});

test('starts from a keyboard on the home page', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await page.getByRole('button', { name: 'Akko 9009 Retro' }).click();
  await expect(page.getByText('Neo65, Retro White')).toBeVisible();
  await page
    .getByRole('button', { name: 'Hear the Cherry MX Brown switch' })
    .click();
  await page.getByRole('link', { name: 'Open this build' }).click();

  await expect(page).toHaveURL(
    '/builder?kit=NEO65-RETRO&switch=NKCREAM-35&keycap=AKKO-9009',
  );
  await expect(bill(page)).toContainText('Neo65, Retro White');
  expect(errors).toEqual([]);
});

test('leaves out what does not fit, and says why', async ({ page }) => {
  await page.goto(COMPLETE);
  await part(page, 'Tofu60 Redux').click();

  await expect(bill(page)).toContainText(
    'Removed Keychron XDA Retro. Not enough keys for a 60% layout.',
  );
  await expect(part(page, 'Keychron XDA Retro')).toHaveCount(0);
  // What fits is listed first.
  await expect(
    page
      .getByRole('region', { name: 'Keycaps' })
      .getByRole('heading', { level: 3 })
      .last(),
  ).toHaveText('Keychron XDA Retro');
  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeHidden();

  // Going back to the kit brings the keycaps back.
  await part(page, 'Keychron Q1 Max, Carbon Black').click();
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
    'Keychron Q1 Max, Carbon Black',
    /5,450,000/,
    /^NuPhy Raspberry82 keys/,
    /819,000/,
    /^Keychron XDA Retro/,
    /1,190,000/,
    TOTAL,
  ]);
  await expect(friend).toHaveTitle(
    'Keychron Q1 Max + NuPhy Raspberry + Keychron XDA Retro | Lach Cach',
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
  await page.goto('/builder?kit=NOT-SOLD&switch=RASPBERRY-36');

  await expect(
    page.getByText('1 part in this link is no longer on sale.'),
  ).toBeVisible();
  await expect(bill(page)).toContainText('NuPhy Raspberry');
});

test('works around boxes that are sold out', async ({ page }) => {
  await setStock('RASPBERRY-90', 0);
  await page.goto(COMPLETE);
  await expect(bill(page)).toContainText('82 keys: 3 boxes of 36');

  await setStock('RASPBERRY-36', 2);
  await page.reload();
  await expect(bill(page)).toContainText(
    'NuPhy Raspberry is sold out. Pick something else to order the whole build.',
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
  await page.getByRole('button', { name: 'Akko 9009 Retro' }).click();

  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeVisible();
});

test('starts from a product', async ({ page }) => {
  await page.goto('/products/nuphy-raspberry');
  await page.getByRole('link', { name: 'Build with these switches' }).click();

  await expect(page).toHaveURL('/builder?switch=RASPBERRY-36');
  await expect(bill(page)).toContainText('NuPhy Raspberry');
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
  await expect(page.getByText(/real NuPhy Raspberry switches/)).toBeVisible();
  // Plays a few keys by itself.
  await expect(pressed).toHaveCount(1);
  // The space bar is a key here. It neither scrolls nor presses the button.
  await page.keyboard.press('Space');
  await expect(page.getByText(/real NuPhy Raspberry switches/)).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole('button', { name: 'Turn the sound off' }).click();
  await expect(pressed).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('plays the switch in the kit that is chosen', async ({ page }) => {
  const played = await recordSounds(page);
  await page.goto('/products/cherry-mx-red');
  const files = ['leobog-hi75', 'cherry-mx-red'].map((name) =>
    page.waitForResponse(`**/sounds/${name}.flac?v=*`),
  );
  await page.getByRole('button', { name: 'Turn the sound on' }).click();
  for (const file of files) expect((await file).status()).toBe(200);
  await expect(page.getByText(/You hear a real LEOBOG Hi75/)).toBeVisible();
  await expect(page.getByText(/recorded by Mechvibes/)).toBeVisible();

  // The demo types ten keys. Each one sounds on both ways, and each time the
  // keyboard and the switch are played together.
  await expect.poll(async () => (await played()).length).toBe(40);
  expect(Math.min(...(await played()))).toBeGreaterThan(0.05);

  const plastic = page.waitForResponse('**/sounds/ikki68-aurora.flac?v=*');
  await page.getByRole('button', { name: 'AULA F75' }).click();
  expect((await plastic).status()).toBe(200);
  await expect(
    page.getByText(/real ikki68 Aurora.*because it is built like this kit/),
  ).toBeVisible();
  // Types again, to hear the difference at once.
  await expect.poll(async () => (await played()).length).toBe(80);
});

test('works while the scripts are still loading', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', (route) => route.abort());

  await page.goto('/builder?switch=RASPBERRY-36&keycap=KCXDA-RETRO');
  await part(page, 'Keychron Q1 Max, Carbon Black').click();
  await expect(bill(page)).toContainText('82 keys');
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('3');
});
