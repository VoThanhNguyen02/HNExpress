# HNExpress — Shipper App Roadmap

> Thư mục làm việc chính: `shipper-app/` (tách riêng với `frontend/` và `backend/` để hạn chế tối đa git conflict khi làm song song).

## Đã hoàn thành
- Đăng nhập & kích hoạt tài khoản shipper bằng **mã QR 1 lần** (`shipper_activation_tokens`, SHA-256, 24h)
- Tách riêng **`QR đăng nhập`** (mở thẳng trang đăng nhập, điền sẵn `?email=`) và tự redirect về Đăng nhập khi quét lại mã kích hoạt cũ đã dùng
- Bật/tắt trạng thái làm việc **Sẵn sàng (`AVAILABLE`) / Ngoại tuyến (`OFFLINE`)**
- **Real-time SignalR (~0.1s)** qua `/hubs/realtime` (kèm 30s fallback poll), tự nhảy đơn mới & toast khi có đơn phân công / đơn bị hủy
- **3 tab rõ ràng**: `Cần xử lý` | `Giao lại / Hoàn` | `Đã xong` (hiện luôn đơn **`CANCELLED`** có banner cảnh báo không đi giao)
- Quản lý nhiệm vụ: **Nhận / Từ chối / Xác nhận lấy hàng / Bắt đầu đi giao**
- **Bằng chứng giao hàng (POD)**: chụp ảnh kiện hàng (nén `max 960px` JPEG), khách ký tay trên `<canvas>`, lưu tọa độ GPS & xem lại trên Admin Web (`OrderDetailPage.jsx`)
- **Giao thất bại chuẩn hóa 5 mã lý do** (`NO_ANSWER`, `RESCHEDULED`, `WRONG_ADDRESS`, `REFUSED`, `OTHER`), tự đếm `1/3 → 3/3` và tự chuyển `RETURNING`
- **Luồng hoàn hàng `RETURNING → RETURNED`**: thẻ đơn hoàn hiện rõ địa chỉ Người gửi / Shop + gọi shop + chỉ đường trả shop + nút **`Xác nhận đã trả hoàn shop`** (`POST /api/shipper/orders/{id}/confirm-return`)
- Gọi điện nhanh & mở **Google Maps chỉ đường**
- Xem tổng **COD đang giữ** & **COD thu hôm nay**
- Tự trả shipper cũ về `AVAILABLE` khi điều phối gán lại đơn cho shipper khác

---

## Task giao bạn làm tiếp (thuần Frontend trong `shipper-app/`)
1. **Tìm kiếm nhanh & lọc chi tiết trong tab nhiệm vụ**
   - Ô tìm theo mã vận đơn / 4 số cuối / tên / SĐT người nhận (dữ liệu đã có sẵn trong `orders`).
   - Nút lọc phụ `Tất cả` | `Cần lấy` (`CREATED`, `WAITING_PICKUP`) | `Cần giao` (`PICKED_UP`, `OUT_FOR_DELIVERY`, `AT_*`).
2. **Nâng cấp trải nghiệm đăng nhập & thẻ đơn**
   - Nút **Hiện / Ẩn mật khẩu** ở `LoginScreen` và `ActivateScreen`.
   - Làm nổi bật **số tiền COD cần thu** (màu đỏ/cam rõ ràng) ngay đầu mỗi thẻ đơn + nút copy nhanh địa chỉ / gửi SMS mẫu cho khách (*"Shipper HNExpress sắp giao đơn..."*).
3. **Hoàn thiện giao diện tab `Tôi` (dùng API sẵn có của Backend)**
   - Hiển thị & cập nhật **ảnh avatar** (`GET /api/profile`, `PUT /api/profile/avatar` — ảnh nén 256×256 JPEG).
   - Form **đổi mật khẩu** ngay trong tab `Tôi` (`POST /api/profile/change-password`).
   - Tự tính & hiển thị **thống kê hiệu suất cá nhân** (tổng đơn đã giao, số đơn hoàn, tỷ lệ thành công %) từ mảng `orders`.
4. **Quét mã QR trên tem kiện hàng A6/K80 bằng camera**
   - Thêm nút `Quét QR` dùng camera điện thoại (`html5-qrcode` hoặc `BarcodeDetector`) → mở thẳng đúng thẻ đơn khớp `trackingNumber` để xác nhận lấy / giao nhanh.
5. **Trau chuốt UI mobile (PWA)**
   - Loading skeleton thay chữ `"Đang tải..."`, toast đẹp hơn, dark mode (tùy chọn), icon app / manifest PWA.

## Task cần phối hợp thêm Backend (`backend/`)
- **Lịch sử COD chi tiết từng đơn**: thêm endpoint `GET /api/shipper/cod` (liệt kê từng giao dịch *Đang giữ / Đã đối soát*).
- **Ảnh bằng chứng khi `Giao thất bại`**: mở rộng `FailDelivery` nhận `ProofImageUrl` tương tự `DeliverOrder`.
- **Tối ưu tuyến giao (Route Order)** theo GPS hiện tại & **Offline Queue** (mất mạng 4G vẫn lưu tạm, có mạng tự gửi lên server).

## Quy ước làm việc nhóm
- Tạo branch riêng từ `admin-dashboard-ui`, ví dụ: `git checkout -b feat/shipper-app-ui`.
- Chỉ sửa trong `shipper-app/` (không động vào `frontend/`, `backend/`, `database/`) để khỏi conflict.
- Test chạy qua Docker: `docker compose up -d --build shipper-app` rồi mở `http://localhost:5174`.
