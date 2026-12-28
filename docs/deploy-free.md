# Hướng dẫn đẩy HNExpress lên server miễn phí (chạy 24/7 khi tắt máy)

Kiến trúc miễn phí (**0đ**, có HTTPS sẵn, hỗ trợ SignalR real-time):
- **MySQL 8:** **Aiven** (Free Tier)
- **Backend API + SignalR:** **Render** (Free Docker Web Service)
- **Web Admin / Shop (`frontend/`):** **Vercel**
- **App Shipper PWA (`shipper-app/`):** **Vercel**

---

## Bước 1: Tạo Database MySQL trên Aiven (Free)
1. Đăng nhập https://aiven.io → **Create service** → chọn **MySQL** → gói **Free**.
2. Tạo xong, copy các thông số: `Host`, `Port`, `User`, `Password`, `Database name` (thường là `defaultdb`).
3. Import 2 file SQL theo thứ tự (dùng DBeaver / MySQL Workbench / CLI):
   1. `database/schema.sql`
   2. `database/seed.sql`
4. Ghép chuỗi kết nối cho Backend (thay thông số thật của bạn):
   ```text
   Server=<HOST>;Port=<PORT>;Database=<DB_NAME>;User=<USER>;Password=<PASSWORD>;SslMode=Required;
   ```

---

## Bước 2: Deploy Backend lên Render (Free Docker)
1. Đăng nhập https://render.com → kết nối GitHub repo `VoThanhNguyen02/HNExpress` (chọn branch **`admin-dashboard-ui`**).
2. Chọn **New + → Blueprint** (đọc tự động file `render.yaml`) **hoặc** **New + → Web Service**:
   - **Root Directory:** `backend`
   - **Runtime:** `Docker`
   - **Plan:** `Free`
   - **Health Check Path:** `/health`
3. Điền các **Environment Variables**:
   - `ASPNETCORE_ENVIRONMENT` = `Production`
   - `ConnectionStrings__DefaultConnection` = *(chuỗi kết nối Aiven ở Bước 1)*
   - `Jwt__Key` = *(chuỗi bí mật >= 32 ký tự)*
   - `Cors__AllowedOrigins__0` = *(tạm để trống, điền URL Web Vercel sau Bước 3)*
   - `Cors__AllowedOrigins__1` = *(tạm để trống, điền URL Shipper Vercel sau Bước 3)*
   - *(Tùy chọn)* `Smtp__Host`, `Smtp__Port=587`, `Smtp__EnableSsl=true`, `Smtp__Username`, `Smtp__Password`, `Smtp__From`
   - *(Tùy chọn)* `Gemini__ApiKey`, `Gemini__Model=gemini-helium`
4. Bấm **Deploy** → đợi xong sẽ có URL dạng:
   ```text
   https://hnexpress-api.onrender.com
   ```
   Kiểm tra sống: mở `https://hnexpress-api.onrender.com/health` → thấy `{"status":"healthy"}` là OK!

---

## Bước 3: Deploy Web & App Shipper lên Vercel (2 project từ 1 repo)

### 3A. Web Admin / Khách hàng (`frontend`)
1. Vào https://vercel.com → **Add New → Project** → chọn repo `HNExpress` (branch `admin-dashboard-ui`).
2. **Root Directory:** chọn `frontend` (Framework: **Vite**).
3. Thêm Environment Variable:
   - `VITE_API_URL` = `https://hnexpress-api.onrender.com` *(không có dấu `/` ở cuối)*
4. Bấm **Deploy** → nhận URL ví dụ: `https://hnexpress-web.vercel.app`.

### 3B. App Shipper PWA (`shipper-app`)
1. Trên Vercel → **Add New → Project** → chọn lại repo `HNExpress` (branch `admin-dashboard-ui`).
2. **Root Directory:** chọn `shipper-app` (Framework: **Vite**).
3. Thêm Environment Variable:
   - `VITE_API_URL` = `https://hnexpress-api.onrender.com` *(không có dấu `/` ở cuối)*
4. Bấm **Deploy** → nhận URL ví dụ: `https://hnexpress-shipper.vercel.app`.

*(2 file `frontend/vercel.json` và `shipper-app/vercel.json` đã cấu hình sẵn SPA rewrite & `no-cache` cho `/index.html`.)*

---

## Bước 4: Cập nhật CORS trên Render & cấp quyền ADMIN
1. Quay lại Render → **Environment** của `hnexpress-api` → cập nhật:
   - `Cors__AllowedOrigins__0` = `https://hnexpress-web.vercel.app`
   - `Cors__AllowedOrigins__1` = `https://hnexpress-shipper.vercel.app`
   *(Không có dấu `/` cuối!)* → bấm **Save & Deploy**.
2. Mở `https://hnexpress-web.vercel.app` → đăng ký 1 tài khoản bình thường.
3. Chạy câu SQL sau trên Aiven MySQL để cấp quyền **`ADMIN`** cho tài khoản đó:
   ```sql
   INSERT IGNORE INTO user_roles (user_id, role_id)
   SELECT u.id, r.id
   FROM users u
   JOIN roles r ON r.code = 'ADMIN'
   WHERE u.email = 'email-cua-ban@gmail.com';
   ```
4. Đăng xuất & đăng nhập lại là có toàn quyền quản trị.

---

## Bước 5: Dùng QR App Shipper online
- Vào **Web → Shipper → bấm `QR kích hoạt` / `QR đăng nhập`**.
- Trong ô **Địa chỉ App Shipper**, dán URL Vercel của App Shipper:
  ```text
  https://hnexpress-shipper.vercel.app
  ```
- App sẽ tự lưu URL này vào trình duyệt. Từ giờ **bạn bè ở bất kỳ đâu, kể cả khi cậu tắt máy tính**, quét QR vẫn vào app và nhận đơn real-time SignalR bình thường!

---

## Lưu ý nhỏ với gói Free
- **Render Free** tự tạm "ngủ" sau 15 phút không có truy cập; lần mở đầu tiên sau đó mất ~20–40s để backend thức dậy (các request sau chạy tức thì).
- Mọi lần `git push origin admin-dashboard-ui` về sau, **cả Vercel lẫn Render đều tự cập nhật bản mới**.
- **Không commit `.env` lên GitHub** — chỉ điền secret trực tiếp trong bảng Environment Variables của Render.
