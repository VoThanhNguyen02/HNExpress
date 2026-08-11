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
- `GET http://localhost:8080/api/shipments`: danh sách đơn.
- `POST http://localhost:8080/api/shipments`: tạo đơn mẫu.

Ví dụ JSON cho POST:

```json
{
  "trackingNumber": "HNX-0001",
  "senderName": "Nguyen Van A",
  "receiverName": "Tran Thi B",
  "status": "Created"
}
```

Hiện database được khởi tạo bằng `EnsureCreated` để bộ khung chạy ngay. Khi schema bắt đầu phát triển, nên chuyển sang Entity Framework Core migrations.
