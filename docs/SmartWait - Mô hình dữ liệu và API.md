# SmartWait – Mô hình dữ liệu và danh sách API

> Tài liệu gốc: "SmartWait - Luồng nghiệp vụ và quy tắc phân luồng" (quy tắc R1–R10), "SmartWait - Danh sách màn hình" (S01–S11). Tên bảng, trường và route dùng tiếng Anh. API dạng REST trên Node + Fastify, realtime qua Server-Sent Events (SSE), cơ sở dữ liệu SQLite (xem tài liệu "Tech stack và cách làm việc nhóm").

## 1. Mô hình dữ liệu

```mermaid
erDiagram
    SERVICE ||--o{ ROOM : "thực hiện tại"
    SERVICE ||--o{ SERVICE_RULE : "before / after"
    PATIENT ||--o{ ORDER : "có"
    ORDER ||--|{ ORDER_ITEM : "gồm"
    SERVICE ||--o{ ORDER_ITEM : ""
    ORDER ||--o{ TICKET : "sinh ra"
    ROOM ||--o{ TICKET : "phục vụ"
    SERVICE ||--o{ TICKET : ""
    TICKET ||--o{ TICKET_EVENT : "lịch sử"
    ORDER ||--o{ PUSH_SUBSCRIPTION : "nhận thông báo"
```

### Danh mục (dữ liệu tĩnh, nạp từ `mock/hospital-map.json` và `mock/service-rules.json`)

`services` – dịch vụ cận lâm sàng

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `code` | text, PK | `XN_MAU`, `SA_BUNG`... |
| `name` | text | |
| `avg_minutes` | int | `t_tb` ở R4 |
| `do_early` | bool | Quy tắc mềm "ưu tiên làm sớm" (R5, R6) |

`service_rules` – ràng buộc thứ tự y khoa (R5)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `before_code` | text, FK → services | Phải hoàn tất trước |
| `after_code` | text, FK → services | |
| `reason` | text | |

Khoá chính: (`before_code`, `after_code`).

`rooms` – phòng

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `code` | text, PK | `T3-SA01` |
| `name` | text | |
| `floor` | int | |
| `zone` | text | `A` hoặc `B` |
| `service_code` | text, FK → services, null được | Null với phòng không phải cận lâm sàng (quầy tiếp nhận, phòng khám) |
| `x`, `y`, `width`, `height` | int | Toạ độ trên mặt bằng 100×40, dùng vẽ sơ đồ (F09) |
| `directions` | text | Hướng dẫn bằng chữ |

### HIS giả lập (F01, F13)

`patients`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `code` | text, PK | Mã bệnh nhân của HIS, `BN-1001` |
| `full_name` | text | |
| `birth_year` | int | |

`orders` – phiếu chỉ định

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `code` | text, PK | `CD-0001`. Dùng làm "chìa khoá" truy cập hành trình (xem mục 4) |
| `patient_code` | text, FK → patients | |
| `doctor` | text | |
| `is_simulated` | bool | `true` với phiếu của bệnh nhân ảo (F11) |
| `created_at` | timestamptz | |

`order_items`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `order_code` | text, FK → orders | |
| `service_code` | text, FK → services | |

Khoá chính: (`order_code`, `service_code`).

### Hàng chờ (lõi SmartWait và hệ thống bốc số giả lập)

`tickets` – lượt

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | uuid, PK | Khó đoán, dùng trong route S03 |
| `order_code` | text, FK → orders | |
| `service_code` | text, FK → services | |
| `room_code` | text, FK → rooms | Do hệ thống bốc số gán (F02) |
| `number` | int | Số thứ tự, tăng dần theo phòng trong ngày |
| `queue_order` | numeric | Vị trí trong hàng. Mặc định bằng `number`; khi vắng mặt được đặt lại để lùi 3 lượt (R7) |
| `status` | enum | Xem bảng trạng thái bên dưới |
| `hold_reason` | enum, null được | `BUSY_IN_OTHER_ROOM`, `WAITING_FOR_PREREQUISITE` |
| `absent_count` | int | Số lần vắng mặt (R7) |
| `is_priority` | bool | Ca ưu tiên (R10, Có thì tốt) |
| `soon_notified` | bool | Đã gửi "Sắp đến lượt" chưa (R8, gửi 1 lần) |
| `created_at`, `called_at`, `finished_at` | timestamptz | `called_at` dùng tính `con_lai` ở R4 |

