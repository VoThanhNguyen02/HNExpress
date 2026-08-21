# HN Express Database Rules

## Vai trò người dùng

| Mã | Ý nghĩa |
|---|---|
| `ADMIN` | Quản trị toàn hệ thống |
| `DISPATCHER` | Điều phối đơn hàng và shipper |
| `WAREHOUSE_STAFF` | Nhân viên kho hoặc bưu cục |
| `SHIPPER` | Nhận và giao đơn hàng |
| `CUSTOMER` | Tạo và theo dõi đơn hàng của mình |

Một người dùng có thể sở hữu nhiều vai trò thông qua bảng `user_roles`. Người dùng không được tự thêm vai trò. Chỉ Admin có quyền gán hoặc thu hồi quyền từ backend.

Nếu tài khoản có nhiều vai trò, frontend cho phép chuyển giao diện giữa các vai trò đã được backend cấp. Việc chuyển giao diện không tạo thêm quyền mới.

## Trạng thái đơn hàng

| Thứ tự | Mã trạng thái | Ý nghĩa |
|---:|---|---|
| 1 | `CREATED` | Đơn vừa được tạo |
| 2 | `WAITING_PICKUP` | Đang chờ shipper lấy hàng |
| 3 | `PICKED_UP` | Shipper đã lấy hàng |
| 4 | `AT_ORIGIN_WAREHOUSE` | Đã nhập kho nguồn |
| 5 | `IN_TRANSIT` | Đang trung chuyển |
| 6 | `AT_DESTINATION_WAREHOUSE` | Đã tới kho đích |
| 7 | `OUT_FOR_DELIVERY` | Shipper đang giao tới người nhận |
| 8 | `DELIVERED` | Giao thành công |
| 9 | `DELIVERY_FAILED` | Một lần giao thất bại |
| 10 | `RETURNING` | Đang hoàn về người gửi |
| 11 | `RETURNED` | Đã hoàn về người gửi |
| 12 | `CANCELLED` | Đơn bị hủy |

## Luồng trạng thái chính

```mermaid
flowchart LR
    A[CREATED] --> B[WAITING_PICKUP]
    B --> C[PICKED_UP]
    C --> D[AT_ORIGIN_WAREHOUSE]
    D --> E[IN_TRANSIT]
    E --> F[AT_DESTINATION_WAREHOUSE]
    F --> G[OUT_FOR_DELIVERY]
    G --> H[DELIVERED]
    G --> I[DELIVERY_FAILED]
    I --> G
    I --> J[RETURNING]
    J --> K[RETURNED]
    A --> L[CANCELLED]
    B --> L
```

## Quy tắc cập nhật trạng thái

- Mỗi lần đổi trạng thái phải thêm một dòng vào `order_status_history`.
- Không được sửa hoặc xóa lịch sử trạng thái đã tạo.
- `current_status` trong `orders` lưu trạng thái mới nhất để truy vấn nhanh.
- Chỉ những vai trò được phép mới có thể thực hiện từng bước chuyển trạng thái.
- Đơn `DELIVERED`, `RETURNED` hoặc `CANCELLED` được xem là đã kết thúc.
- Đơn đã kết thúc không được thay đổi trạng thái nếu không có thao tác quản trị đặc biệt và audit log.
- Một đơn được giao tối đa ba lần. Sau lần giao thất bại thứ ba, trạng thái phải chuyển sang `RETURNING`.

## Quy tắc hành trình qua kho

- Một đơn có thể đi qua nhiều kho hoặc trung tâm trung chuyển.
- Mỗi điểm đi qua được lưu trong `order_routes`.
- `sequence_number` bắt đầu từ `1` và không được trùng trong cùng một đơn.
- Chỉ được đánh dấu điểm tiếp theo đã đến khi điểm trước đó đã rời kho.
- Lịch sử tuyến đã hoàn thành không được xóa khi đơn đang vận chuyển.

## Trạng thái làm việc của shipper

| Mã | Ý nghĩa |
|---|---|
| `OFFLINE` | Không làm việc |
| `AVAILABLE` | Sẵn sàng nhận đơn |
| `BUSY` | Đang thực hiện đơn |
| `SUSPENDED` | Tạm khóa hoạt động |

## Trạng thái điều phối

| Mã | Ý nghĩa |
|---|---|
| `ASSIGNED` | Đã phân công |
| `ACCEPTED` | Shipper đã nhận |
| `REJECTED` | Shipper từ chối |
| `CANCELLED` | Điều phối bị hủy |
| `COMPLETED` | Nhiệm vụ hoàn thành |

## Quy tắc COD

- `cod_amount` bằng `0` nghĩa là đơn không thu hộ.
- Tiền dùng `DECIMAL(18,2)`.
- Không sửa trực tiếp số tiền của giao dịch đã đối soát.
- Mỗi bước thu tiền và đối soát phải có bản ghi giao dịch riêng.
- Chỉ đơn giao thành công mới được chuyển COD sang trạng thái đã thu từ người nhận.
- Nhiều đơn được gom vào một bảng `cod_reconciliations`.
- Một đơn không được xuất hiện hai lần trong cùng một bảng kê.
- Tổng tiền bảng kê phải bằng tổng `cod_amount` của các dòng trong `cod_reconciliation_items`.

## Các mã giao dịch COD dự kiến

| Mã | Ý nghĩa |
|---|---|
| `COLLECTED_FROM_RECEIVER` | Shipper thu tiền từ người nhận |
| `HANDED_TO_COMPANY` | Shipper bàn giao tiền cho công ty |
| `RECONCILED_TO_CUSTOMER` | Công ty đối soát cho khách hàng |
| `REFUNDED` | Hoàn lại giao dịch |

## Quy tắc xóa dữ liệu

- Không xóa cứng `orders`, `order_status_history`, `delivery_attempts` và `cod_transactions`.
- `users`, `warehouses` và tài khoản nghiệp vụ sử dụng `is_active` để khóa hoặc ngừng hoạt động.
- Dữ liệu kiểm thử chỉ được xóa trong môi trường development.
