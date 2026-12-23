# Lách Cách

Cửa hàng linh kiện bàn phím cơ, có công cụ để người mua tự ráp bàn phím từ kit, switch và keycap.

Đây là dự án cá nhân. Thương hiệu và sản phẩm đều là hư cấu.

## Chạy thử

Chỉ cần Docker. Lệnh này build và chạy cả cửa hàng kèm dữ liệu mẫu ở http://localhost:3000:

```bash
docker compose up
```

## Phát triển

Cần Node 22 trở lên, pnpm 10 và Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
docker compose up -d --wait postgres
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Web chạy ở http://localhost:3000, API ở http://localhost:4000.

## Cấu trúc

```
apps/
  api/                    NestJS, Drizzle, PostgreSQL
    src/modules/
      catalog/            Sản phẩm và phiên bản
      inventory/          Tồn kho
      ordering/           Từ báo giá đến giao hàng, hoàn tiền và doanh thu
      payment/            Mã VietQR, webhook của ngân hàng, ngân hàng giả lập
      identity/           Tài khoản nhân viên, đăng nhập và phân quyền
      audit/              Nhật ký thao tác
      support/            Tin nhắn của khách
    Mỗi module gồm:
      domain/             Luật nghiệp vụ, không biết gì về framework
      application/        Use case và port
      infrastructure/     Cài đặt port bằng Drizzle
      presentation/       Controller
  web/                    Next.js
    src/features/         Mỗi mảng gồm lời gọi API, server action và component
    e2e/                  Test ráp phím, mua hàng, thanh toán, hỗ trợ và quản trị trên trình duyệt
packages/
  contracts/              Schema Zod dùng chung cho API và web
docs/adr/                 Lý do của các quyết định kiến trúc
DESIGN.md                 Quy tắc giao diện: màu, chữ, nút, bố cục
```

`@shop/contracts` là nguồn duy nhất cho hình dạng dữ liệu qua HTTP: API kiểm tra query bằng schema này, web kiểm tra response bằng chính schema đó.

## Kiểm tra

| Lệnh                    | Kiểm tra                                  |
| ----------------------- | ----------------------------------------- |
| `pnpm test`             | Unit test                                 |
| `pnpm test:integration` | API với PostgreSQL thật                   |
| `pnpm lint`             | Lint và luật hướng phụ thuộc giữa các lớp |
| `pnpm typecheck`        | Kiểu dữ liệu                              |

Integration test và E2E cần một database riêng vì chúng ghi đè dữ liệu. Tên database phải kết thúc bằng `_test`:

```bash
docker compose exec postgres createdb -U shop shop_test
export TEST_DATABASE_URL=postgres://shop:shop@localhost:5432/shop_test
pnpm test:integration
pnpm test:e2e
```

## Keyboard Builder

Mở http://localhost:3000/rap-phim. Chọn kit, switch và keycap, bàn phím hiện ra ngay trên trang.

- Món không hợp với kit bị khóa kèm lý do, ví dụ "Kit này chỉ nhận switch 3 chân".
- Số switch được đếm từ chính layout của kit, rồi quy ra cách mua hộp rẻ nhất còn trong kho.
- Link của trang là bộ phím. Gửi cho bạn bè thì họ thấy đúng bộ đó, kèm ảnh xem trước.
- Gõ thử trên hình, có tiếng mô phỏng theo từng loại switch và case.

Luật ráp nằm trong [`build.ts`](apps/web/src/features/builder/build.ts) và [`boxes.ts`](apps/web/src/features/builder/boxes.ts), lý do nằm ở [ADR 0009](docs/adr/0009-keyboard-builder.md), test trên trình duyệt ở [`builder.e2e.ts`](apps/web/e2e/builder.e2e.ts).

## Chống bán quá tồn kho

Khi 100 người cùng lúc đặt sản phẩm cuối cùng, đúng một đơn thành công và 99 người nhận thông báo hết hàng. Xem [`ordering.integration-spec.ts`](apps/api/test/ordering.integration-spec.ts) và [ADR 0004](docs/adr/0004-never-oversell.md).

## Thanh toán chuyển khoản

Đặt hàng xong, người mua có 15 phút để quét mã VietQR. Tiền tới thì đơn tự xác nhận, quá hạn thì hàng tự quay lại kho.

Khi chưa cấu hình tài khoản thật, trang đơn hàng có một **ngân hàng giả lập** để thử các tình huống: chuyển đủ, chuyển thiếu, ngân hàng báo trùng. Mã QR lúc đó dùng mã ngân hàng không tồn tại nên không ai lỡ chuyển tiền thật.

Cách xử lý tiền đến muộn, chuyển thừa và thông báo trùng nằm ở [ADR 0006](docs/adr/0006-bank-transfer-payments.md), test ở [`payment.integration-spec.ts`](apps/api/test/payment.integration-spec.ts).

## Hỗ trợ khách

