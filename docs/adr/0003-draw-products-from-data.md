# 3. Vẽ sản phẩm bằng SVG từ dữ liệu

## Bối cảnh

Sản phẩm là hư cấu nên không có ảnh thật, và ảnh của hãng khác thì vướng bản quyền. Keyboard Builder (ADR 0009) cần ghép kit, switch và keycap bất kỳ thành một hình.

## Quyết định

Mỗi phiên bản lưu ba màu, mỗi kit lưu layout. Frontend vẽ sản phẩm từ các dữ liệu đó. Vị trí phím nằm trong `layouts.ts`, tính theo đơn vị phím.

## Đánh đổi

- Không trưng được chất liệu và ánh sáng như ảnh chụp.
- Bù lại, thêm màu mới không cần thêm ảnh, và Builder dùng lại đúng các component này.
- SVG nằm trong HTML nên làm trang nặng hơn. Vì vậy các phím cùng màu được gộp thành một path trong danh sách.
