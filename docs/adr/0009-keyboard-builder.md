# 9. Keyboard Builder

## Bối cảnh

Khách chọn kit, switch và keycap, thấy ngay bàn phím hoàn chỉnh cùng tổng tiền. Mỗi lần chọn phải phản hồi tức thì. Linh kiện không hợp nhau phải bị chặn kèm lý do, và bộ đã ráp gửi được cho bạn bè.

## Quyết định

**Link chính là bộ phím.** `/rap-phim?kit=…&switch=…&keycap=…` chứa SKU của ba món, không có bảng "bộ đã lưu" nào trong database. Nhờ vậy chia sẻ không cần tài khoản, tải lại trang không mất gì, và không có dữ liệu cũ phải dọn. Mỗi lựa chọn là một thẻ `<a>` thật nên trang vẫn dùng được khi script chưa tải xong.

**Luật nằm trong hàm thuần, chạy trên trình duyệt.** `features/builder/build.ts` không biết gì về React hay mạng. Các luật:

- Kit 3 chân chỉ nhận switch 3 chân. Kit 5 chân nhận cả hai loại.
- Bộ keycap phải có đủ phím cho layout của kit.
- Kit quyết định. Đổi sang kit không hợp thì món kia được bỏ ra kèm lý do, nhưng vẫn nằm trong link, nên quay lại kit cũ là có lại.

API không kiểm tra các luật này khi đặt hàng. Mua riêng một hộp switch 5 chân là đơn hợp lệ, vì khách có thể đã có sẵn kit ở nhà. Giá và tồn kho thì API vẫn luôn tính lại (ADR 0004, 0005).

**Số switch lấy từ chính hình vẽ.** Số chiếc cần mua bằng số phím trong `layouts.ts`, nên hình và hóa đơn không thể lệch nhau.

**Chọn hộp switch là bài toán cái túi.** 82 phím có thể mua 3 hộp 35, 2 hộp 70 hoặc 1 hộp 35 và 1 hộp 70. `boxes.ts` tìm cách rẻ nhất bằng quy hoạch động, trong giới hạn tồn kho. Chọn hộp có giá mỗi chiếc thấp nhất sẽ sai khi hộp đó thừa quá nhiều. Test so kết quả với cách thử mọi tổ hợp trên 300 trường hợp.

**Số chiếc mỗi hộp thuộc về phiên bản.** Trước đây con số này nằm ở sản phẩm, nên hộp 70 chiếc cũng bị ghi là 35. Migration 0006 chuyển nó sang phiên bản.

**Ảnh xem trước được vẽ ở server.** Link gửi qua chat hiện đúng bàn phím đó. Ảnh dùng lại component của trang, dựng thành PNG tại `/rap-phim/anh`. Bộ dựng ảnh không hiểu `color-mix()` của CSS, nên các sắc độ được tính sẵn bằng JavaScript (`art/colour.ts`) theo cùng công thức OKLab.

**Tiếng gõ được tổng hợp bằng Web Audio** từ chất liệu case, kiểu treo, loại switch và lực nhấn. Không có file âm thanh nào phải tải. Giao diện ghi rõ đây là mô phỏng.

## Đánh đổi

- Trình duyệt tải toàn bộ linh kiện đang bán trong một lần. Hợp lý với vài trăm sản phẩm. Khi nhiều hơn thì cần lọc theo kit ở API.
- Link cũ có thể chứa món đã ngừng bán. Trang báo số món không còn và giữ lại phần còn lại.
- Tiếng gõ mô phỏng chỉ cho thấy khác biệt tương đối, không thay được bản thu thật.
