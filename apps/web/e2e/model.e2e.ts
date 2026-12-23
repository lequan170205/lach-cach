import { expect, test, type Locator, type Page } from '@playwright/test';

// Without a graphics card, the processor has to draw.
test.use({
  launchOptions: {
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  },
});

/** The shop would rather show a picture than let a processor draw. */
const hideProcessor = (page: Page) =>
  page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype;
    const getExtension = prototype.getExtension as (name: string) => unknown;
    Object.assign(prototype, {
      getExtension(name: string) {
        return name === 'WEBGL_debug_renderer_info'
          ? null
          : getExtension.call(this, name);
      },
    });
  });

const liveIn = async (page: Page): Promise<Locator> => {
  const stage = page.locator('[data-live="true"]').first();
  await expect(stage).toBeVisible({ timeout: 20_000 });
  return stage;
};

/** Once nothing moves any more. */
async function stillOf(stage: Locator): Promise<string> {
  let last = '';
  await expect
    .poll(
      async () => {
        const before = last;
        last = (await stage.screenshot()).toString('base64');
        return last === before;
      },
      { timeout: 20_000, intervals: [400] },
    )
    .toBe(true);
  return last;
}

test.describe('on a device that can show 3D', () => {
  test.beforeEach(({ page }) => hideProcessor(page));

  test('turns a kit around', async ({ page }) => {
    await page.goto('/products/monsgeek-m1-v5');
    const picture = page.getByAltText('MonsGeek M1 V5, Dark Night');
    await expect(picture).toBeVisible();
    // The browser has really got a picture.
    expect(
      await picture.evaluate((each: HTMLImageElement) =>
        each.decode().then(() => each.naturalWidth),
      ),
    ).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Turn it around in 3D' }).click();
    const stage = await liveIn(page);
    const front = await stillOf(stage);

    await page.getByRole('button', { name: 'Back', exact: true }).click();
    const back = await stillOf(stage);
    expect(back).not.toBe(front);

    // Another colour stays in the same position.
    await page.getByRole('button', { name: 'Moonlight White' }).click();
    expect(await stillOf(stage)).not.toBe(back);
  });

  test('types on a build in 3D', async ({ page }) => {
    await page.goto(
      '/builder?kit=Q1MAX-BLACK&switch=RASPBERRY-36&keycap=KCXDA-RETRO',
    );
    const stage = await liveIn(page);
    const quiet = await stillOf(stage);

    await page.keyboard.down('KeyH');
    const pressed = await stillOf(stage);
    expect(pressed).not.toBe(quiet);
    await page.keyboard.up('KeyH');
    expect(await stillOf(stage)).toBe(quiet);
  });

  test('lets go of every key when two fingers type', async ({
    page,
    context,
  }) => {
    await page.goto('/products/kailh-box-navy');
    const stage = page.locator('[data-live]').last();
    await stage.scrollIntoViewIfNeeded();
    await expect(stage).toHaveAttribute('data-live', 'true', {
      timeout: 20_000,
    });
    const quiet = await stillOf(stage);

    const { x, y, width, height } = (await stage.boundingBox())!;
    const finger = (id: number, across: number) => ({
      ...{ id, x: x + width * across, y: y + height * 0.5 },
    });
    const [left, right] = [finger(1, 0.35), finger(2, 0.65)];
    const browser = await context.newCDPSession(page);
    const touch = (
      type: 'touchStart' | 'touchEnd',
      ...touchPoints: { id: number; x: number; y: number }[]
    ) => browser.send('Input.dispatchTouchEvent', { type, touchPoints });

    await touch('touchStart', left);
    await touch('touchStart', left, right);
    expect(await stillOf(stage)).not.toBe(quiet);
    await touch('touchEnd', right);
    await touch('touchEnd');
    expect(await stillOf(stage)).toBe(quiet);
  });

  test('comes back when the device takes its memory away', async ({ page }) => {
    await page.goto('/products/monsgeek-m1-v5');
    await page.getByRole('button', { name: 'Turn it around in 3D' }).click();
    const canvas = (await liveIn(page)).locator('canvas');

    await canvas.evaluate((element: HTMLCanvasElement) => {
      element.id = 'lost';
      const context = element.getContext('webgl2')!;
      context.getExtension('WEBGL_lose_context')!.loseContext();
    });
    await expect(page.locator('#lost')).toHaveCount(0);
    await liveIn(page);
    await expect(canvas).toHaveCount(1);
    await expect(page.getByText(/cannot show it in 3D/)).toHaveCount(0);
  });
});

test.describe('on a device where 3D would be slow', () => {
  test('keeps the picture', async ({ page }) => {
    await page.goto('/products/monsgeek-m1-v5');
    await page.getByRole('button', { name: 'Turn it around in 3D' }).click();
    await expect(
      page.getByText('This device cannot show it in 3D.'),
    ).toBeVisible();
    await expect(page.getByAltText('MonsGeek M1 V5, Dark Night')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('draws the keyboard of the home page once somebody types', async ({
    page,
  }) => {
    await page.goto('/');
    const stage = page.locator('[data-live]').first();
    await expect(stage.locator('img')).toBeVisible();
    // Has tried and given up.
    await expect(stage.locator('canvas')).toHaveCount(0);

    const pressed = stage.locator('.key[data-pressed="true"]');
    await expect(async () => {
      await page.keyboard.down('KeyH');
      await expect(pressed).toHaveCount(1, { timeout: 500 });
    }).toPass();
    await page.keyboard.up('KeyH');
    await expect(pressed).toHaveCount(0);
  });
});
