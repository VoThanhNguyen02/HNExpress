# HNExpress

Khung ứng dụng gồm React (Vite), ASP.NET Core Web API, MySQL và Docker Compose.

## Chạy dự án

1. Cài và mở Docker Desktop.
2. Sao chép `.env.example` thành `.env`, rồi thay các mật khẩu mẫu.
3. Tại thư mục dự án, chạy `docker compose up --build`.
4. Mở frontend tại http://localhost:5173.
5. Swagger API ở http://localhost:8080/swagger.

Lần chạy đầu cần tải image và package nên sẽ lâu hơn. Dữ liệu MySQL nằm trong volume `mysql_data` và được giữ lại khi container dừng.

## Điểm kiểm tra

- `GET http://localhost:8080/health`: tình trạng backend.
- `GET http://localhost:8080/api/shipments?page=1&pageSize=100`: danh sách vận đơn.
- `POST http://localhost:8080/api/shipments`: tạo vận đơn, API tự sinh mã và trạng thái `CREATED`.

Hai endpoint vận đơn yêu cầu `Authorization: Bearer <accessToken>` và vai trò
`ADMIN`, `DISPATCHER` hoặc `WAREHOUSE_STAFF`. Tài khoản đăng ký công khai chỉ nhận
vai trò `CUSTOMER`, không được xem toàn bộ vận đơn của hệ thống.

Ví dụ JSON cho POST:

```json
{
  "senderName": "Nguyen Van A",
  "receiverName": "Tran Thi B"
}
```

Schema được quản lý bằng `database/schema.sql` và dữ liệu tham chiếu trong
`database/seed.sql`. Docker tự áp dụng hai file khi khởi tạo volume MySQL mới;
với volume đã có dữ liệu, áp dụng bổ sung hai file trước khi dùng chức năng tài khoản.
Các script dùng CREATE TABLE IF NOT EXISTS, không xóa bảng. Backend không tự sửa
schema khi khởi động. Bảng `Shipments` hiện có được giữ nguyên; chưa chuyển dữ liệu
sang bảng nghiệp vụ `orders`.

Backend chính là `backend` (.NET 8); `HNExpress.Api` là project phụ .NET 10,
không được Docker Compose sử dụng. Frontend dùng chung `VITE_API_URL`, mặc định
`http://localhost:8080`. Cài frontend bằng `npm ci`, build bằng `npm run build`.
Máy chạy backend trực tiếp cần ASP.NET Core Runtime 8; Docker đã chứa runtime này.

Khôi phục mật khẩu gồm `forgot-password` → `verify-reset-code` → `reset-password`
trong `/api/auth`. Mã có hiệu lực 10 phút, tối đa 5 lần thử sai, chỉ dùng một lần.
Giao dịch database bảo vệ việc kiểm tra và sử dụng mã; endpoint auth giới hạn
10 yêu cầu/phút theo IP. JWT cần khóa tối thiểu 32 byte và có thời hạn 60 phút.

Để gửi email thật, cấu hình các biến `SMTP_*` theo `.env.example`, rồi tạo lại
container backend. Khi chưa có SMTP, môi trường Development ghi mã trong log
backend; Production trả 503 thay vì báo đã gửi email. Không dùng log mã trong production.

Kiểm thử tích hợp với Docker Development: `node scripts/verify-api.mjs`.
Script kiểm tra JWT 401/403, quyền nhân viên, tạo/đọc vận đơn, xác minh mã sai,
đổi mật khẩu, mã hết hạn và dùng lại mã. Nó giữ lại vận đơn thử và khóa tài khoản
thử sau khi chạy, không xóa dữ liệu. Script tự đợi nếu chạm giới hạn yêu cầu.

Lưu ý cấu hình tại máy phát triển: `.env` hiện chọn `hnexpress_dev`; dữ liệu vận
đơn cũ trong `hnexpress` vẫn được giữ riêng, chưa sao chép sang `hnexpress_dev`.
Dashboard, điều phối, shipper, kho, khách hàng, COD và báo cáo hiện vẫn dùng dữ liệu
mẫu. Trang Orders kết nối bảng `Shipments`; các cột địa chỉ, trọng lượng, phí và COD
chưa có trường tương ứng trong API vận đơn đơn giản này.
