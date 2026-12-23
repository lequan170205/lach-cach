# 7. Đăng nhập, phân quyền và nhật ký của nhân viên

## Bối cảnh

Trang quản trị đổi được giá, hủy được đơn và ghi nhận tiền đã hoàn. Cần biết ai đang thao tác, chặn được người không còn làm ở shop ngay lập tức, và tra lại được ai đã làm gì.

## Quyết định

**Phiên đăng nhập nằm trong database, không dùng JWT.** Trình duyệt giữ một chuỗi ngẫu nhiên 12 giờ, database chỉ lưu SHA-256 của chuỗi đó nên lộ database cũng không đăng nhập được. Vai trò được đọc lại ở mỗi request, vì vậy khóa tài khoản có hiệu lực ngay. JWT chỉ có lợi khi muốn tránh một lần đọc database, còn ở đây request nào cũng đọc database.

**API là nơi duy nhất quyết định quyền.** Route của nhân viên khai báo `@StaffOnly()` hoặc `@AdminOnly()`, một guard chung kiểm tra. Giao diện chỉ ẩn những gì API sẽ từ chối.

**Token không bao giờ tới JavaScript của trình duyệt.** Web giữ nó trong cookie `httpOnly`, chỉ gửi cho đường dẫn `/quan-tri`, và server của Next.js gắn nó vào lời gọi API.

**Không có lối vào nào ngoài email và mật khẩu.** Bản đầu tiên có nút cho khách vào thử trang quản trị. Nút đó đã bị gỡ, vì ai bấm cũng sửa được giá và hủy được đơn. Tài khoản mẫu chỉ được tạo khi có `DEMO_PASSWORD`, và cấu hình của server không truyền biến này. Trang của khách không dẫn tới trang quản trị, và không trang nào cho web khác nhúng vào khung.

**Mật khẩu băm bằng scrypt** có sẵn trong Node. Email không tồn tại vẫn phải chạy băm, để thời gian trả lời không tiết lộ email nào có thật. Mỗi email được thử 10 lần trong 15 phút. Lượt thử được ghi **trước** khi kiểm tra mật khẩu, nên gửi 100 lượt cùng lúc cũng chỉ được 10.

**Nhật ký ghi chung transaction với thay đổi.** Không có thay đổi nào thiếu nhật ký và ngược lại. Một trigger của PostgreSQL từ chối sửa, xóa bảng này, kể cả khi code có lỗi. Tên người làm được chép vào dòng nhật ký, nên đổi tên sau đó không làm sai lịch sử.

## Kiểm chứng

Integration test gọi từng route quản trị khi chưa đăng nhập và với vai nhân viên, gửi nhiều lượt đăng nhập sai cùng lúc, và thử sửa nhật ký thẳng trong database. Bỏ guard ở một controller, cho nhân viên hoàn tiền, hay đếm lượt đăng nhập trước khi ghi lượt mới đều làm test đỏ.

## Đánh đổi

- **Route quên khai báo quyền sẽ mở cho mọi người**, vì đa số route là của khách mua. Test ở trên là lưới an toàn cho việc này.
- **Người lạ có thể cố tình nhập sai để khóa một email 15 phút.** Muốn tránh cần giới hạn theo địa chỉ IP ở phía trước API.
- **Chưa có màn hình quản lý nhân viên** và chưa có xác thực hai bước. Tài khoản tạo và khóa bằng `pnpm staff`.
- **Trigger không cản được người có toàn quyền trên database**, vì họ xóa được chính trigger đó.
