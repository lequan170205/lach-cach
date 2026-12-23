# 4. Không bán quá tồn kho

## Bối cảnh

Nhiều người có thể đặt cùng một sản phẩm cuối cùng trong cùng một khoảnh khắc. Đọc số tồn rồi mới trừ thì hai người cùng đọc thấy "còn 1" và cùng mua được.

## Quyết định

Kiểm tra và trừ trong **một câu lệnh**:

```sql
UPDATE stock_items SET available = available - $n
WHERE sku = $sku AND available >= $n
```

PostgreSQL khóa dòng đó, người đến sau chờ rồi kiểm tra lại trên số còn lại. Không dòng nào bị sửa nghĩa là hết hàng.

Đi kèm:

- **Đơn và tồn kho nằm chung một transaction.** Thiếu một món thì không món nào bị trừ và không có đơn nào được tạo.
- **Khóa theo thứ tự SKU.** Hai giỏ hàng chứa cùng hai món theo thứ tự ngược nhau sẽ không chờ lẫn nhau mãi mãi.
- **`CHECK (available >= 0)`** ở database, phòng khi code sai.
- **Hủy đơn khóa dòng đơn hàng** bằng `FOR UPDATE`, nên hai lần hủy cùng lúc chỉ trả hàng về kho một lần.

## Kiểm chứng

Integration test chạy các request đồng thời để kiểm tra ba cơ chế: trừ trong một câu lệnh, thứ tự khóa và `FOR UPDATE`. Gỡ bỏ bất kỳ cơ chế nào trong số này đều làm test đỏ. Ràng buộc `CHECK` là lớp dự phòng, chưa có test riêng.

## Đã cân nhắc

- **Khóa bằng Redis:** thêm một hệ thống phải vận hành, mà database vẫn phải là nơi quyết định cuối cùng.
- **Optimistic locking với cột version:** khi nhiều người tranh một món, phần lớn sẽ phải thử lại dù hàng vẫn còn.
- **Mức cô lập SERIALIZABLE:** đúng, nhưng mọi nơi ghi đều phải biết thử lại.

## Đánh đổi

Người mua cùng một món phải xếp hàng ở dòng đó. Transaction chỉ gồm vài câu lệnh nên thời gian giữ khóa ngắn.
