# 3. Vẽ sản phẩm bằng SVG từ dữ liệu

## Bối cảnh

Sản phẩm là hư cấu nên không có ảnh thật, và ảnh của hãng khác thì vướng bản quyền. Keyboard Builder (ADR 0009) cần ghép kit, switch và keycap bất kỳ thành một hình.

## Quyết định

Mỗi phiên bản lưu ba màu, mỗi kit lưu layout. Frontend vẽ sản phẩm từ các dữ liệu đó. Vị trí phím nằm trong `layouts.ts`, tính theo đơn vị phím.

Có hai góc nhìn từ cùng dữ liệu đó. Hình nhìn thẳng (`keyboard-art.tsx`) dùng khi khách gõ thử hoặc ráp phím. Hình nhìn nghiêng (`solids.tsx`, phép chiếu nằm trong `isometric.ts`) dùng để trưng sản phẩm. Màu nền sau mỗi sản phẩm cũng tính từ dữ liệu, trong `mat.ts`.

## Đánh đổi

- Không trưng được chất liệu và ánh sáng như ảnh chụp.
- Bù lại, thêm màu mới không cần thêm ảnh, và Builder dùng lại đúng các component này.
- SVG nằm trong HTML nên làm trang nặng hơn: trang danh sách 12 sản phẩm khoảng 80 KB sau khi nén. Để giữ mức đó, các hình giống nhau chỉ vẽ một lần rồi dùng lại, và component vẽ là client component. Nếu không, React gửi mỗi hình hai lần, một lần trong HTML và một lần trong dữ liệu đi kèm.
