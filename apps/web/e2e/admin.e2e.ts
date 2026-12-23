import type { StaffRole } from '@shop/contracts';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { DEMO_PASSWORD, EMAILS } from './credentials';
import {
  addToCart,
  checkOut,
  db,
  expectNoSidewaysScroll,
  setStock,
  stockOf,
  transfer,
} from './support';

const SKU = 'NHIPDO-35';
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole('heading', { level: 1, name });

async function logIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

async function enterAs(page: Page, role: StaffRole) {
  await page.goto('/quan-tri/dang-nhap');
  await logIn(page, EMAILS[role], DEMO_PASSWORD);
  await expect(heading(page, 'Tổng quan')).toBeVisible();
}

/** Someone else, with a browser of their own. */
async function newPerson(browser: Browser, role: StaffRole): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await enterAs(page, role);
  return page;
}

/** The buyer stays on the order page. @returns the code of the order. */
async function placeOrder(buyer: Page, payment: 'QR' | 'tiền mặt') {
  await addToCart(buyer, 'nhip-do');
  await checkOut(buyer, payment);
  const title = heading(buyer, /LC-[0-9A-Z]{8}/);
  await expect(title).toBeVisible();
  return /LC-[0-9A-Z]{8}/.exec(await title.innerText())![0];
}

async function openOrder(page: Page, code: string) {
  await page.goto('/quan-tri/don-hang');
  await page.getByLabel('Tìm đơn').fill(code);
  await page.getByRole('button', { name: 'Tìm' }).click();
  await expect(page).toHaveURL(/q=/);
  await page.getByRole('main').getByRole('link', { name: code }).click();
  await expect(heading(page, code)).toBeVisible();
}

test.beforeEach(() => setStock(SKU, 10));

test('lets nobody in without the right password', async ({ page }) => {
  await page.goto('/quan-tri/don-hang');
  await expect(heading(page, 'Đăng nhập quản trị')).toBeVisible();
  // The form is the only way in.
  await expect(page.getByRole('button')).toHaveCount(1);

  await logIn(page, EMAILS.admin, 'not the password');

  await expect(page.getByText('Email hoặc mật khẩu không đúng.')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue(EMAILS.admin);
});

test('is not advertised to customers', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(page.locator('a[href^="/quan-tri"]')).toHaveCount(0);

  // No other site can put the admin pages in a frame and steal clicks.
  const response = await page.goto('/quan-tri/dang-nhap');
  expect(response!.headers()['content-security-policy']).toBe(
    "frame-ancestors 'none'",
  );
});

test('forgets the session on logging out', async ({ page }) => {
  await enterAs(page, 'staff');
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(heading(page, 'Đăng nhập quản trị')).toBeVisible();

  await page.goto('/quan-tri/san-pham');
  await expect(heading(page, 'Đăng nhập quản trị')).toBeVisible();
});

test('staff deliver an order while the buyer watches', async ({
  page: buyer,
  browser,
}) => {
  const code = await placeOrder(buyer, 'tiền mặt');
  const staff = await newPerson(browser, 'staff');
  await openOrder(staff, code);
  await expectNoSidewaysScroll(staff);

  await staff.getByRole('button', { name: 'Đã đưa cho bên giao hàng' }).click();
  const deliver = staff.getByRole('button', {
    name: /^Đã giao và thu 205\.000/,
  });
  await expect(deliver).toBeVisible();
  await buyer.reload();
  await expect(heading(buyer, `Đang giao đơn ${code}`)).toBeVisible();
  await expect(buyer.getByText('Hủy đơn này')).toBeHidden();

  await deliver.click();
  await expect(staff.getByText('Đã giao', { exact: true })).toBeVisible();
  await buyer.reload();
  await expect(heading(buyer, `Đã giao đơn ${code}`)).toBeVisible();
});

test('takes back goods that nobody accepted', async ({
  page: buyer,
  browser,
}) => {
  const code = await placeOrder(buyer, 'tiền mặt');
  expect(await stockOf(SKU)).toBe(9);
  const staff = await newPerson(browser, 'staff');
  await openOrder(staff, code);

  await staff.getByRole('button', { name: 'Đã đưa cho bên giao hàng' }).click();
  await staff.getByText('Khách không nhận hàng').click();
  await staff.getByRole('button', { name: 'Hàng đã về shop' }).click();

  await expect(staff.getByText('Bị trả về')).toBeVisible();
  expect(await stockOf(SKU)).toBe(10);
});