Ràng buộc: (`room_code`, `number`, ngày tạo) là duy nhất.

Trạng thái lượt, đối chiếu với tài liệu luồng nghiệp vụ:

| `status` | Trạng thái trong luồng nghiệp vụ | Ghi chú |
|---|---|---|
| `WAITING` | `CHO` | |
| `HELD` | `GIU_CHO` | |
| `CALLED` | `DUOC_GOI` | Trong MVP, được gọi coi như đang thực hiện |
| `IN_SERVICE` | `DANG_THUC_HIEN` | Chưa dùng trong MVP, để dành khi có nút "Bệnh nhân đã vào phòng" |
| `ABSENT` | `VANG_MAT` | Trạng thái chuyển tiếp, lượt quay về `WAITING` ngay |
| `DONE` | `HOAN_TAT` | |
| `CANCELLED` | `HUY` | |

`ticket_events` – lịch sử chuyển trạng thái

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | bigint, PK | |
| `ticket_id` | uuid, FK → tickets | |
| `from_status`, `to_status` | enum | |
| `actor` | text | `patient`, `staff`, `simulation`, `system` |
| `at` | timestamptz | |

Dùng cho dashboard (F14: phòng không gọi số mới quá lâu), thí nghiệm so sánh (F16) và về sau tính `t_tb` từ dữ liệu thật.

### Thông báo và mô phỏng

`push_subscriptions` – đăng ký Web Push (F08)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | uuid, PK | |
| `order_code` | text, FK → orders | Một phiếu có thể có nhiều thiết bị |
| `endpoint`, `p256dh`, `auth` | text | Lấy từ `PushSubscription` của trình duyệt |
| `created_at` | timestamptz | |

`simulation_settings` – một dòng duy nhất (F11)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `running` | bool | |
| `arrivals_per_minute` | numeric | Tốc độ sinh bệnh nhân ảo |
| `auto_rooms` | text[] | Phòng do kỹ thuật viên ảo điều khiển; phòng không có trong danh sách do người thật bấm |
| `speed` | numeric | Hệ số tua nhanh thời gian khi demo, `1` là thời gian thật |

### Dữ liệu tính toán (không lưu)

Các giá trị sau được tính khi đọc, theo quy tắc ở tài liệu luồng nghiệp vụ: `ready` và `blockedBy` (R1, R5), `peopleAhead` và `waitMinutes` (R4), `recommendedTicketId` (R6), `estimatedStartAt`, `estimatedEndAt`, `estimatedFinishAt` (R9).

## 2. Danh sách API

Tất cả route có tiền tố `/api`. Body và response là JSON, trường theo kiểu camelCase. Quy ước response và mã lỗi: tài liệu "SmartWait - Quy ước response API".

### Bệnh nhân (S01–S03)

| Method | Route | Mô tả | Response | Màn hình | Quy tắc |
|---|---|---|---|---|---|
| `POST` | `/journeys` | Body `{ orderCode }`. Lấy phiếu từ HIS, bốc số mọi dịch vụ, trả về hành trình. Gọi lại với cùng mã thì trả về các lượt đã có, không bốc số mới | `JourneySnapshot` | S01 | F03 |
| `GET` | `/journeys/:orderCode` | Hành trình: các lượt kèm dữ liệu tính toán, lượt nên đi, giờ dự kiến hoàn tất | `JourneySnapshot` | S02 | R4, R6, R9 |
| `GET` | `/journeys/:orderCode/tickets/:ticketId` | Chi tiết một lượt kèm thông tin phòng và chỉ đường | Định nghĩa khi làm S03 | S03 | F09 |
| `POST` | `/journeys/:orderCode/push-subscriptions` | Body là `PushSubscription` của trình duyệt. Mã phiếu chưa bốc số thì 404, không nhận đăng ký | `OkResponse` | S02 | F08 |
| `GET` | `/push/public-key` | Khoá công khai VAPID, trình duyệt cần để đăng ký nhận thông báo | `{ "publicKey": "..." }` | S02 | F08 |

