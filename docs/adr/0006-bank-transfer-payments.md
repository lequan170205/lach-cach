# 6. Thanh toán bằng chuyển khoản

## Bối cảnh

Chuyển khoản khác với cổng thanh toán thẻ: shop không kiểm soát được người mua chuyển bao nhiêu, lúc nào và ghi nội dung gì. Ngân hàng chỉ báo lại sau khi tiền đã vào, có thể báo trùng hoặc báo chậm.

## Quyết định

**Đơn chuyển khoản giữ hàng 15 phút.** Tồn kho bị trừ ngay khi đặt, nên người đã đặt chắc chắn có hàng nếu trả đúng hạn. Hàng của đơn quá hạn được trả lại ngay trước khi API trả lời request tiếp theo, tối đa 5 giây một lần. Vì vậy ai xem đơn hay tồn kho cũng thấy đúng, mà không cần bộ đếm giờ chạy nền (lý do ở ADR 0010).

**Tiền đã nhận luôn được ghi lại**, ở bất kỳ trạng thái nào của đơn. Phần tiền mà đơn không dùng tới là số cần hoàn, luôn được tính ra từ trạng thái, số đã nhận và số đã hoàn. Database có lưu một bản sao của kết quả này, chỉ để trang quản trị tìm nhanh các đơn cần hoàn: nó được ghi lại mỗi lần lưu đơn và không bao giờ được đọc ngược vào luật nghiệp vụ.

| Tình huống                    | Kết quả                                            |
| ----------------------------- | -------------------------------------------------- |
| Chuyển thiếu                  | Vẫn chờ, mã QR mới chỉ đòi phần còn lại            |
| Chuyển thừa                   | Xác nhận đơn, ghi nhận phần thừa cần hoàn          |
| Đến muộn, hàng vẫn còn        | Khôi phục đơn và trừ kho lại                       |
| Đến muộn, đã có người mua mất | Đơn vẫn hết hạn, ghi nhận toàn bộ số tiền cần hoàn |
| Đơn đã hủy                    | Ghi nhận toàn bộ số tiền cần hoàn                  |
| Nội dung không khớp đơn nào   | Lưu trong sổ giao dịch, chờ người kiểm tra         |

**Mỗi giao dịch chỉ tính một lần.** Mã giao dịch của ngân hàng là khóa chính của bảng `bank_transfers`. Ghi sổ và cộng tiền vào đơn nằm chung một transaction: nếu server chết giữa chừng thì cả hai đều chưa xảy ra, và lần báo lại của ngân hàng sẽ được xử lý như mới.

**Webhook phải có chữ ký** HMAC-SHA256 trên thời điểm gửi và đúng các byte của nội dung. Yêu cầu cũ quá 5 phút bị từ chối, nên không thể ghi lại rồi gửi lại sau đó.

**Tiền đến và hết hạn không giẫm lên nhau** vì cả hai đều khóa dòng đơn hàng trước khi đổi trạng thái. Bước tìm đơn quá hạn dùng `FOR UPDATE SKIP LOCKED` nên chạy được trên nhiều server cùng lúc.

**Ngân hàng giả lập không có lối tắt.** Nó ký và gửi webhook qua HTTP như một bên thứ ba, nên bản demo chạy đúng đoạn code sẽ chạy thật. Khi cấu hình tài khoản thật, ngân hàng giả lập trả về 404.

## Kiểm chứng

Integration test gửi một giao dịch 20 lần cùng lúc, gửi 10 khoản nhỏ cùng lúc, chạy 5 lượt trả hàng quá hạn song song, và cho tiền đến đúng lúc đơn hết hạn. Bốn thay đổi sau đều làm test đỏ: bỏ kiểm tra trùng, bỏ khóa đơn khi nhận tiền, bỏ khóa khi hết hạn, và bỏ savepoint khi trừ kho lại không thành.

## Đánh đổi

- **Hàng bị giữ tối đa 15 phút bởi người không trả tiền.** Hiện chưa giới hạn số đơn chờ thanh toán của một người.
- **Hoàn tiền làm bằng tay.** Webhook báo có không cho phép chuyển tiền đi, nên hệ thống chỉ tính số cần hoàn và ghi lại mã giao dịch sau khi quản trị viên đã chuyển.
- **Trang đơn hàng hỏi lại server mỗi 3 giây** thay vì dùng WebSocket: đơn giản hơn và đủ nhanh cho việc chờ chuyển khoản.
- **Định dạng webhook là của riêng dự án.** Nối với một dịch vụ báo có thật cần viết thêm phần chuyển đổi định dạng và cách ký của họ.
