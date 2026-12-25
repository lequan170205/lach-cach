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
const step = (
  page: Page,
  name: 'Kit' | 'Switches' | 'Keycaps' | 'Sound' | 'Finish',
) =>
  page
    .getByRole('navigation', { name: 'Steps' })
    .getByRole('link', { name: new RegExp(`^${name}`) });
const total = (page: Page) => page.getByTestId('build-total');

test('builds a keyboard and puts all of it into the cart', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Keyboard Builder' })
    .click();

  await part(page, 'Keychron Q1 Max, Carbon Black').click();
  await expect(total(page)).toHaveText(/5,450,000/);
  await page.getByRole('link', { name: 'Next: switches' }).click();
  await part(page, 'NuPhy Raspberry').click();
  await page.getByRole('link', { name: 'Next: keycaps' }).click();
  await part(page, 'Keychron XDA Retro').click();
  await expect(total(page)).toHaveText(TOTAL);
  await page.getByRole('link', { name: 'Next: sound' }).click();
  await page.getByRole('link', { name: 'Next: finish' }).click();

  await expect(bill(page)).toContainText('81 keys: 1 box of 90, 9 spare');
  await expect(page).toHaveURL(`${COMPLETE}&step=finish`);
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByText('Added everything to your cart.')).toBeVisible();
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
  await step(page, 'Kit').click();
  await part(page, 'Tofu60 Redux').click();
  await step(page, 'Keycaps').click();
  await expect(part(page, 'Keychron XDA Retro')).toHaveCount(0);
  // What fits is listed first.
  await expect(
    page
      .getByRole('region', { name: 'Keycaps' })
      .getByRole('heading', { level: 3 })
      .last(),
  ).toHaveText('Keychron XDA Retro');

  await step(page, 'Finish').click();
  await expect(bill(page)).toContainText(
    'Removed Keychron XDA Retro. Not enough keys for a 60% layout.',
  );
  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeHidden();

  // Going back to the kit brings the keycaps back.
  await step(page, 'Kit').click();
  await part(page, 'Keychron Q1 Max, Carbon Black').click();
  await step(page, 'Finish').click();
  await expect(bill(page)).toContainText('81 keys');
  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeVisible();
});

test('keeps a part if the next step is opened right after it', async ({
  page,
}) => {
  // Before the scripts have loaded, these are plain links.
  await page.goto(`${COMPLETE}&step=kit`, { waitUntil: 'networkidle' });
  const kit = await part(page, 'Tofu60 Redux').elementHandle();
  const finish = await step(page, 'Finish').elementHandle();
  // Both before the page can show the first.
  await page.evaluate(
    ([one, other]) => {
      (one as HTMLElement).click();
      (other as HTMLElement).click();
    },
    [kit, finish],
  );
  await expect(bill(page)).toContainText('Tofu60 Redux');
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
    /^NuPhy Raspberry81 keys/,
    /819,000/,
    /^Keychron XDA Retro/,
    /1,190,000/,
  ]);
  await expect(total(friend)).toHaveText(TOTAL);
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
  await step(page, 'Finish').click();
  await expect(bill(page)).toContainText('NuPhy Raspberry');
});

test('works around boxes that are sold out', async ({ page }) => {
  await setStock('RASPBERRY-90', 0);
  await page.goto(COMPLETE);
  await expect(bill(page)).toContainText('81 keys: 3 boxes of 36');

  await setStock('RASPBERRY-36', 2);
  await page.reload();
  await expect(bill(page)).toContainText('Sold out');
  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeHidden();
  await expect(
    page.getByRole('link', { name: 'Choose other switches' }),
  ).toBeVisible();
});

test('narrows the kits down', async ({ page }) => {
  await page.goto('/builder?step=kit');
  const kits = page
    .getByRole('region', { name: 'Kit', exact: true })
    .getByRole('heading', { level: 3 });
  await expect(kits).toHaveCount(30);

  await page.getByRole('button', { name: 'TKL' }).click();
  await expect(kits).toHaveCount(7);
  await page.getByRole('button', { name: 'With a knob' }).click();
  await expect(kits).toHaveText(['Keychron V3 Max', 'Keychron Q3 Max']);
  await page.getByRole('button', { name: '60%' }).click();
  await page.getByRole('button', { name: 'TKL' }).click();
  await page.getByRole('button', { name: 'Clear the filters' }).click();
  await expect(kits).toHaveCount(30);
});

