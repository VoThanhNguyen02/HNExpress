# Hướng dẫn cài đặt HNExpress (`.env`, Email OTP & tạo Admin)

Tài liệu này giúp bạn kéo project về máy mới và chạy đầy đủ **MySQL + Backend + Web + App Shipper + SignalR** chỉ trong vài phút.

---

## 1. Clone project về máy

```bash
git clone -b admin-dashboard-ui https://github.com/VoThanhNguyen02/HNExpress.git
cd HNExpress
```

*(Nếu đã clone trước đó, chỉ cần `git pull origin admin-dashboard-ui`.)*

---

## 2. Tạo file `.env`

> File `.env` nằm trong `.gitignore` nên **không có sẵn trên GitHub** (để tránh lộ mật khẩu và API key).

Sao chép file mẫu `.env.example` thành `.env`:

- **Windows (PowerShell / CMD):**
  ```powershell
  copy .env.example .env
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```

### Ý nghĩa từng biến trong `.env`

| Biến | Bắt buộc? | Giải thích |
|---|---|---|
| `MYSQL_DATABASE` | Nên đặt | Tên database MySQL (mặc định `hnexpress`) |
| `MYSQL_USER` | Nên đặt | Tài khoản DB cho backend |
| `MYSQL_PASSWORD` | Nên đặt | Mật khẩu tài khoản DB |
| `MYSQL_ROOT_PASSWORD` | Nên đặt | Mật khẩu root MySQL |
| `JWT_KEY` | **Bắt buộc** | Chuỗi bí mật ký token đăng nhập, **phải dài tối thiểu 32 ký tự** |
| `SMTP_HOST` | Tùy chọn | Server gửi mail (Gmail: `smtp.gmail.com`). Bỏ trống khi dev thì OTP in trong `docker logs` |
| `SMTP_PORT` | Tùy chọn | Cổng SMTP (Gmail TLS: `587`) |
| `SMTP_ENABLE_SSL` | Tùy chọn | Bật SSL/TLS (`true`) |
| `SMTP_USERNAME` | Khi bật SMTP | Địa chỉ email gửi thư (vd: `your-email@gmail.com`) |
| `SMTP_PASSWORD` | Khi bật SMTP | **Mật khẩu ứng dụng (App Password) 16 ký tự** của Gmail — không phải mật khẩu đăng nhập thường |
| `SMTP_FROM` | Khi bật SMTP | Email hiển thị ở mục người gửi (thường giống `SMTP_USERNAME`) |
| `GEMINI_API_KEY` | Tùy chọn | Key từ Google AI Studio để bật trợ lý AI. Bỏ trống thì chatbot vẫn chạy chế độ trả lời nhanh nội bộ |
| `GEMINI_MODEL` | Tùy chọn | Model Gemini sử dụng (mặc định `gemini-helium`) |

#### Cách tạo `JWT_KEY` nhanh (PowerShell)
```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

#### Cách lấy `SMTP_PASSWORD` từ Gmail (gửi OTP thật)
1. Vào **Quản lý tài khoản Google → Bảo mật**.
2. Bật **Xác minh 2 bước (2-Step Verification)**.
3. Tìm mục **Mật khẩu ứng dụng (App passwords)**.
4. Đặt tên (vd: `HNExpress`) → bấm **Tạo** → copy **16 ký tự** (bỏ khoảng trắng) dán vào `SMTP_PASSWORD` trong `.env`.
5. Khởi động lại backend để nhận biến môi trường mới:
   ```bash
   docker compose up -d --build backend
   ```

> **Lưu ý khi chưa cấu hình SMTP:** Bạn vẫn đăng ký & quên mật khẩu được bình thường — lấy mã OTP 6 số trong log backend:
> ```bash
> docker logs --tail 50 hnexpress-backend-1
> ```

---

## 3. Chạy toàn bộ hệ thống bằng Docker

```bash
docker compose up -d --build
```

Sau khi chạy xong:
- **Web Admin / Khách hàng:** `http://localhost:5173`
- **App Shipper (PWA):** `http://localhost:5174`
- **Backend API & Swagger:** `http://localhost:8080/swagger`
- **Health check:** `http://localhost:8080/health`
- **MySQL 8.4:** `localhost:3306`

*(Lần chạy đầu tiên với volume MySQL mới, Docker tự nạp `database/schema.sql` và `database/seed.sql`.)*

---

## 4. Tạo tài khoản `ADMIN` đầu tiên

Vì `database/seed.sql` **không lưu mật khẩu cứng**, hãy làm đúng 2 bước sau để có Admin đầu tiên:

### Bước 1: Đăng ký 1 tài khoản bình thường trên Web
- Mở `http://localhost:5173` → bấm **Đăng ký tài khoản**.
- Nhập tên, email (vd: `admin@example.com`), SĐT, mật khẩu và xác minh OTP.

### Bước 2: Cấp quyền `ADMIN` cho tài khoản đó trong MySQL
Chạy lệnh SQL sau (thay `admin@example.com` bằng email bạn vừa đăng ký, và `hnexpress` bằng giá trị `MYSQL_DATABASE` trong `.env`):

```powershell
# PowerShell (Windows)
"INSERT IGNORE INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u JOIN roles r ON r.code = 'ADMIN' WHERE u.email = 'admin@example.com';" | docker exec -i hnexpress-mysql-1 sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
```

```bash
# macOS / Linux / Git Bash
docker exec -i hnexpress-mysql-1 sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' <<'SQL'
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u
JOIN roles r ON r.code = 'ADMIN'
WHERE u.email = 'admin@example.com';
SQL
```

### Bước 3: Đăng xuất & đăng nhập lại
- Đăng xuất khỏi `http://localhost:5173` rồi đăng nhập lại.
- Sidebar sẽ hiện đầy đủ menu quản trị (**Điều phối, Shipper, Kho/Bưu cục, Khách hàng, COD & Đối soát, Báo cáo, Tài khoản & quyền**).
- Từ Admin thứ 2 trở đi (hoặc thêm `DISPATCHER`, `WAREHOUSE_STAFF`), bạn tạo trực tiếp ngay trên trang **Tài khoản & quyền** trên Web — không cần chạy SQL nữa!

---

## 5. Lưu ý khi `git pull` lên database cũ

Nếu máy bạn đã chạy HNExpress từ bản cũ (chưa có cột ảnh avatar và chữ ký giao hàng POD), chạy 2 lệnh sau để nâng cấp schema mà **không mất dữ liệu**:

```sql
ALTER TABLE users ADD COLUMN avatar_url MEDIUMTEXT NULL AFTER phone;
ALTER TABLE delivery_attempts
  MODIFY COLUMN proof_image_url MEDIUMTEXT NULL,
  ADD COLUMN signature_url MEDIUMTEXT NULL AFTER proof_image_url;
```

## 6. Kiểm tra nhanh sau khi cập nhật

```bash
docker ps
docker compose logs --tail 30 backend
```

*(Đừng bao giờ commit file `.env` lên GitHub — chỉ commit `.env.example`!)*
