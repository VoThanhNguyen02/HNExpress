-- HN Express - initial reference data
-- Passwords are not inserted here. The backend must hash and create the first Admin account.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

INSERT INTO roles (code, name, description)
VALUES
    ('ADMIN', 'Quản trị viên', 'Quản trị toàn bộ hệ thống'),
    ('DISPATCHER', 'Điều phối viên', 'Điều phối đơn hàng và shipper'),
    ('WAREHOUSE_STAFF', 'Nhân viên kho', 'Tiếp nhận, xuất kho và cập nhật hành trình'),
    ('SHIPPER', 'Nhân viên giao hàng', 'Nhận và giao các đơn được phân công'),
    ('CUSTOMER', 'Khách hàng', 'Tạo và theo dõi đơn hàng của mình')
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    description = VALUES(description),
    is_active = TRUE;

INSERT INTO warehouses (
    code,
    name,
    warehouse_type,
    province,
    district,
    ward,
    address_line,
    phone
)
VALUES (
    'HCM-01',
    'Trung tâm khai thác TP.HCM',
    'ORIGIN_HUB',
    'Thành phố Hồ Chí Minh',
    'Thành phố Thủ Đức',
    NULL,
    'Địa chỉ mẫu - cập nhật trước khi dùng production',
    NULL
)
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    is_active = TRUE;

