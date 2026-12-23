# 2. Tách đường đọc khỏi đường ghi trong danh mục

## Bối cảnh

Trang danh sách cần lọc, sắp xếp, phân trang và giá thấp nhất của từng sản phẩm. Nạp cả aggregate `Product` rồi tính trong bộ nhớ thì chậm và thừa.

## Quyết định

- **Ghi** đi qua aggregate: `Product` giữ các luật như SKU không trùng, phải có ít nhất một phiên bản mới được bán. `ProductRepository` lưu nguyên aggregate.
- **Đọc** đi qua port `ProductCatalog`, trả thẳng dữ liệu theo `@shop/contracts` bằng một truy vấn SQL.

Cả hai dùng chung một database. Đây không phải CQRS với hai kho dữ liệu hay event sourcing.

Đường đọc không có luật nghiệp vụ, nên controller gọi thẳng port. Thêm một lớp use case ở đây chỉ để chuyển tiếp lời gọi.

## Đánh đổi

- Hai đường truy cập cùng một bảng, nên đổi schema phải sửa cả hai. Integration test trên PostgreSQL thật giữ chúng khớp nhau.
