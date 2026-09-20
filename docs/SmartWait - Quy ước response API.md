# SmartWait – Quy ước response API

> Áp dụng cho mọi route `/api/*`. Danh sách route và kiểu response thành công của từng route: cột "Response" trong mục 2 tài liệu "SmartWait - Mô hình dữ liệu và API". Kiểu dữ liệu nằm trong `core/types.ts`, đó là nguồn chính xác nhất; tài liệu này và code phải khớp nhau.

## 1. Quy tắc chung

| # | Quy tắc | Ví dụ |
|---|---|---|
| 1 | Body gửi lên và trả về là JSON, tên trường theo camelCase | `orderCode`, `peopleAhead` |
| 2 | **Thành công**: mã HTTP 2xx, body là **chính dữ liệu**, không bọc trong `{ data: ... }` | `GET /api/journeys/CD-0001` trả thẳng `JourneySnapshot` |
| 3 | **Thao tác ghi** trả về dữ liệu mới của thứ vừa bị thay đổi, để màn hình cập nhật ngay không cần gọi lại | `POST /api/rooms/:roomCode/call-next` trả `RoomQueueSnapshot` của phòng đó |
| 4 | Thao tác không gắn với dữ liệu cụ thể trả `{ "ok": true }` (kiểu `OkResponse`) | `GET /api/health`, `POST /api/simulation/reset` |
| 5 | Trường không có giá trị vẫn có mặt, gán `null`. Không bỏ trường | `"current": null`, `"estimatedStartAt": null` |
| 6 | Thời gian dạng ISO 8601 có múi giờ | `"2026-09-21T08:00:00+07:00"` |
| 7 | **Lỗi**: mã HTTP 4xx hoặc 5xx, body luôn có dạng `{ "error": { "code", "message" } }` | Xem mục 2 |
| 8 | Frontend rẽ nhánh theo `error.code`, **không** dựa vào nội dung `message`. `message` là tiếng Việt, hiển thị được cho người dùng nhưng có thể đổi câu chữ bất cứ lúc nào | `if (err.code === 'ORDER_NOT_FOUND')` |
| 9 | "Không có gì để làm" không phải lỗi | Gọi tiếp khi không có lượt nào sẵn sàng: 200, `"current": null` |

## 2. Lỗi

```json
{
  "error": {
    "code": "ORDER_NOT_FOUND",
    "message": "Không có phiếu chỉ định KHONG-CO"
  }
}
```

| Mã | HTTP | Khi nào |
|---|---|---|
| `INVALID_REQUEST` | 400 (hoặc 4xx khác) | Body sai schema, JSON hỏng, sai `Content-Type` |
| `NOT_FOUND` | 404 | Đường dẫn không tồn tại |
| `ORDER_NOT_FOUND` | 404 | Mã phiếu không có trong HIS, hoặc phiếu chưa bốc số |
| `ROOM_NOT_FOUND` | 404 | Mã phòng không tồn tại |
| `TICKET_NOT_FOUND` | 404 | Lượt không tồn tại |
| `INVALID_TRANSITION` | 409 | Chuyển trạng thái không hợp lệ, ví dụ hoàn tất lượt đang `WAITING` |
| `ROOM_BUSY` | 409 | Gọi tiếp khi phòng còn lượt đang `CALLED` |
| `UNAUTHORIZED` | 401 | Route của nhân viên (F20) mà thiếu token, token hỏng hoặc hết hạn |
| `AUTH_NOT_CONFIGURED` | 503 | Máy chủ chưa có khoá Firebase. Không mặc định mở, xem README |
| `INTERNAL` | 500 | Lỗi ngoài dự kiến. Chi tiết chỉ ghi vào log server, không gửi cho client |

Thêm mã lỗi mới: thêm vào `ErrorCode` trong `core/types.ts` và vào bảng này trong cùng một pull request.

## 3. Luồng SSE

- Header: `Content-Type: text/event-stream`.
- Mỗi gói là một dòng `data:` chứa JSON cùng dạng với response `GET` tương ứng, ví dụ luồng `/api/journeys/:orderCode/events` gửi `JourneySnapshot`.
- Gói đầu tiên được gửi ngay khi kết nối; các gói sau gửi mỗi khi dữ liệu thay đổi. Luôn là dữ liệu đầy đủ, không phải phần thay đổi.
- Dòng bắt đầu bằng `:` (ví dụ `: ping`) là tín hiệu giữ kết nối, gửi mỗi 25 giây. `EventSource` tự bỏ qua.
- Mã không tồn tại: server trả lỗi HTTP theo mục 2, **không** mở luồng.

```
data: {"orderCode":"CD-0001","status":"IN_PROGRESS", ...}

: ping

data: {"orderCode":"CD-0001","status":"IN_PROGRESS", ...}
```

## 4. Cách làm ở server

- Nghiệp vụ báo lỗi bằng `throw new ApiFail(httpStatus, code, message)` (`server/store.ts`). Không tự gọi `reply.code(...).send(...)` trong route.
- Bộ xử lý lỗi chung trong `server/main.ts` chuyển mọi lỗi sang dạng ở mục 2: `ApiFail` giữ nguyên mã; lỗi 4xx của Fastify thành `INVALID_REQUEST`; còn lại thành `INTERNAL` và ghi log.
- Route có body khai báo `schema` để Fastify kiểm tra đầu vào trước khi chạy code.
- Route thay đổi dữ liệu bọc trong `mutate(...)` để đẩy dữ liệu mới xuống mọi luồng SSE.

## 5. Cách làm ở frontend

```ts
import type { ApiError } from '../../core/types.ts'

const res = await fetch('/api/journeys', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ orderCode }),
})
if (!res.ok) {
  const { error } = (await res.json()) as ApiError
  if (error.code === 'ORDER_NOT_FOUND') showMessage('Không tìm thấy mã phiếu, vui lòng kiểm tra lại')
  else showMessage(error.message)
  return
}
const journey = (await res.json()) as JourneySnapshot
```

## 6. Kiểm tra trước khi merge route mới

- [ ] Response thành công đúng kiểu trong `core/types.ts`, không bọc thêm lớp, và đã ghi vào cột "Response" của tài liệu API.
- [ ] Mọi lỗi đi qua `ApiFail` hoặc schema, không có response lỗi tự chế.
- [ ] Mã lỗi mới (nếu có) đã thêm vào `ErrorCode` và mục 2.
- [ ] Route ghi đã bọc `mutate(...)`.
