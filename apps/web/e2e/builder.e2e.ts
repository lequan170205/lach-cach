import { expect, test, type Page } from '@playwright/test';
import { setStock } from './support';

const COMPLETE =
  '/rap-phim?kit=TROI75-GRAPHITE&switch=MOCNAU-35&keycap=CHONOI-CHERRY';

// 3.390.000 + 245.000 + 469.000 + 890.000. The space before ₫ is a hard one.
const TOTAL = /4\.994\.000\s₫/;

test.beforeEach(async () => {
  for (const sku of [
    ...['TROI75-GRAPHITE', 'DOCMOC60-WHITE', 'CHONOI-CHERRY'],
    ...['MOCNAU-35', 'MOCNAU-70', 'MAY65L-INK', 'NHIPXANH-35'],
  ]) {
    await setStock(sku, 25);
  }
});

const bill = (page: Page) =>
  page.getByRole('region', { name: 'Bộ phím của bạn' });
const part = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true });

test('builds a keyboard and puts all of it into the cart', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Chính' })
    .getByRole('link', { name: 'Tự ráp bàn phím' })
    .click();
  await expect(bill(page)).toContainText('Chọn kit, switch và keycap');

  await part(page, 'Trời 75, Than chì').click();
  await expect(bill(page)).toContainText('Trời 75, Than chì');
  await part(page, 'Mộc Nâu').click();
  await expect(bill(page)).toContainText(
    '82 phím: 1 hộp 35 chiếc và 1 hộp 70 chiếc, dư 23 chiếc',
  );
  await expect(bill(page)).toContainText('Chọn thêm keycap');
  await part(page, 'Chợ Nổi').click();
  await expect(page).toHaveURL(COMPLETE);
  await page.getByRole('button', { name: 'Thêm cả bộ vào giỏ' }).click();
  await expect(page.getByText('Đã thêm cả bộ vào giỏ.')).toBeVisible();
  await expect(page.getByTestId('build-total')).toHaveText(TOTAL);
  await expect(page.getByTestId('cart-count')).toHaveText('4');
  await page.getByRole('link', { name: 'Xem giỏ hàng' }).click();
  await expect(page.getByRole('main')).toContainText(TOTAL);
});

test('starts from a keyboard on the home page', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');

  await page.getByRole('button', { name: 'Chợ Nổi' }).click();
  await expect(page.getByText('Mây 65 Lite, Mực')).toBeVisible();
  await page.getByRole('button', { name: 'Nghe tiếng switch Hạt Dẻ' }).click();
  await page.getByRole('link', { name: 'Ráp bộ này' }).click();

  await expect(page).toHaveURL(
    '/rap-phim?kit=MAY65L-INK&switch=NHIPXANH-35&keycap=CHONOI-CHERRY',
  );
  await expect(bill(page)).toContainText('Mây 65 Lite, Mực');
  expect(errors).toEqual([]);
});

test('leaves out what does not fit, and says why', async ({ page }) => {
  await page.goto(COMPLETE);
  await part(page, 'Độc Mộc 60').click();

  await expect(bill(page)).toContainText(
    'Đã bỏ Mộc Nâu ra. Kit này chỉ nhận switch 3 chân.',
  );
  await expect(part(page, 'Mộc Nâu')).toHaveCount(0);
  // What fits is listed first.
  await expect(
    page
      .getByRole('region', { name: 'Switch' })
      .getByRole('heading', { level: 3 })
      .first(),
  ).toHaveText('Nhịp Xanh');
  await expect(
    page.getByRole('button', { name: 'Thêm cả bộ vào giỏ' }),
  ).toBeHidden();

  // Going back to the kit brings the switch back.
  await part(page, 'Trời 75, Than chì').click();
  await expect(bill(page)).toContainText('82 phím');
  await expect(
    page.getByRole('button', { name: 'Thêm cả bộ vào giỏ' }),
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
  await page.getByRole('button', { name: 'Chia sẻ bộ này' }).click();
  await expect(page.getByText('Đã chép link.')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const friend = await (await browser.newContext()).newPage();
  await friend.goto(link);
  await expect(bill(friend).getByRole('definition')).toHaveText([
    'Trời 75, Than chì',
    /3\.390\.000/,
    /^Mộc Nâu82 phím/,
    /714\.000/,
    /^Chợ Nổi/,
    /890\.000/,
    TOTAL,
  ]);
  await expect(friend).toHaveTitle('Trời 75 + Mộc Nâu + Chợ Nổi | Lách Cách');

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
  await page.goto('/rap-phim?kit=KHONG-CON&switch=MOCNAU-35');

  await expect(
    page.getByText('1 linh kiện trong link này không còn bán.'),
  ).toBeVisible();
  await expect(bill(page)).toContainText('Mộc Nâu');
});

test('works around boxes that are sold out', async ({ page }) => {
  await setStock('MOCNAU-70', 0);
  await page.goto(COMPLETE);
  await expect(bill(page)).toContainText('82 phím: 3 hộp 35 chiếc');

  await setStock('MOCNAU-35', 2);
  await page.reload();
  await expect(bill(page)).toContainText(
    'Mộc Nâu đang hết hàng. Đổi món khác để đặt cả bộ.',
  );
});

test('chooses for someone who cannot', async ({ page }) => {
  await page.goto('/rap-phim');
  await page.getByRole('button', { name: 'Ráp giúp tôi một bộ' }).click();

  await expect(
    page.getByRole('button', { name: 'Thêm cả bộ vào giỏ' }),
  ).toBeVisible();
});

test('starts from a keyboard the shop put together', async ({ page }) => {
  await page.goto('/rap-phim');
  await page.getByRole('button', { name: 'Chợ Nổi' }).click();

  await expect(
    page.getByRole('button', { name: 'Thêm cả bộ vào giỏ' }),
  ).toBeVisible();
});

test('starts from a product', async ({ page }) => {
  await page.goto('/san-pham/moc-nau');
  await page.getByRole('link', { name: 'Ráp bàn phím với switch này' }).click();

  await expect(page).toHaveURL('/rap-phim?switch=MOCNAU-35');
  await expect(bill(page)).toContainText('Mộc Nâu');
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

  await page.getByRole('button', { name: 'Nghe thử tiếng gõ' }).click();
  await expect(page.getByText(/Tiếng được mô phỏng/)).toBeVisible();
  // Plays a few keys by itself.
  await expect(pressed).toHaveCount(1);
  // The space bar is a key here. It neither scrolls nor presses the button.
  await page.keyboard.press('Space');
  await expect(page.getByText(/Tiếng được mô phỏng/)).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole('button', { name: 'Tắt tiếng gõ' }).click();
  await expect(pressed).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('works while the scripts are still loading', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', (route) => route.abort());

  await page.goto('/rap-phim?switch=MOCNAU-35&keycap=CHONOI-CHERRY');
  await part(page, 'Trời 75, Than chì').click();
  await expect(bill(page)).toContainText('82 phím');
  await page.getByRole('button', { name: 'Thêm cả bộ vào giỏ' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('4');
});
