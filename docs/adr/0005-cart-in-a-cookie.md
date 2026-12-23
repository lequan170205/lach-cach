# 5. Giỏ hàng trong cookie, kiêm khóa chống đặt trùng

## Bối cảnh

Khách mua không cần tài khoản. Khi bấm "Đặt hàng", mạng có thể rớt đúng lúc đơn đã tạo mà trình duyệt chưa nhận được trả lời. Khách bấm lại thì không được thành hai đơn.

## Quyết định

- Cookie `cart` chỉ lưu SKU và số lượng. **Giá luôn do API tính**, nên sửa cookie không đổi được giá.
- Giỏ có một `id` ngẫu nhiên, **đổi mỗi khi nội dung giỏ đổi**. Id này là `Idempotency-Key` khi đặt hàng. Gửi lại cùng một giỏ, kể cả từ tab khác, luôn ra cùng một đơn.
- Database có ràng buộc `UNIQUE` trên khóa. Đơn được ghi **trước** khi trừ kho, nên request trùng dừng lại trước khi chạm vào tồn kho.
- Request kèm tổng tiền khách đã thấy. Nếu giá thật khác đi, API từ chối thay vì âm thầm tính giá mới.
- Khách xem và hủy đơn qua địa chỉ chứa UUID ngẫu nhiên. Trang này có `noindex` và `no-referrer`.

## Đánh đổi

- Giỏ không theo khách sang thiết bị khác.
- Không giữ hàng khi thêm vào giỏ. Tồn kho chỉ bị trừ lúc đặt, và khách được báo nếu hết hàng trong lúc điền thông tin.
- Ai có địa chỉ trang đơn hàng thì xem được đơn đó. Chấp nhận được khi chưa có tài khoản.
