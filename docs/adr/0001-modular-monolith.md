# 1. Modular monolith, Clean Architecture bên trong mỗi module

## Bối cảnh

Shop có vài mảng nghiệp vụ khác nhau (danh mục, tồn kho, đơn hàng, thanh toán) nhưng chỉ một người phát triển và một lượng truy cập nhỏ.

## Quyết định

Một ứng dụng NestJS, chia theo module nghiệp vụ. Bên trong mỗi module có bốn lớp, phụ thuộc chỉ đi vào trong:

| Lớp              | Được biết về                   |
| ---------------- | ------------------------------ |
| `domain`         | Chỉ domain                     |
| `application`    | `domain` và `@shop/contracts`  |
| `infrastructure` | Lớp trong, Drizzle, PostgreSQL |
| `presentation`   | `application`, NestJS          |

Module này chỉ được gọi module khác qua lớp `application`.

`dependency-cruiser` kiểm tra các luật trên trong `pnpm lint`, nên vi phạm sẽ làm hỏng CI chứ không chờ người review phát hiện.

## Đánh đổi

- Thêm vài file và một bước ánh xạ giữa domain với bảng dữ liệu.
- Đổi lại, luật nghiệp vụ được test không cần database hay NestJS.
- Không chọn microservices: chi phí vận hành và giao dịch phân tán không đáng ở quy mô này. Ranh giới module giữ sẵn đường tách sau này.