test('plays a switch without choosing it', async ({ page }) => {
  const played = await recordSounds(page);
  await page.goto('/builder?kit=Q1MAX-BLACK');
  await page.getByRole('button', { name: 'Listen to Cherry MX Blue' }).click();

  // Seven keys go down and up, each with the keyboard around the switch.
  await expect.poll(async () => (await played()).length).toBe(28);
  await expect(page).toHaveURL('/builder?kit=Q1MAX-BLACK');
});

test('says so when the sound cannot be loaded', async ({ page }) => {
  const played = await recordSounds(page);
  await page.route('**/sounds/**', (route) => route.abort());
  await page.goto('/builder?kit=Q1MAX-BLACK');
  const message = page.getByText('The sound could not be loaded.');
  const listen = page.getByRole('button', { name: 'Listen to Cherry MX Blue' });
  await listen.click();
  await expect(message).toBeVisible();
  await expect(listen).toHaveAttribute('aria-pressed', 'false');

  await page.goto('/mounts');
  await page.getByRole('button', { name: 'Listen to the Tray mount' }).click();
  await expect(message).toBeVisible();

  await page.goto('/products/cherry-mx-red');
  await page.getByRole('button', { name: 'Turn the sound on' }).click();
  await expect(message).toBeVisible();
  const button = page.getByRole('button', { name: 'Turn the sound on' });
  await expect(button).toHaveAttribute('aria-pressed', 'false');

  // It works again as soon as the connection does.
  await page.unroute('**/sounds/**');
  await button.click();
  await expect(message).toBeHidden();
  await expect.poll(async () => (await played()).length).toBeGreaterThan(10);
});

test('plays a change after the sound of the build has failed', async ({
  page,
}) => {
  const played = await recordSounds(page);
  await page.route('**/sounds/**', (route) => route.abort());
  await page.goto(`${COMPLETE}&step=sound`);
  await page.getByRole('button', { name: 'Sound of this build' }).click();
  await expect(page.getByText('The sound could not be loaded.')).toBeVisible();

  await page.unroute('**/sounds/**');
  await part(page, 'Brass').click();
  await expect.poll(async () => (await played()).length).toBe(28);
});

test('does not repeat the same space bar', async ({ page }) => {
  await page.addInitScript(() => {
    const starts: number[] = [];
    Object.assign(window, { starts });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, from = 0, length) {
      starts.push(from);
      return start.call(this, when, from, length);
    };
  });
  const starts = () =>
    page.evaluate(() => (window as unknown as { starts: number[] }).starts);
  await page.goto('/products/aula-f75');
  await page.getByRole('button', { name: 'Turn the sound on' }).click();
  // The name of the shop is typed first: ten keys, down and up.
  await expect.poll(async () => (await starts()).length).toBe(40);

  for (let i = 0; i < 3; i++) await page.keyboard.press('Space');
  await expect.poll(async () => (await starts()).length).toBe(52);
  // Down and up, each with the keyboard first and then the switch.
  const presses = (await starts()).slice(40).filter((_, i) => i % 4 === 0);
  expect(new Set(presses).size).toBe(3);
});

test('changes what is inside the keyboard, and hears it', async ({ page }) => {
  const played = await recordSounds(page);
  await page.goto(COMPLETE);
  await step(page, 'Sound').click();
  await expect(
    page.getByText(/This kit comes with polycarbonate/),
  ).toBeVisible();

  await part(page, 'Brass').click();
  await expect.poll(async () => (await played()).length).toBeGreaterThan(10);
  const plate = page.getByRole('region', { name: 'Plate', exact: true });
  await expect(plate.getByRole('status')).toHaveText(/^rings longer$/i);
  await page
    .getByRole('region', { name: 'Foam', exact: true })
    .getByRole('link', { name: 'None' })
    .click();
  await expect(page).toHaveURL(`${COMPLETE}&sound=brass.no-foam&step=sound`);

  // It stays with the build, also after another part.
  await step(page, 'Keycaps').click();
  await part(page, 'Domikey Dolch').click();
  await expect(page).toHaveURL(/keycap=DOMIKEY-DOLCH&sound=brass\.no-foam/);
  await step(page, 'Sound').click();
  await page.getByRole('link', { name: 'As it comes' }).click();
  await expect(page).not.toHaveURL(/sound=/);
});