### Kỹ thuật viên (S04)

Mọi route dưới đây cần đăng nhập nhân viên (F20): ID token của Firebase đặt ở header `Authorization: Bearer <token>`, riêng luồng SSE truyền qua `?token=` vì `EventSource` không đặt được header. Thiếu hoặc sai thì 401 `UNAUTHORIZED`.

| Method | Route | Mô tả | Response | Quy tắc |
|---|---|---|---|---|
| `GET` | `/rooms` | Danh sách phòng cận lâm sàng, cho ô chọn phòng | `RoomSummary[]` | |
| `GET` | `/rooms/:roomCode/queue` | Lượt đang phục vụ, danh sách giữ chỗ, danh sách chờ | `RoomQueueSnapshot` | R3 |
| `POST` | `/rooms/:roomCode/call-next` | Chọn lượt theo R3 và chuyển sang `CALLED`, các lượt bị vượt qua chuyển sang `HELD`. Lượt `CALLED` trước đó phải được hoàn tất hoặc báo vắng trước | `RoomQueueSnapshot` sau khi gọi; `current: null` nếu không ai sẵn sàng | R1–R3, R8 |
| `POST` | `/tickets/:ticketId/complete` | `CALLED` → `DONE` | `RoomQueueSnapshot` của phòng chứa lượt | R8 |
| `POST` | `/tickets/:ticketId/absent` | `CALLED` → `WAITING` lùi 3 lượt, hoặc `CANCELLED` khi vắng lần 3 | `RoomQueueSnapshot` của phòng chứa lượt | R7, R8 |
| `POST` | `/tickets/:ticketId/priority` | Đánh dấu ca ưu tiên (Có thì tốt) | `RoomQueueSnapshot` của phòng chứa lượt | R10 |

### Danh mục

| Method | Route | Mô tả | Response |
|---|---|---|---|
| `GET` | `/health` | Kiểm tra server còn chạy | `OkResponse` |
| `GET` | `/hospital-map` | Tầng, phòng, toạ độ, dịch vụ. Dữ liệu tĩnh, frontend có thể đọc thẳng `mock/hospital-map.json` | Nội dung `mock/hospital-map.json` |

### Mô phỏng và HIS giả lập (S05, S07, S08)

Đây là màn hình của nhóm demo và nhân viên, không phải của bệnh nhân, nên mọi route dưới đây cũng cần đăng nhập nhân viên (F20) như mục trên.

| Method | Route | Mô tả | Response | Mức |
|---|---|---|---|---|
| `GET` | `/simulation` | Mô phỏng đang chạy hay không | `{ "running": true }` | Phải có |
| `POST` | `/simulation/start` | Bật bệnh nhân ảo và kỹ thuật viên ảo | `OkResponse` | Phải có |
| `POST` | `/simulation/stop` | Tắt, mọi vòng lặp dừng ngay | `OkResponse` | Phải có |
| `POST` | `/simulation/reset` | Xoá toàn bộ lượt trong ngày để demo lại từ đầu | `OkResponse` | Phải có |
| `POST` | `/orders` | Tạo phiếu chỉ định từ form bác sĩ (F13). Body `{ patientName, services[] }`; dịch vụ phải có phòng làm và không trùng nhau | `Order` – phiếu vừa tạo, kèm mã phiếu mới | Nên có |
| `POST` | `/simulation/compare` | Chạy thí nghiệm so sánh, trả về số liệu cho biểu đồ (F16) | Định nghĩa khi làm S08 | Nên có |

Tốc độ và danh sách phòng chạy tự động đặt bằng `SMARTWAIT_SPEED` và `SMARTWAIT_ROOMS` lúc khởi động, không có route đổi nóng — xem README. Danh sách phiếu mẫu là dữ liệu tĩnh nên S05 nhúng thẳng `mock/orders.json` vào bundle, như S03 làm với sơ đồ tầng, không qua API.