test('says so when someone else was faster', async ({ page, browser }) => {
  const buyer = await (await browser.newContext()).newPage();
  const code = await placeOrder(buyer, 'tiền mặt');
  await enterAs(page, 'staff');
  await openOrder(page, code);

  await buyer.getByText('Hủy đơn này').click();
  await buyer.getByRole('button', { name: 'Xác nhận hủy đơn' }).click();
  await expect(heading(buyer, /^Đã hủy đơn/)).toBeVisible();

  await page.getByRole('button', { name: 'Đã đưa cho bên giao hàng' }).click();
  await expect(page.getByText(/^Đơn vừa thay đổi ở nơi khác/)).toBeVisible();
  await expect(page.getByText('Đã hủy', { exact: true })).toBeVisible();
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
    await transfer(request, { amountVnd: 205_000, content });
  }

  const staff = await newPerson(browser, 'staff');
  await openOrder(staff, code);
  await expect(
    staff.getByText(/Đang chờ quản trị viên hoàn 205\.000/),
  ).toBeVisible();
  await expect(staff.getByLabel('Mã giao dịch chuyển tiền')).toBeHidden();

  const admin = await newPerson(browser, 'admin');
  await openOrder(admin, code);
  await admin.getByLabel('Mã giao dịch chuyển tiền').fill('FT26357001');
  await admin.getByRole('button', { name: 'Ghi nhận đã hoàn tiền' }).click();

  await expect(admin.getByText('Đã hoàn', { exact: true })).toBeVisible();
  await expect(admin.getByText(/mã giao dịch FT26357001$/)).toBeVisible();
  await buyer.reload();
  await expect(
    buyer.getByText(/Shop đã chuyển lại bạn 205\.000/),
  ).toBeVisible();
});

test('staff see neither the revenue nor the audit log', async ({ page }) => {
  await enterAs(page, 'staff');
  await expect(page.getByText('Việc cần làm')).toBeVisible();
  // What the server sends, including anything the page would not show.
  const response = await page.request.get('/quan-tri');
  const html = await response.text();
  expect(html).toContain('Việc cần làm');
  expect(html).not.toMatch(/doanh thu|revenueVnd/i);
  await expect(page.getByRole('link', { name: 'Nhật ký' })).toHaveCount(0);

  for (const path of ['/quan-tri/nhat-ky', '/quan-tri/san-pham/moi']) {
    await page.goto(path);
    await expect(heading(page, 'Không có trang này')).toBeVisible();
  }
});

test('the sales chart can be read with the keyboard', async ({ page }) => {
  await enterAs(page, 'admin');
  const chart = page.getByRole('slider', { name: 'Doanh thu theo ngày' });
  await expect(chart).toHaveAttribute('aria-valuemax', '30');
  await expectNoSidewaysScroll(page);

  await chart.focus();
  await page.keyboard.press('Home');
  await expect(chart).toHaveAttribute('aria-valuenow', '1');
  await page.keyboard.press('ArrowRight');
  await expect(chart).toHaveAttribute('aria-valuenow', '2');
  await expect(chart).toHaveAttribute('aria-valuetext', /₫, \d+ đơn$/);

  await page.getByRole('link', { name: '7 ngày', exact: true }).click();
  await expect(chart).toHaveAttribute('aria-valuemax', '7');
});

test('counts stock up and down, but never below zero', async ({ page }) => {
  await enterAs(page, 'staff');
  await page.goto(`/quan-tri/san-pham?q=${SKU}`);
  await page.getByRole('main').getByRole('link', { name: 'Nhịp Đỏ' }).click();
  await expect(heading(page, 'Nhịp Đỏ')).toBeVisible();
  // Staff count goods, they do not set prices.
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(
    0,
  );

  const row = page.getByRole('listitem').filter({ hasText: SKU });
  const adjust = async (change: string, reason: string) => {
    await row.getByRole('spinbutton').fill(change);
    await row.getByRole('combobox').selectOption(reason);
    await row.getByRole('button', { name: 'Chỉnh kho' }).click();
  };

  await adjust('20', 'Nhập hàng');
  await expect(row.getByText('Đã lưu, còn 30.')).toBeVisible();
  await adjust('-31', 'Hàng lỗi');
  await expect(row.getByText(/kho không còn đủ/)).toBeVisible();
  expect(await stockOf(SKU)).toBe(30);
});

