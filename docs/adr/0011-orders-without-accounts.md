# 11. Hỗ trợ khách không có tài khoản

## Bối cảnh

Khách xem đơn qua một địa chỉ chứa UUID ngẫu nhiên ([ADR 0005](0005-cart-in-a-cookie.md)). Đóng tab hoặc đổi máy là mất địa chỉ đó, và shop không có email của khách để gửi lại. Khách cũng cần một chỗ để hỏi, đổi trả và báo hỏng.

## Quyết định

- Khách mở lại đơn bằng **mã đơn và số điện thoại** đã ghi khi đặt. Cần cả hai, vì mã đơn nằm trong nội dung chuyển khoản nên có thể bị người khác thấy.
- Sai mã hay sai số điện thoại đều nhận **cùng một câu trả lời**. API không để lộ rằng một mã đơn có thật.
- Mã và số điện thoại được gửi bằng `POST`, nên không nằm lại trong lịch sử trình duyệt hay log của máy chủ.
- Tin nhắn từ trang Liên hệ được lưu trong database và hiện ở trang quản trị cho tới khi có người đánh dấu đã trả lời. Shop trả lời bằng cách gọi điện.
- Mỗi số điện thoại gửi được 5 tin một giờ, cả shop nhận 100 tin một giờ. API không giới hạn theo IP, vì mọi yêu cầu đều đi qua máy chủ của web.

## Đánh đổi

- Ai biết cả mã đơn lẫn số điện thoại thì xem và hủy được đơn. Đổi lại, khách không phải tạo tài khoản.
- Một kẻ phá hoại dùng nhiều số điện thoại có thể làm đầy hạn mức chung, và khách thật phải đợi tới giờ sau. Khi việc này xảy ra thì nên thêm CAPTCHA.
- Giới hạn được đếm rồi mới ghi, nên vài tin gửi cùng một lúc có thể lọt qua. Sai lệch vài tin không gây hại.
