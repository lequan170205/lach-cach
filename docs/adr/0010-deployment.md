# 10. Đưa lên mạng

## Bối cảnh

Bản demo phải sống nhiều tháng mà không tốn tiền. Có sẵn một máy Mac chạy 24/7 ở nhà. Các gói database miễn phí đều có giới hạn khó chịu: tạm dừng khi ít dùng, giới hạn giờ chạy hoặc dung lượng. Người đọc code cũng phải chạy được cả cửa hàng trên máy mình mà không cần tài khoản nào.

## Quyết định

**Web ở Vercel, API và database trên máy ở nhà.** Khách vào một địa chỉ cố định có CDN đứng trước. Dữ liệu và phần chạy liên tục nằm trên máy của mình, không bị giới hạn của gói miễn phí nào.

**Đường duy nhất vào máy ở nhà là một đường hầm.** Máy tự nối ra ngoài nên router không phải mở cổng nào. API chỉ nghe trên `127.0.0.1`, database không mở cổng nào cả.

**API chỉ trả lời web server của mình.** Trước đây API nằm trong mạng riêng nên không cần tự bảo vệ. Giờ ai biết địa chỉ cũng gọi được, nên mỗi request phải kèm `API_KEY`. Trình duyệt không bao giờ thấy khóa này vì mọi lời gọi API đều đi từ server của Next.js. Route mới mặc định bị khóa. Hai ngoại lệ phải tự khai báo: `/health`, và `/bank-transfers` vốn đòi chữ ký của ngân hàng (ADR 0006). Khóa này chỉ chứng minh "đây là web server", còn nhân viên vẫn phải đăng nhập (ADR 0007).

**Không có tác vụ nền.** Đơn quá hạn được xử lý ngay trước khi trả lời request, tối đa 5 giây một lần. Không có request thì cũng không có ai nhìn thấy số liệu cũ.

**Migration chạy một lần cho mỗi lần cập nhật**, trong một container riêng, trước khi API mới khởi động.

## Kiểm chứng

- Một test đi qua mọi route của API mà không có khóa: tất cả trả về 403, trừ hai ngoại lệ ở trên. Test E2E cũng chạy với API đã khóa.
- Mất điện rồi có lại (giả lập bằng cách tắt ngang Docker): mọi thứ tự chạy lại sau vài giây, dữ liệu còn nguyên. Khởi động lại riêng PostgreSQL thì API tự nối lại.
- Thêm 80 ms cho mỗi lượt đi về giữa web và API: các trang vẫn hiện trong 0,05 đến 0,3 giây.
- CI build cả hai image, chạy cả cửa hàng, rồi chạy riêng backend bằng cấu hình của server.

## Đánh đổi

- **Máy ở nhà tắt hoặc mất mạng thì cửa hàng ngừng hoạt động.** Khách thấy trang báo lỗi, chậm nhất sau 10 giây.
- **Hai nửa được cập nhật riêng.** Vercel tự deploy khi có commit mới, còn backend thì cập nhật bằng tay. API vì vậy chỉ được thêm, không được đổi hay bỏ thứ mà bản web đang chạy còn dùng, và backend phải lên trước.
- **Giá trên trang có thể cũ tối đa một phút** sau khi quản trị viên sửa, vì mỗi máy của Vercel giữ cache riêng. Khách không bao giờ trả giá cũ: API tính lại khi đặt hàng và báo nếu tổng tiền đã đổi.
- **Cứ khoảng 5 giây có một request phải chờ thêm một transaction ngắn** để tìm đơn quá hạn.
- **Ai cũng vào được vai quản trị của bản demo**, nên dữ liệu có thể bị sửa linh tinh, và đơn mẫu cũ dần theo thời gian. Hiện chưa có cơ chế làm mới tự động, và cũng chưa có sao lưu.