test.describe('a new product', () => {
  // The audit log cannot be cleaned up, so every run needs its own product.
  const RUN = Date.now().toString(36);
  const NEW_NAME = `Sương Sớm ${RUN}`;
  const NEW_SLUG = `suong-som-${RUN}`;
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
    await page.goto('/quan-tri/san-pham');
    await page.getByRole('link', { name: 'Thêm sản phẩm' }).click();
    await page.getByLabel('Tên', { exact: true }).fill(NEW_NAME);
    await expect(page.getByLabel('Đường dẫn')).toHaveValue(NEW_SLUG);
    await page.getByRole('button', { name: 'Tạo sản phẩm' }).click();

    // Nothing is lost when something is missing.
    await expect(page.getByText('Nhập thương hiệu.')).toBeVisible();
    await expect(page.getByText('Nhập giá lớn hơn 0.')).toBeVisible();
    await expect(page.getByLabel('Tên', { exact: true })).toHaveValue(NEW_NAME);

    await page.getByLabel('Thương hiệu').fill('Nhịp');
    await page.getByLabel('Mô tả').fill('Switch linear êm, lò xo nhẹ.');
    await page.getByLabel('Trạng thái').selectOption('Đang bán');
    await page.getByLabel('Tên phiên bản').fill('Hộp 35');
    await page.getByLabel('SKU').fill(NEW_SKU.toLowerCase());
    await page.getByLabel('Giá (₫)').fill('250.000');
    await page.getByRole('button', { name: 'Tạo sản phẩm' }).click();
    await expect(heading(page, NEW_NAME)).toBeVisible();
    await expectNoSidewaysScroll(page);

    const customer = await (await browser.newContext()).newPage();
    await customer.goto(`/san-pham/${NEW_SLUG}`);
    await expect(customer.getByText('250.000')).toBeVisible();
    await expect(customer.getByText('Hết hàng').first()).toBeVisible();

    await page.getByLabel('Giá (₫)').fill('199000');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(page.getByText(/^Đã lưu\. Khách thấy/)).toBeVisible();
    await expect(
      page.getByText(`Giá ${NEW_SKU}: 250.000 ₫ → 199.000 ₫`),
    ).toBeVisible();
    await customer.reload();
    await expect(customer.getByText('199.000')).toBeVisible();

    await page.getByLabel('Trạng thái').selectOption('Ngừng bán');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(page.getByText(/^Trạng thái: Đang bán → /)).toBeVisible();
    await customer.reload();
    await expect(customer.getByText('199.000')).toBeHidden();
  });

  test('takes no input until the page is ready for it', async ({ page }) => {
    const { rows } = await db.query<{ id: string }>(
      `select id from products where slug = 'nhip-do'`,
    );
    await enterAs(page, 'admin');
    const slowNetwork = Promise.withResolvers<void>();
    await page.route('**/_next/static/**/*.js*', async (route) => {
      await slowNetwork.promise;
      await route.continue();
    });
    await page.goto(`/quan-tri/san-pham/${rows[0]!.id}`, {
      waitUntil: 'commit',
    });
    const description = page.getByLabel('Mô tả');
    await expect(description).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Lưu thay đổi' }),
    ).toBeDisabled();

    slowNetwork.resolve();
    await description.fill('Thay toàn bộ');
    await expect(description).toHaveValue('Thay toàn bộ');
  });

  test('is not overwritten by someone with an older copy', async ({
    page,
    browser,
  }) => {
    const { rows } = await db.query<{ id: string }>(
      `select id from products where slug = 'nhip-do'`,
    );
    const path = `/quan-tri/san-pham/${rows[0]!.id}`;
    await enterAs(page, 'admin');
    await page.goto(path);
    const description = page.getByLabel('Mô tả');
    const original = await description.inputValue();

    const colleague = await newPerson(browser, 'admin');
    await colleague.goto(path);
    await colleague.getByLabel('Mô tả').fill(`${original} Mới về.`);
    await colleague.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(colleague.getByText(/^Đã lưu\./)).toBeVisible();

    await description.fill('Bản cũ');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(page.getByText(/người khác vừa sửa/)).toBeVisible();
    await page.getByRole('button', { name: 'Tải lại bản mới nhất' }).click();
    await expect(description).toHaveValue(`${original} Mới về.`);

    await description.fill(original);
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(page.getByText(/^Đã lưu\./)).toBeVisible();
  });
});