### Quản lý (S06, S10)

| Method | Route | Mô tả | Response | Mức |
|---|---|---|---|---|
| `GET` | `/dashboard/rooms` | Mỗi phòng: số người chờ, thời gian chờ ước tính, lần gọi gần nhất, cảnh báo | Định nghĩa khi làm S06 | Nên có |
| `GET` | `/dashboard/reports?from=&to=` | Thời gian chờ trung bình theo giờ, theo ngày | Định nghĩa khi làm S10 | Có thì tốt |

### Lỗi

Dạng response lỗi, danh sách mã lỗi và các quy ước response khác: xem tài liệu "SmartWait - Quy ước response API".

## 3. Cập nhật thời gian thực

Frontend mở luồng SSE bằng `EventSource`. Ngay khi kết nối, và mỗi lần dữ liệu đổi, server gửi **toàn bộ dữ liệu mới** (cùng dạng với response `GET` tương ứng) thay vì gửi phần thay đổi, để frontend chỉ cần thay state. Vì vậy màn hình không cần gọi `GET` riêng lúc mở.

| Luồng | Người nghe | Gửi khi | Nội dung |
|---|---|---|---|
| `GET /journeys/:orderCode/events` | S02, S03 | Bất kỳ lượt nào của phiếu, hoặc hàng chờ của phòng có lượt của phiếu, thay đổi | Như `GET /journeys/:orderCode` |
| `GET /rooms/:roomCode/events` | S04 | Hàng chờ của phòng thay đổi | Như `GET /rooms/:roomCode/queue` |
| `GET /dashboard/events` | S06 | Bất kỳ hàng chờ nào thay đổi | Như `GET /dashboard/rooms` |

`EventSource` tự kết nối lại khi rớt mạng và nhận lại dữ liệu đầy đủ, nên không cần xử lý bù dữ liệu bị lỡ.

Thông báo đẩy (R8) gửi từ server qua Web Push tới mọi `push_subscriptions` của phiếu, độc lập với luồng SSE.

## 4. Giao tiếp với hệ thống bên ngoài

HIS và hệ thống bốc số được gọi qua hai hàm, để khi tích hợp thật chỉ thay phần bên trong:

| Hàm | Đầu vào | Đầu ra | MVP |
|---|---|---|---|
| `his.getOrder(orderCode)` | Mã phiếu | Phiếu chỉ định gồm bệnh nhân và danh sách mã dịch vụ, hoặc `null` | Đọc bảng `orders` |
| `queueSystem.issueTickets(order)` | Phiếu chỉ định | Mỗi dịch vụ một cặp (`roomCode`, `number`) | Chọn phòng ít người chờ nhất trong các phòng của dịch vụ, cấp số kế tiếp |

Mã phiếu là "chìa khoá" duy nhất để xem hành trình. Mã mẫu `CD-0001` dễ đoán, chấp nhận cho demo; khi triển khai thật cần mã khó đoán hoặc xác thực thêm.

## 5. Dữ liệu mẫu cho frontend

Frontend có thể code ngay theo các file sau, không cần chờ backend:

| File | Nội dung |
|---|---|
| `mock/hospital-map.json` | 12 tầng, 40 phòng, 13 dịch vụ kèm `avgMinutes`, quy ước thời gian di chuyển |
| `mock/service-rules.json` | 24 quy tắc thứ tự (R5), đã tách "mọi dịch vụ khác trước nội soi" thành từng cặp |
| `mock/orders.json` | 20 phiếu chỉ định mẫu. `CD-0001` đến `CD-0006` cố định để demo đủ các tình huống quy tắc |
| `mock/api/journey-CD-0001.json` | Response mẫu `GET /journeys/CD-0001` lúc 8:00, khớp ví dụ mục 5 tài liệu luồng nghiệp vụ |
| `mock/api/room-T3-SA01.json` | Response mẫu `GET /rooms/T3-SA01/queue` lúc 8:46, tình huống giữ chỗ |
