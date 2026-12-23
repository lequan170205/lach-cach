# 10. Đưa lên mạng

## Bối cảnh

Bản demo phải sống nhiều tháng, không tốn tiền, và mở ra nhanh dù cả tuần không ai vào. Người đọc code cũng phải chạy được cả cửa hàng trên máy mình mà không cần tài khoản nào.

## Quyết định

**Cùng một code, hai cách chạy.** Docker cho máy cá nhân và server riêng, Vercel cho bản demo. Chỉ hai chỗ trong code biết tới Vercel: `database.ts` đóng kết nối trước khi máy bị tạm dừng, và `site-url.ts` lấy tên miền mặc định.

**Web và API là hai service trong một project Vercel.** Web gọi API qua mạng riêng, trình duyệt không bao giờ gọi thẳng API. Đường dẫn duy nhất mở ra ngoài là `/bank-transfers`, vốn đòi chữ ký (ADR 0006). Compose cũng giữ đúng ranh giới này: chỉ web được mở cổng.

**Không có tác vụ nền.** Vercel tạm dừng máy giữa các request, nên bộ đếm giờ 5 giây trước đây sẽ không chạy đều, và có thể bị dừng khi đang giữ khóa. Việc trả hàng của đơn quá hạn chuyển vào ngay trước khi trả lời request, tối đa 5 giây một lần. Không có request thì cũng không có ai nhìn thấy số liệu cũ.

**Migration chạy một lần cho mỗi lần deploy**, trước khi bản mới nhận khách, chứ không chạy lúc API khởi động. Nhiều máy khởi động cùng lúc sẽ không tranh nhau sửa bảng. Vì bản cũ vẫn phục vụ trong lúc đó, migration không được xóa thứ bản cũ còn dùng.

**Database ở Neon.** Gói miễn phí của Supabase tạm dừng project ít hoạt động trong 7 ngày và phải mở lại bằng tay, không hợp với một link nằm trong CV. Neon cũng ngủ khi rảnh nhưng tự thức khi có kết nối.

## Kiểm chứng

- Khởi động lại PostgreSQL trong lúc API chạy: API tự nối lại. Trước đây mất một kết nối đang rảnh làm cả tiến trình dừng.
- Thêm 230 ms cho mỗi lượt đi về tới database, như khi build ở Mỹ và database ở Singapore: migration mất 14 giây, dữ liệu mẫu mất 24 giây. Trước khi gộp lệnh ghi đơn hàng, dữ liệu mẫu cần khoảng 9 phút (ước tính từ số lượt đi về).
- CI build hai image, chạy cả cửa hàng, đọc danh mục và dựng ảnh xem trước.

## Đánh đổi

- **Cứ khoảng 5 giây có một request phải chờ thêm một transaction ngắn** để tìm đơn quá hạn.
- **Giá trên trang có thể cũ tối đa một phút** sau khi quản trị viên sửa, vì mỗi máy của Vercel giữ cache riêng. Khách không bao giờ trả giá cũ: API tính lại khi đặt hàng và báo nếu tổng tiền đã đổi.
- **Ai cũng vào được vai quản trị của bản demo**, nên dữ liệu có thể bị sửa linh tinh, và đơn mẫu cũ dần theo thời gian. Hiện chưa có cơ chế làm mới tự động.
- **Bản preview của Vercel không có API**, vì `DATABASE_URL` chỉ đặt cho Production để nhánh đang làm dở không chạm vào dữ liệu thật.
