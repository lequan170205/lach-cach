# 8. Nhiều người cùng thao tác trên một dữ liệu

## Bối cảnh

Hai nhân viên có thể mở cùng một đơn, hai quản trị viên có thể sửa cùng một sản phẩm, và khách vẫn mua hàng trong lúc nhân viên đếm kho. Người lưu sau không được xóa mất việc của người lưu trước mà không ai biết.

## Quyết định

Mỗi loại dữ liệu có cách riêng, vì hậu quả khi va chạm khác nhau.

| Dữ liệu   | Cách làm                                                              | Khi va chạm                                            |
| --------- | --------------------------------------------------------------------- | ------------------------------------------------------ |
| Đơn hàng  | Khóa dòng, rồi kiểm tra bước chuyển trạng thái có hợp lệ              | Người sau được báo và thấy trạng thái mới              |
| Sản phẩm  | Form gửi kèm số phiên bản đã đọc, API từ chối nếu đã có phiên bản mới | Người sau được báo, tải lại rồi sửa tiếp               |
| Tồn kho   | Gửi **chênh lệch** (+20, -3), không gửi con số cuối                   | Không va chạm: đơn bán trong lúc đếm kho vẫn được tính |
| Hoàn tiền | Form gửi kèm số tiền đang thấy, API từ chối nếu số đó đã đổi          | Không thể hoàn hai lần hay hoàn theo con số cũ         |

**Giá mới tới khách ngay.** Trang sản phẩm được cache, và lưu sản phẩm sẽ xóa cache theo tag `products`. Giá trong giỏ luôn được API tính lại, nên khách không bao giờ bị tính theo giá trong cache (xem ADR 0005).

**Đơn hàng không đổi theo sản phẩm.** Tên, giá và phiên bản được chép vào đơn lúc đặt. Form sửa sản phẩm không cho đổi SKU của phiên bản đã lưu, vì tồn kho đếm theo SKU.

**Danh sách đơn phân trang bằng con trỏ** (thời điểm đặt và id của đơn cuối trang) thay vì số trang. Đơn mới tới liên tục, nên với số trang thì bấm sang trang 2 sẽ thấy lại đơn vừa xem. Cách này cũng nhanh như nhau ở trang đầu và trang thứ 1.000.

## Đánh đổi

- **Người lưu sau phải nhập lại** phần sửa của mình với sản phẩm. Gộp tự động từng ô phức tạp hơn nhiều so với tần suất hai người sửa cùng một sản phẩm.
- **Doanh thu được tính trực tiếp từ bảng đơn hàng** mỗi lần mở trang. Đủ nhanh với lượng đơn của một shop nhỏ. Khi có hàng triệu đơn thì cần bảng tổng hợp theo ngày.