test('mounts the kit another way', async ({ page }) => {
  const played = await recordSounds(page);
  await page.goto('/builder?kit=NEO65-NAVY&switch=MXRED-45&step=sound');
  const mount = page.getByRole('region', { name: 'Mount', exact: true });
  await mount.getByRole('link', { name: 'O-ring mount' }).click();
  await expect.poll(async () => (await played()).length).toBeGreaterThan(10);
  await expect(page).toHaveURL(/sound=o-ring/);
  await expect(
    mount.getByRole('img', { name: /^O-ring mount, cut through/ }),
  ).toBeVisible();

  // It is part of what has to be done.
  await step(page, 'Finish').click();
  await expect(page.getByText('You chose the O-ring mount')).toBeVisible();
  await page.getByRole('link', { name: 'See the building guide' }).click();
  await expect(
    page.getByRole('heading', { name: '2. Change to the O-ring mount' }),
  ).toBeVisible();
});

test('explains and plays every mount', async ({ page }) => {
  const played = await recordSounds(page);
  await page.goto('/mounts');
  const listen = page.getByRole('button', { name: /^Listen to the/ });
  await expect(listen).toHaveCount(11);
  await page.getByRole('button', { name: 'Listen to the Tray mount' }).click();
  await expect.poll(async () => (await played()).length).toBe(28);

  const gasket = page.locator('#gasket');
  await gasket.getByRole('link', { name: /more$/ }).click();
  await expect(page).toHaveURL('/products?kind=keyboard-kit&mount=gasket');
  await expect(page.getByText('20 products, gasket mount')).toBeVisible();
});

test('plays keycaps and kits without choosing them', async ({ page }) => {
  const played = await recordSounds(page);
  await page.goto(`${COMPLETE}&step=keycaps`);
  await page.getByRole('button', { name: 'Listen to Domikey Dolch' }).click();
  await expect.poll(async () => (await played()).length).toBe(28);
  await step(page, 'Kit').click();
  await page.getByRole('button', { name: 'Listen to Neo75' }).click();
  await expect.poll(async () => (await played()).length).toBe(56);
  await expect(page).toHaveURL(`${COMPLETE}&step=kit`);
});