Khách không cần tài khoản. Ai lạc mất trang đơn hàng thì mở lại bằng mã đơn và số điện thoại, còn câu hỏi gửi từ trang Liên hệ vào thẳng mục Tin nhắn của trang quản trị. Lý do nằm ở [ADR 0011](docs/adr/0011-orders-without-accounts.md), test ở [`help.e2e.ts`](apps/web/e2e/help.e2e.ts).

Thời gian giao hàng, số ngày đổi trả và số tháng bảo hành nằm ở [`shop-terms.ts`](apps/web/src/shared/shop-terms.ts).

## Trang quản trị

Mở http://localhost:3000/quan-tri. Trên máy của bạn, dữ liệu mẫu có sẵn khoảng 600 đơn hàng trong 180 ngày gần nhất và hai tài khoản với mật khẩu `ban-phim-demo`: `admin@lachcach.example` và `nhanvien@lachcach.example`. Hai tài khoản này không có trên shop đang chạy thật.

|                                   | Nhân viên | Quản trị viên |
| --------------------------------- | :-------: | :-----------: |
| Giao, nhận lại, hủy đơn           |     ✓     |       ✓       |
| Xem và chỉnh tồn kho              |     ✓     |       ✓       |
| Trả lời tin nhắn của khách        |     ✓     |       ✓       |
| Ghi nhận hoàn tiền                |           |       ✓       |
| Thêm, sửa sản phẩm và giá         |           |       ✓       |
| Xem doanh thu và nhật ký thao tác |           |       ✓       |

Tạo tài khoản thật bằng dòng lệnh. Mật khẩu được sinh ngẫu nhiên và chỉ hiện một lần:

```bash
pnpm staff add mai@example.com "Mai" admin
pnpm staff disable mai@example.com
```

Cách đăng nhập, phân quyền và ghi nhật ký nằm ở [ADR 0007](docs/adr/0007-staff-access-and-audit.md). Cách hai người cùng sửa mà không ghi đè nhau nằm ở [ADR 0008](docs/adr/0008-concurrent-editing.md). Test ở [`admin.integration-spec.ts`](apps/api/test/admin.integration-spec.ts) và [`admin.e2e.ts`](apps/web/e2e/admin.e2e.ts).

## Đưa lên mạng

Web chạy trên Vercel. API và database chạy bằng Docker trên một máy của bạn, nối với Vercel qua một đường hầm như Cloudflare Tunnel hoặc Tailscale Funnel. Lý do nằm ở [ADR 0010](docs/adr/0010-deployment.md).

**1. Backend.** Trên máy chủ, tạo các khóa bí mật rồi chạy. Chỉ tạo khóa một lần, vì database giữ mật khẩu của lần đầu:

```bash
for name in API_KEY BANK_WEBHOOK_SECRET POSTGRES_PASSWORD; do
  echo "$name=$(openssl rand -hex 32)"
done > .env
docker compose -f compose.server.yaml up -d --build --wait
```

Rồi tạo tài khoản quản trị đầu tiên. Mật khẩu chỉ hiện một lần:

```bash
docker compose -f compose.server.yaml exec api node dist/cli/staff.js add mai@example.com "Mai" admin
```

**2. Đường hầm.** Trỏ một địa chỉ HTTPS cố định về `http://localhost:4000`. Mở `/health` ở địa chỉ đó phải thấy `{"status":"ok"}`, còn `/products` phải trả về 403.

**3. Web.** Import repo vào Vercel, chọn thư mục gốc là `apps/web`, thêm các biến sau rồi deploy:

| Biến       | Giá trị                         |
| ---------- | ------------------------------- |
| `API_URL`  | Địa chỉ của đường hầm           |
| `API_KEY`  | Giống trong `.env` của backend  |
| `SITE_URL` | Chỉ cần khi dùng tên miền riêng |

Khi có bản mới, cập nhật backend trước:

```bash
git pull
docker compose -f compose.server.yaml up -d --build --wait
```

## Tiến độ

- [x] Danh mục: tìm kiếm, lọc, trang sản phẩm
- [x] Giỏ hàng, đặt hàng, tồn kho, thanh toán khi nhận hàng
- [x] Chuyển khoản VietQR, giữ hàng có thời hạn
- [x] Trang quản trị: đơn hàng, tồn kho, sản phẩm, doanh thu, phân quyền, nhật ký
- [x] Keyboard Builder: kiểm tra độ tương thích, tính hộp switch, chia sẻ bằng link, tiếng gõ mô phỏng
- [x] Tra cứu đơn, liên hệ, chính sách giao hàng, đổi trả và bảo hành
- [x] Ảnh xem trước khi chia sẻ link, dữ liệu cho công cụ tìm kiếm
- [x] Đóng gói bằng Docker, cấu hình Vercel
- [x] Shop chạy trên mạng: [lach-cach.vercel.app](https://lach-cach.vercel.app)
