import { expect, test } from '@playwright/test';
import {
  enterAs,
  expectNoSidewaysScroll,
  heading,
  placeOrder,
  setStock,
} from './support';

test.beforeEach(() => setStock('NHIPDO-35', 10));

test('finds an order again by its code and phone number', async ({ page }) => {
  const code = await placeOrder(page, 'tiền mặt');
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Tra cứu đơn' })
    .click();

  await page.getByLabel('Mã đơn').fill(code.toLowerCase());
  await page.getByLabel('Số điện thoại đặt hàng').fill('0987 654 321');
  await page.getByRole('button', { name: 'Tìm đơn' }).click();
  await expect(page.getByText(/Không có đơn nào khớp/)).toBeVisible();

  // What was typed is still there, so only the mistake needs fixing.
  await expect(page.getByLabel('Mã đơn')).toHaveValue(code.toLowerCase());
  await page.getByLabel('Số điện thoại đặt hàng').fill('0912 345 678');
  await page.getByRole('button', { name: 'Tìm đơn' }).click();
  await expect(heading(page, new RegExp(code))).toBeVisible();
});

test('brings a question to the staff', async ({ page, browser }) => {
  const question = `Switch Hạt Dẻ bao giờ có lại? ${crypto.randomUUID()}`;
  await page.goto('/lien-he');
  await page.getByRole('button', { name: 'Gửi cho shop' }).click();
  await expect(page.getByText('Nhập tên của bạn.')).toBeVisible();

  await page.getByLabel('Tên của bạn').fill('Nguyễn An');
  await page.getByLabel('Số điện thoại').fill('0912 345 678');
  await page.getByLabel('Bạn cần shop giúp gì').fill(question);
  await page.getByRole('button', { name: 'Gửi cho shop' }).click();
  await expect(page.getByText('Shop đã nhận tin nhắn')).toBeVisible();

  const staff = await (await browser.newContext()).newPage();
  await enterAs(staff, 'staff');
  await staff.getByRole('link', { name: /Tin nhắn chờ trả lời/ }).click();
  const message = staff.getByRole('listitem').filter({ hasText: question });
  await message.getByRole('button', { name: 'Đánh dấu đã trả lời' }).click();
  await expect(message).toHaveCount(0);
  await staff.getByRole('link', { name: 'Tất cả' }).click();
  await expect(message).toContainText('đã trả lời');
  await staff.setViewportSize({ width: 360, height: 740 });
  await expectNoSidewaysScroll(staff);
});

test('works on support pages while the scripts are loading', async ({
  page,
}) => {
  await page.route('**/_next/static/**/*.js', (route) => route.abort());
  await page.goto('/tra-cuu-don');
  await page.getByLabel('Mã đơn').fill('LC-00000000');
  await page.getByLabel('Số điện thoại đặt hàng').fill('0912345678');
  await page.getByRole('button', { name: 'Tìm đơn' }).click();

  await expect(page.getByText(/Không có đơn nào khớp/)).toBeVisible();
});

test('tells search engines and chat apps what a page is', async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const path of ['/san-pham/nhip-do', '/rap-phim', '/doi-tra']) {
    expect(sitemap).toContain(`${path}</loc>`);
  }
  expect(await (await request.get('/robots.txt')).text()).toContain(
    'Disallow: /quan-tri',
  );

  for (const [path, title] of [
    ['/', /Lách Cách/],
    ['/san-pham/nhip-do', /Nhịp Đỏ/],
    ['/bao-hanh', /Bảo hành/],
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
