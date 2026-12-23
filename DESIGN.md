# Giao diện

Ý tưởng chung: **sản phẩm nằm trên tấm lót bàn mang màu của chính nó**. Phần còn lại của trang giữ yên lặng để sản phẩm nổi lên.

Các giá trị nằm trong [`globals.css`](apps/web/src/app/globals.css).

## Màu

| Tên     | Mã        | Dùng cho                                         |
| ------- | --------- | ------------------------------------------------ |
| `desk`  | `#e4e9ef` | Nền trang                                        |
| `tile`  | `#f3f6f9` | Khối nằm trên nền: tóm tắt đơn, thẻ linh kiện    |
| `line`  | `#c5ceda` | Đường kẻ mảnh, viền ô nhập                       |
| `ink`   | `#17233a` | Chữ, đường kẻ đậm, chân trang                    |
| `muted` | `#4f5d75` | Chữ phụ, chỉ trên `desk` và `tile`               |
| `esc`   | `#cf3820` | Nút chính và báo lỗi, như phím Esc trên bàn phím |

Màu tấm lót không chọn tay. [`matOf`](apps/web/src/features/catalog/art/mat.ts) lấy sắc độ từ màu nổi nhất của sản phẩm, rồi đưa về độ sáng đủ để đọc chữ `ink`. Trên tấm lót, chữ phụ dùng `ink/80`, không dùng `muted`.

## Chữ

Một font duy nhất là Archivo. Tiêu đề dùng bản rộng và đậm (`font-stretch: 118%`, 800). Giá tiền luôn dùng `tabular-nums`. Không đặt dòng chữ nhỏ phía trên tiêu đề.

## Nút

`keycap` vẽ nút như một phím thật: mặt trên nằm trong bốn cạnh sẫm hơn. Khi nhấn, mặt trên lún xuống còn viền ngoài đứng yên. Mỗi màn hình có nhiều nhất một `keycap-primary`.

Chỉ dùng kiểu phím cho việc cần bấm. Bộ lọc, sắp xếp và điều hướng là link chữ, mục đang chọn được gạch chân.

## Bố cục

- `.page` giữ một cột nội dung rộng tối đa 76rem. `.bleed` trải hết chiều ngang nhưng chữ vẫn thẳng hàng với phần còn lại của trang.
- Nhóm thông tin bằng khoảng trống và đường kẻ `ink` 2px. Không lồng thẻ trong thẻ.
- Trang chủ và trang sản phẩm được phép rực rỡ. Trang ráp, giỏ hàng và đặt hàng phải tiết chế để khách tập trung.
- Trang hỗ trợ chỉ có chữ. Câu đầu tiên trả lời luôn điều khách hỏi, chi tiết nằm bên dưới.
- Trang quản trị dùng chung màu và nút, nhưng không có tấm lót lớn.

## Chuyển động

Có ba chuyển động, mỗi cái giải thích một điều: phím lún theo tay gõ, màu lan từ trái sang phải khi đổi bộ, và bàn phím tách lớp khi cuộn. Tất cả đều tắt khi máy bật giảm chuyển động.