test('checks a build with parts that the customer has already', async ({
  page,
}) => {
  await page.goto('/builder?kit=Q1MAX-BLACK&step=switches');
  await page.getByRole('link', { name: 'I already have switches' }).click();
  await page.getByRole('link', { name: 'Next: keycaps' }).click();
  await page.getByRole('link', { name: 'I already have keycaps' }).click();
  await page.getByRole('link', { name: 'Next: sound' }).click();
  await page.getByRole('link', { name: 'Next: finish' }).click();

  await expect(bill(page)).toContainText('Your own switches');
  await expect(
    page.getByRole('heading', { name: 'Have 81 switches ready' }),
  ).toBeVisible();
  await expect(page.getByText(/1\.75u right Shift/)).toBeVisible();
  // Nobody can test a keyboard of which half is somewhere else.
  await expect(
    page.getByRole('link', { name: 'Built and tested' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});

test('orders a keyboard that the shop builds', async ({ page }) => {
  await page.goto(COMPLETE);
  await page.getByRole('link', { name: /^Built and tested/ }).click();
  await expect(total(page)).toHaveText(/7,709,000/);
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('4');
  await page.getByRole('link', { name: 'View cart' }).click();
  await expect(page.getByRole('link', { name: 'Check out' })).toBeVisible();

  // Without the kit there is nothing to build.
  await page
    .getByRole('button', { name: 'Remove Keychron Q1 Max from the cart' })
    .click();
  await expect(
    page.getByText('1 keyboard to build, but no kit for it.'),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Check out' })).toHaveCount(0);
});

test('compares the builds that were saved', async ({ page }) => {
  await page.goto(COMPLETE);
  await page.getByRole('button', { name: 'Save it' }).click();
  await page.goto('/builder?kit=TOFU60-BLACK&switch=own&keycap=own');
  await page.getByRole('button', { name: 'Save it' }).click();
  // They stay on the device.
  await page.goto('/builder');
  await page.getByRole('button', { name: 'Saved (2)' }).click();

  const table = page.getByRole('dialog', { name: 'Compare your builds' });
  await expect(table.getByRole('row', { name: /^Kit/ })).toContainText(
    'Tofu60 Redux',
  );
  await expect(table.getByRole('row', { name: /^Switches/ })).toContainText(
    'Your own',
  );
  await table.getByRole('button', { name: 'Remove' }).first().click();
  await table.getByRole('link', { name: 'Open' }).click();
  await expect(table).toBeHidden();
  await expect(bill(page)).toContainText('Keychron Q1 Max, Carbon Black');
});

test('explains how to put this keyboard together', async ({ page }) => {
  await page.goto(COMPLETE);
  await page.getByRole('link', { name: 'See the building guide' }).click();

  await expect(
    page.getByRole('heading', { name: '3. Put in 81 switches' }),
  ).toBeVisible();

  // Finds the switches that are not in properly.
  await page.getByRole('button', { name: 'Start the key test' }).click();
  await page.keyboard.press('KeyA');
  await page.keyboard.press('Space');
  await expect(page.getByText('2 of 80 keys work.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Start the key test' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'To the build' }).click();
  await expect(page).toHaveURL(COMPLETE);
});

test('finds a keyboard for whoever answers a few questions', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Answer five questions' }).click();
  await page.getByRole('link', { name: /^TKL/ }).click();
  await page.getByRole('link', { name: /^With a bump/ }).click();
  await expect(page).toHaveURL('/find?size=tkl&feel=bump');
  await expect(page.getByText('TKL, with 87 keys')).toBeVisible();
  await expect(page.getByText(/^A bump you can feel/)).toBeVisible();

  const found = await page.getByTestId('found-total').textContent();
  await page.getByRole('link', { name: 'Open this build' }).click();
  await expect(total(page)).toHaveText(found!);
  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeVisible();
});

test('types a line and says how it went', async ({ page }) => {
  await page.goto('/');
  // Until then, another keyboard keeps its place.
  await expect(
    page.getByRole('link', { name: 'Open this build' }),
  ).toBeVisible();
  const line = page.getByRole('textbox', { name: /^Type this line/ });
  const text = (await page
    .locator('label', { has: line })
    .locator('.sr-only')
    .textContent())!.replace('Type this line: ', '');
  await expect(async () => {
    await line.press('KeyG');
    await expect(line).toHaveValue('g', { timeout: 500 });
  }).toPass();
  await line.press('Backspace');
  await line.pressSequentially(text);
  await expect(page.getByTestId('typing-result')).toContainText(
    /\d+ words a minute, 9\d% right/,
  );
  await page.getByRole('button', { name: 'Another line' }).click();
  await expect(line).toHaveValue('');
  await expect(line).toBeFocused();
});

test('starts from a keyboard the shop put together', async ({ page }) => {
  await page.goto('/builder');
  await page.getByRole('link', { name: 'Akko 9009 Retro' }).click();

  await expect(
    page.getByRole('button', { name: 'Add all to cart' }),
  ).toBeVisible();
});

test('starts from a product', async ({ page }) => {
  await page.goto('/products/nuphy-raspberry');
  await page.getByRole('link', { name: 'Build with these switches' }).click();

  await expect(page).toHaveURL('/builder?switch=RASPBERRY-36');
  await step(page, 'Finish').click();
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

  const sound = page.getByRole('button', { name: 'Sound of this build' });
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  // Plays a few keys by itself.
  await expect(pressed).toHaveCount(1);
  // The space bar is a key here. It neither scrolls nor presses the button.
  await page.keyboard.press('Space');
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await sound.click();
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

test('has sound again after coming back to the page', async ({ page }) => {
  const played = await recordSounds(page);
  await page.goto('/products/cherry-mx-red');
  const sound = page.getByRole('button', { name: /^Turn the sound/ });
  await sound.click();
  await expect.poll(async () => (await played()).length).toBe(40);

  await page
    .getByRole('link', { name: 'Products', exact: true })
    .first()
    .click();
  await expect(page).toHaveURL('/products');
  await page.goBack();
  await expect(page).toHaveURL('/products/cherry-mx-red');
  // The button says what is true: leaving the page ended the sound.
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  await expect.poll(async () => (await played()).length).toBe(80);
});

test('fills the largest kit from boxes of ten', async ({ page }) => {
  await page.goto(
    '/builder?kit=NEO98-ROSE&switch=BOBAU4T-10&keycap=MTNU-HAGOROMO&step=finish',
  );
  await expect(bill(page)).toContainText('102 keys');
  await expect(bill(page)).toContainText('11 boxes of 10');
  await expect(bill(page)).not.toContainText('Sold out');
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('13');
});

test('works while the scripts are still loading', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', (route) => route.abort());

  await page.goto('/builder?switch=RASPBERRY-36&keycap=KCXDA-RETRO');
  await part(page, 'Keychron Q1 Max, Carbon Black').click();
  await step(page, 'Finish').click();
  await expect(bill(page)).toContainText('81 keys');
  await page.getByRole('button', { name: 'Add all to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('3');
});
