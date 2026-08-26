# HN Express Database ERD

Tài liệu này mô tả cấu trúc database dự kiến cho hệ thống HN Express. Đây là bản thiết kế, chưa phải migration đang chạy trong MySQL.

## Nguyên tắc thiết kế

- Tên bảng và cột trong MySQL dùng `snake_case`.
- Khóa chính dùng `BIGINT` cho dữ liệu nghiệp vụ có thể tăng nhanh.
- Tiền tệ dùng `DECIMAL(18,2)`, không dùng `FLOAT` hoặc `DOUBLE`.
- Thời gian lưu theo UTC và đặt hậu tố `_at_utc`.
- Email, mã tài khoản, mã kho và mã vận đơn phải duy nhất.
- Mật khẩu chỉ lưu dạng hash trong `password_hash`.
- Không xóa cứng đơn hàng đã phát sinh; sử dụng trạng thái.
- Thông tin người gửi và người nhận được lưu dạng snapshot trong đơn hàng.

## Sơ đồ quan hệ

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : grants
    users ||--o| customer_profiles : owns
    users ||--o| shipper_profiles : owns

    customer_profiles ||--o{ orders : creates
    warehouses ||--o{ orders : origin
    warehouses ||--o{ orders : destination
    orders ||--o{ order_routes : travels
    warehouses ||--o{ order_routes : receives

    orders ||--|{ order_items : contains
    orders ||--o{ order_status_history : tracks
    orders ||--o{ shipper_assignments : assigned
    orders ||--o{ delivery_attempts : attempted
    orders ||--o{ cod_transactions : reconciles
    cod_reconciliations ||--|{ cod_reconciliation_items : contains
    orders ||--o{ cod_reconciliation_items : included
    users ||--o{ cod_reconciliations : creates

    shipper_profiles ||--o{ shipper_assignments : receives
    shipper_profiles ||--o{ delivery_attempts : performs
    shipper_profiles ||--o{ cod_transactions : collects

    users ||--o{ order_status_history : changes
    users ||--o{ shipper_assignments : dispatches

    roles {
        int id PK
        varchar code UK
        varchar name
        varchar description
        boolean is_active
        datetime created_at_utc
    }

    users {
        bigint id PK
        varchar full_name
        varchar email UK
        varchar phone UK
        text password_hash
        boolean is_active
        datetime last_login_at_utc
        datetime created_at_utc
        datetime updated_at_utc
    }

    user_roles {
        bigint user_id PK,FK
        int role_id PK,FK
        datetime assigned_at_utc
        bigint assigned_by_user_id FK
    }

    customer_profiles {
        bigint id PK
        bigint user_id FK UK
        varchar customer_code UK
        varchar company_name
        varchar tax_code
        varchar default_address
        datetime created_at_utc
    }

    shipper_profiles {
        bigint id PK
        bigint user_id FK UK
        varchar shipper_code UK
        varchar vehicle_type
        varchar license_plate
        varchar identity_number
        varchar working_status
        decimal current_latitude
        decimal current_longitude
        datetime location_updated_at_utc
        datetime created_at_utc
    }

    warehouses {
        int id PK
        varchar code UK
        varchar name
        varchar warehouse_type
        varchar province
        varchar district
        varchar ward
        varchar address_line
        varchar phone
        boolean is_active
        datetime created_at_utc
    }

    order_routes {
        bigint id PK
        bigint order_id FK
        int warehouse_id FK
        int sequence_number
        varchar route_status
        datetime expected_arrival_at_utc
        datetime arrived_at_utc
        datetime departed_at_utc
    }

    orders {
        bigint id PK
        varchar tracking_number UK
        bigint customer_id FK
        int origin_warehouse_id FK
        int destination_warehouse_id FK
        varchar sender_name
        varchar sender_phone
        varchar sender_address
        varchar receiver_name
        varchar receiver_phone
        varchar receiver_address
        varchar service_type
        varchar current_status
        decimal total_weight
        decimal shipping_fee
        decimal cod_amount
        varchar note
        datetime created_at_utc
        datetime updated_at_utc
    }

    order_items {
        bigint id PK
        bigint order_id FK
        varchar item_name
        int quantity
        decimal weight
        decimal declared_value
        varchar description
    }

    order_status_history {
        bigint id PK
        bigint order_id FK
        bigint changed_by_user_id FK
        varchar previous_status
        varchar new_status
        varchar location
        varchar note
        datetime created_at_utc
    }

    shipper_assignments {
        bigint id PK
        bigint order_id FK
        bigint shipper_id FK
        bigint assigned_by_user_id FK
        varchar assignment_status
        datetime assigned_at_utc
        datetime accepted_at_utc
        datetime completed_at_utc
    }

    delivery_attempts {
        bigint id PK
        bigint order_id FK
        bigint shipper_id FK
        int attempt_number
        varchar result
        varchar failure_reason
        varchar proof_image_url
        decimal latitude
        decimal longitude
        datetime attempted_at_utc
    }

    cod_transactions {
        bigint id PK
        bigint order_id FK
        bigint shipper_id FK
        varchar transaction_type
        decimal amount
        varchar status
        varchar reference_code
        datetime collected_at_utc
        datetime reconciled_at_utc
        datetime created_at_utc
    }

    cod_reconciliations {
        bigint id PK
        varchar reconciliation_code UK
        bigint created_by_user_id FK
        varchar reconciliation_type
        varchar status
        decimal total_amount
        int total_orders
        datetime created_at_utc
        datetime confirmed_at_utc
    }

    cod_reconciliation_items {
        bigint id PK
        bigint reconciliation_id FK
        bigint order_id FK
        decimal cod_amount
        varchar item_status
        datetime created_at_utc
    }
```

## Giải thích nhóm bảng

### Tài khoản và phân quyền

- `roles`: danh mục vai trò trong hệ thống.
- `users`: thông tin đăng nhập dùng chung cho Admin, điều phối viên, nhân viên kho, shipper và khách hàng.
- `user_roles`: bảng trung gian cho phép một tài khoản có nhiều vai trò.
- `customer_profiles`: dữ liệu nghiệp vụ riêng của khách hàng.
- `shipper_profiles`: dữ liệu nghiệp vụ riêng của shipper.

### Đơn hàng và kho vận

- `warehouses`: kho nguồn, kho đích, bưu cục hoặc trung tâm trung chuyển.
- `orders`: vận đơn và thông tin người gửi, người nhận.
- `order_items`: danh sách hàng hóa trong một vận đơn.
- `order_status_history`: lịch sử không chỉnh sửa của mỗi lần đổi trạng thái.
- `order_routes`: thứ tự các kho và trung tâm mà đơn hàng phải đi qua.

### Điều phối và giao hàng

- `shipper_assignments`: lưu lịch sử phân công đơn cho shipper.
- `delivery_attempts`: lưu từng lần giao, lý do thất bại và bằng chứng giao hàng.
- `cod_transactions`: lưu việc shipper thu COD và công ty thực hiện đối soát.
- `cod_reconciliations`: phiên hoặc bảng kê đối soát COD.
- `cod_reconciliation_items`: các đơn hàng nằm trong một bảng kê đối soát.

## Quan hệ quan trọng

- Một `user` có thể có nhiều `roles` thông qua bảng `user_roles`.
- Một khách hàng có thể tạo nhiều đơn hàng.
- Một đơn hàng có ít nhất một dòng hàng hóa.
- Một đơn có nhiều bản ghi lịch sử trạng thái.
- Một đơn có thể được điều phối lại nhiều lần nên không lưu shipper trực tiếp trong bảng `orders`.
- Một đơn có thể giao thất bại nhiều lần trước khi thành công hoặc hoàn hàng.
- Một đơn có thể phát sinh nhiều giao dịch COD như thu tiền, bàn giao và đối soát.
- Một đơn có thể đi qua nhiều kho; thứ tự được lưu trong `order_routes.sequence_number`.
- Một bảng kê COD chứa nhiều đơn hàng.

## Thứ tự triển khai

1. `roles`, `users`, `user_roles`.
2. `customer_profiles`, `warehouses`.
3. `orders`, `order_items`, `order_status_history`, `order_routes`.
4. `shipper_profiles`, `shipper_assignments`.
5. `delivery_attempts`, `cod_transactions`, `cod_reconciliations`, `cod_reconciliation_items`.

## Các quyết định đã chốt

- Một tài khoản có thể sở hữu nhiều vai trò.
- Một đơn có thể chứa nhiều loại hàng thông qua `order_items`.
- Phiên bản đầu chưa tách nhiều kiện hàng độc lập.
- Một đơn có thể đi qua nhiều kho trung chuyển.
- Một đơn được giao tối đa ba lần trước khi chuyển sang hoàn hàng.
- COD được đối soát theo bảng kê chứa nhiều đơn.
