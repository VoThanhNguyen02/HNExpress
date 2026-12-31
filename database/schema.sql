-- HN Express - MySQL 8.4 schema
-- Design version: 2026-08-17
-- This script is non-destructive: it does not DROP existing tables.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- Current shipment API storage. Keep this table while the richer orders model is developed.
CREATE TABLE IF NOT EXISTS Shipments (
    Id INT NOT NULL AUTO_INCREMENT,
    TrackingNumber LONGTEXT NOT NULL,
    SenderName LONGTEXT NOT NULL,
    SenderPhone VARCHAR(20) NOT NULL DEFAULT '',
    ReceiverName LONGTEXT NOT NULL,
    ReceiverAddress VARCHAR(500) NOT NULL DEFAULT '',
    ReceiverProvinceCode VARCHAR(20) NOT NULL DEFAULT '',
    ReceiverWardCode VARCHAR(20) NOT NULL DEFAULT '',
    ShopOrderCode VARCHAR(60) NOT NULL DEFAULT '',
    Status LONGTEXT NOT NULL,
    CreatedAtUtc DATETIME(6) NOT NULL,
    PRIMARY KEY (Id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS roles (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_roles_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(20) NULL,
    avatar_url MEDIUMTEXT NULL,
    password_hash VARCHAR(500) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at_utc DATETIME(6) NULL,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    UNIQUE KEY uq_users_phone (phone),
    KEY ix_users_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS password_reset_codes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    code_hash VARCHAR(500) NOT NULL,
    expires_at_utc DATETIME(6) NOT NULL,
    verified_at_utc DATETIME(6) NULL,
    used_at_utc DATETIME(6) NULL,
    failed_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    KEY ix_password_reset_codes_user_created (
        user_id,
        created_at_utc
    ),

    KEY ix_password_reset_codes_expiry (
        expires_at_utc
    ),

    CONSTRAINT fk_password_reset_codes_user
        FOREIGN KEY (user_id)
        REFERENCES users (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS email_verification_codes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    code_hash VARCHAR(500) NOT NULL,
    expires_at_utc DATETIME(6) NOT NULL,
    used_at_utc DATETIME(6) NULL,
    failed_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY ix_email_verification_codes_user_created (user_id, created_at_utc),
    KEY ix_email_verification_codes_expiry (expires_at_utc),
    CONSTRAINT fk_email_verification_codes_user
        FOREIGN KEY (user_id)
        REFERENCES users (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT UNSIGNED NOT NULL,
    role_id INT UNSIGNED NOT NULL,
    assigned_by_user_id BIGINT UNSIGNED NULL,
    assigned_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (user_id, role_id),
    KEY ix_user_roles_role_id (role_id),
    KEY ix_user_roles_assigned_by (assigned_by_user_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE RESTRICT,
    CONSTRAINT fk_user_roles_assigned_by FOREIGN KEY (assigned_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS customer_profiles (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    customer_code VARCHAR(30) NOT NULL,
    company_name VARCHAR(180) NULL,
    tax_code VARCHAR(30) NULL,
    default_address VARCHAR(500) NULL,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_customer_profiles_user_id (user_id),
    UNIQUE KEY uq_customer_profiles_code (customer_code),
    KEY ix_customer_profiles_tax_code (tax_code),
    CONSTRAINT fk_customer_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS shipper_profiles (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    shipper_code VARCHAR(30) NOT NULL,
    vehicle_type VARCHAR(40) NULL,
    license_plate VARCHAR(20) NULL,
    identity_number VARCHAR(30) NULL,
    working_status VARCHAR(30) NOT NULL DEFAULT 'OFFLINE',
    current_latitude DECIMAL(10,7) NULL,
    current_longitude DECIMAL(10,7) NULL,
    location_updated_at_utc DATETIME(6) NULL,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_shipper_profiles_user_id (user_id),
    UNIQUE KEY uq_shipper_profiles_code (shipper_code),
    UNIQUE KEY uq_shipper_profiles_identity (identity_number),
    KEY ix_shipper_profiles_working_status (working_status),
    CONSTRAINT fk_shipper_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT ck_shipper_profiles_status CHECK (working_status IN ('OFFLINE','AVAILABLE','BUSY','SUSPENDED')),
    CONSTRAINT ck_shipper_profiles_latitude CHECK (current_latitude IS NULL OR current_latitude BETWEEN -90 AND 90),
    CONSTRAINT ck_shipper_profiles_longitude CHECK (current_longitude IS NULL OR current_longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS warehouses (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(30) NOT NULL,
    name VARCHAR(180) NOT NULL,
    warehouse_type VARCHAR(40) NOT NULL,
    province VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    ward VARCHAR(100) NULL,
    address_line VARCHAR(300) NOT NULL,
    phone VARCHAR(20) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_warehouses_code (code),
    KEY ix_warehouses_location (province, district),
    KEY ix_warehouses_is_active (is_active),
    CONSTRAINT ck_warehouses_type CHECK (warehouse_type IN ('POST_OFFICE','ORIGIN_HUB','TRANSIT_HUB','DESTINATION_HUB'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS orders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tracking_number VARCHAR(40) NOT NULL,
        shop_order_code VARCHAR(60) NULL,
    customer_id BIGINT UNSIGNED NOT NULL,
    origin_warehouse_id INT UNSIGNED NULL,
    destination_warehouse_id INT UNSIGNED NULL,
    sender_name VARCHAR(120) NOT NULL,
    sender_phone VARCHAR(20) NOT NULL,
    sender_address VARCHAR(500) NOT NULL,
    receiver_name VARCHAR(120) NOT NULL,
    receiver_phone VARCHAR(20) NOT NULL,
        receiver_province_code VARCHAR(20) NOT NULL DEFAULT '',
    receiver_ward_code VARCHAR(20) NOT NULL DEFAULT '',
    receiver_address VARCHAR(500) NOT NULL,
    service_type VARCHAR(40) NOT NULL DEFAULT 'STANDARD',
    current_status VARCHAR(40) NOT NULL DEFAULT 'CREATED',
    total_weight DECIMAL(12,3) NOT NULL DEFAULT 0,
    shipping_fee DECIMAL(18,2) NOT NULL DEFAULT 0,
    cod_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    note VARCHAR(1000) NULL,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_orders_tracking_number (tracking_number),
    KEY ix_orders_customer_created (customer_id, created_at_utc),
    KEY ix_orders_status_created (current_status, created_at_utc),
    KEY ix_orders_origin_warehouse (origin_warehouse_id),
    KEY ix_orders_destination_warehouse (destination_warehouse_id),
    CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customer_profiles (id) ON DELETE RESTRICT,
    CONSTRAINT fk_orders_origin_warehouse FOREIGN KEY (origin_warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
    CONSTRAINT fk_orders_destination_warehouse FOREIGN KEY (destination_warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
    CONSTRAINT ck_orders_service_type CHECK (service_type IN ('STANDARD','EXPRESS','SAME_DAY')),
    CONSTRAINT ck_orders_status CHECK (current_status IN ('CREATED','WAITING_PICKUP','PICKED_UP','AT_ORIGIN_WAREHOUSE','IN_TRANSIT','AT_DESTINATION_WAREHOUSE','OUT_FOR_DELIVERY','DELIVERED','DELIVERY_FAILED','RETURNING','RETURNED','CANCELLED')),
    CONSTRAINT ck_orders_weight CHECK (total_weight >= 0),
    CONSTRAINT ck_orders_shipping_fee CHECK (shipping_fee >= 0),
    CONSTRAINT ck_orders_cod_amount CHECK (cod_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    item_name VARCHAR(180) NOT NULL,
    quantity INT UNSIGNED NOT NULL DEFAULT 1,
    weight DECIMAL(12,3) NOT NULL DEFAULT 0,
    declared_value DECIMAL(18,2) NOT NULL DEFAULT 0,
    description VARCHAR(500) NULL,
    PRIMARY KEY (id),
    KEY ix_order_items_order_id (order_id),
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT,
    CONSTRAINT ck_order_items_quantity CHECK (quantity > 0),
    CONSTRAINT ck_order_items_weight CHECK (weight >= 0),
    CONSTRAINT ck_order_items_declared_value CHECK (declared_value >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS order_status_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    changed_by_user_id BIGINT UNSIGNED NULL,
    previous_status VARCHAR(40) NULL,
    new_status VARCHAR(40) NOT NULL,
    location VARCHAR(300) NULL,
    note VARCHAR(1000) NULL,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY ix_order_status_history_order_created (order_id, created_at_utc),
    KEY ix_order_status_history_user (changed_by_user_id),
    CONSTRAINT fk_order_status_history_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT,
    CONSTRAINT fk_order_status_history_user FOREIGN KEY (changed_by_user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT ck_order_status_history_new_status CHECK (new_status IN ('CREATED','WAITING_PICKUP','PICKED_UP','AT_ORIGIN_WAREHOUSE','IN_TRANSIT','AT_DESTINATION_WAREHOUSE','OUT_FOR_DELIVERY','DELIVERED','DELIVERY_FAILED','RETURNING','RETURNED','CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS order_routes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    warehouse_id INT UNSIGNED NOT NULL,
    sequence_number INT UNSIGNED NOT NULL,
    route_status VARCHAR(30) NOT NULL DEFAULT 'WAITING',
    expected_arrival_at_utc DATETIME(6) NULL,
    arrived_at_utc DATETIME(6) NULL,
    departed_at_utc DATETIME(6) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_order_routes_sequence (order_id, sequence_number),
    KEY ix_order_routes_warehouse_status (warehouse_id, route_status),
    CONSTRAINT fk_order_routes_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT,
    CONSTRAINT fk_order_routes_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
    CONSTRAINT ck_order_routes_sequence CHECK (sequence_number > 0),
    CONSTRAINT ck_order_routes_status CHECK (route_status IN ('WAITING','ARRIVED','DEPARTED','SKIPPED')),
    CONSTRAINT ck_order_routes_times CHECK (departed_at_utc IS NULL OR arrived_at_utc IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS shipper_assignments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    shipper_id BIGINT UNSIGNED NOT NULL,
    assigned_by_user_id BIGINT UNSIGNED NULL,
    assignment_status VARCHAR(30) NOT NULL DEFAULT 'ASSIGNED',
    assigned_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    accepted_at_utc DATETIME(6) NULL,
    completed_at_utc DATETIME(6) NULL,
    PRIMARY KEY (id),
    KEY ix_shipper_assignments_order (order_id, assigned_at_utc),
    KEY ix_shipper_assignments_shipper_status (shipper_id, assignment_status),
    KEY ix_shipper_assignments_assigned_by (assigned_by_user_id),
    CONSTRAINT fk_shipper_assignments_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT,
    CONSTRAINT fk_shipper_assignments_shipper FOREIGN KEY (shipper_id) REFERENCES shipper_profiles (id) ON DELETE RESTRICT,
    CONSTRAINT fk_shipper_assignments_assigned_by FOREIGN KEY (assigned_by_user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT ck_shipper_assignments_status CHECK (assignment_status IN ('ASSIGNED','ACCEPTED','REJECTED','CANCELLED','COMPLETED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS delivery_attempts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    shipper_id BIGINT UNSIGNED NOT NULL,
    attempt_number TINYINT UNSIGNED NOT NULL,
    result VARCHAR(30) NOT NULL,
    failure_reason VARCHAR(500) NULL,
    proof_image_url MEDIUMTEXT NULL,
    signature_url MEDIUMTEXT NULL,
    latitude DECIMAL(10,7) NULL,
    longitude DECIMAL(10,7) NULL,
    attempted_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_delivery_attempts_order_number (order_id, attempt_number),
    KEY ix_delivery_attempts_shipper_date (shipper_id, attempted_at_utc),
    CONSTRAINT fk_delivery_attempts_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT,
    CONSTRAINT fk_delivery_attempts_shipper FOREIGN KEY (shipper_id) REFERENCES shipper_profiles (id) ON DELETE RESTRICT,
    CONSTRAINT ck_delivery_attempts_number CHECK (attempt_number BETWEEN 1 AND 3),
    CONSTRAINT ck_delivery_attempts_result CHECK (result IN ('DELIVERED','FAILED')),
    CONSTRAINT ck_delivery_attempts_failure_reason CHECK (result <> 'FAILED' OR failure_reason IS NOT NULL),
    CONSTRAINT ck_delivery_attempts_latitude CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    CONSTRAINT ck_delivery_attempts_longitude CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS cod_transactions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    shipper_id BIGINT UNSIGNED NULL,
    transaction_type VARCHAR(40) NOT NULL,
    amount DECIMAL(18,2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    reference_code VARCHAR(60) NULL,
    collected_at_utc DATETIME(6) NULL,
    reconciled_at_utc DATETIME(6) NULL,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_cod_transactions_reference (reference_code),
    KEY ix_cod_transactions_order (order_id, created_at_utc),
    KEY ix_cod_transactions_shipper_status (shipper_id, status),
    CONSTRAINT fk_cod_transactions_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT,
    CONSTRAINT fk_cod_transactions_shipper FOREIGN KEY (shipper_id) REFERENCES shipper_profiles (id) ON DELETE SET NULL,
    CONSTRAINT ck_cod_transactions_type CHECK (transaction_type IN ('COLLECTED_FROM_RECEIVER','HANDED_TO_COMPANY','RECONCILED_TO_CUSTOMER','REFUNDED')),
    CONSTRAINT ck_cod_transactions_status CHECK (status IN ('PENDING','CONFIRMED','CANCELLED')),
    CONSTRAINT ck_cod_transactions_amount CHECK (amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS cod_reconciliations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    reconciliation_code VARCHAR(50) NOT NULL,
    created_by_user_id BIGINT UNSIGNED NULL,
    reconciliation_type VARCHAR(40) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    total_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    total_orders INT UNSIGNED NOT NULL DEFAULT 0,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    confirmed_at_utc DATETIME(6) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_cod_reconciliations_code (reconciliation_code),
    KEY ix_cod_reconciliations_status_created (status, created_at_utc),
    KEY ix_cod_reconciliations_created_by (created_by_user_id),
    CONSTRAINT fk_cod_reconciliations_created_by FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT ck_cod_reconciliations_type CHECK (reconciliation_type IN ('SHIPPER_TO_COMPANY','COMPANY_TO_CUSTOMER')),
    CONSTRAINT ck_cod_reconciliations_status CHECK (status IN ('DRAFT','CONFIRMED','CANCELLED')),
    CONSTRAINT ck_cod_reconciliations_amount CHECK (total_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS cod_reconciliation_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    reconciliation_id BIGINT UNSIGNED NOT NULL,
    order_id BIGINT UNSIGNED NOT NULL,
    cod_amount DECIMAL(18,2) NOT NULL,
    item_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_cod_reconciliation_items_order (reconciliation_id, order_id),
    KEY ix_cod_reconciliation_items_order_id (order_id),
    CONSTRAINT fk_cod_reconciliation_items_batch FOREIGN KEY (reconciliation_id) REFERENCES cod_reconciliations (id) ON DELETE RESTRICT,
    CONSTRAINT fk_cod_reconciliation_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT,
    CONSTRAINT ck_cod_reconciliation_items_amount CHECK (cod_amount >= 0),
    CONSTRAINT ck_cod_reconciliation_items_status CHECK (item_status IN ('PENDING','CONFIRMED','CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS shipper_activation_tokens (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    shipper_id BIGINT UNSIGNED NOT NULL,
    token_hash VARCHAR(128) NOT NULL,
    expires_at_utc DATETIME(6) NOT NULL,
    used_at_utc DATETIME(6) NULL,
    revoked_at_utc DATETIME(6) NULL,
    created_by_user_id BIGINT UNSIGNED NULL,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_shipper_activation_tokens_hash (token_hash),
    KEY ix_shipper_activation_tokens_shipper (shipper_id, created_at_utc),
    CONSTRAINT fk_shipper_activation_shipper FOREIGN KEY (shipper_id) REFERENCES shipper_profiles (id) ON DELETE CASCADE,
    CONSTRAINT fk_shipper_activation_created_by FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS products (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    sku_code VARCHAR(40) NOT NULL,
    name VARCHAR(180) NOT NULL,
    weight_kg DECIMAL(12,3) NOT NULL DEFAULT 0.500,
    length_cm DECIMAL(10,2) NULL,
    width_cm DECIMAL(10,2) NULL,
    height_cm DECIMAL(10,2) NULL,
    declared_value DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    default_cod DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    note VARCHAR(500) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_products_user_sku (user_id, sku_code),
    KEY ix_products_user_active (user_id, is_active),
    CONSTRAINT fk_products_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS order_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    tracking_number VARCHAR(40) NOT NULL,
    created_by_user_id BIGINT UNSIGNED NOT NULL,
    request_type VARCHAR(40) NOT NULL,
    title VARCHAR(160) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    staff_reply VARCHAR(1000) NULL,
    handled_by_user_id BIGINT UNSIGNED NULL,
    created_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY ix_order_requests_status_created (status, created_at_utc),
    KEY ix_order_requests_order (order_id),
    KEY ix_order_requests_user (created_by_user_id),
    CONSTRAINT fk_order_requests_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_requests_user FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_requests_handler FOREIGN KEY (handled_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS shipping_settings (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    service_type VARCHAR(40) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    base_fee DECIMAL(18,2) NOT NULL DEFAULT 20000.00,
    step_fee DECIMAL(18,2) NOT NULL DEFAULT 5000.00,
    insurance_threshold DECIMAL(18,2) NOT NULL DEFAULT 1000000.00,
    insurance_rate DECIMAL(6,4) NOT NULL DEFAULT 0.0050,
    updated_at_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uq_shipping_settings_service (service_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO shipping_settings (service_type, display_name, base_fee, step_fee, insurance_threshold, insurance_rate)
VALUES
    ('STANDARD', 'Tiêu chuẩn (STANDARD)', 20000.00, 5000.00, 1000000.00, 0.0050),
    ('EXPRESS', 'Nhanh (EXPRESS)', 32000.00, 8000.00, 1000000.00, 0.0050),
    ('SAME_DAY', 'Hỏa tốc trong ngày (SAME_DAY)', 48000.00, 12000.00, 1000000.00, 0.0050)
ON DUPLICATE KEY UPDATE
    service_type = VALUES(service_type);

