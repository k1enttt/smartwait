# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Lệnh

```bash
npm run dev:server     # API trên :3000 (tsx watch)
npm run dev:web        # Vite trên :5173, proxy /api sang :3000
npm run build && npm start   # một tiến trình phục vụ cả web lẫn API trên :3000
npm run typecheck      # tsc --noEmit, bao cả core/ server/ web/src
npm test               # vitest run
npx vitest run server/store.test.ts          # một file
npx vitest run -t 'giữ chỗ'                  # một test theo tên (tên test bằng tiếng Việt)
```

Cần Node 26 (`.nvmrc`). Prettier: no semicolons, single quotes, printWidth 100.

## Ngôn ngữ

Code, tên file, route, tên trường: **tiếng Anh**. Nội dung hiển thị, comment, tên test, commit message, tài liệu: **tiếng Việt**.

## Kiến trúc

Ba thư mục dùng chung một `package.json`, import lẫn nhau bằng đường dẫn tương đối có đuôi `.ts`/`.tsx` (`allowImportingTsExtensions`).

- **`core/types.ts`** là hợp đồng dữ liệu, nguồn chính xác duy nhất cho cả server và web. Đổi một kiểu ở đây là đổi cả ba nơi: server, web, và tài liệu `docs/SmartWait - Quy ước response API.md`. `core/contract.test.ts` giữ `mock/api/*.json` khớp với kiểu.
- **`server/store.ts`** giữ toàn bộ trạng thái trong bộ nhớ (mảng `tickets`), nạp lại từ `mock/` mỗi lần khởi động hoặc `reset()`. Một tiến trình duy nhất nên mỗi thao tác chạy trọn vẹn — đó là cách R2 được đảm bảo mà không cần khoá. Ném `ApiFail(status, code, message)` để trả lỗi; `server/main.ts` chuyển thành body `{ error: { code, message } }`.
- **`server/sse.ts`**: mỗi URL là một kênh. Mọi thao tác ghi đi qua `mutate()` trong `main.ts`, gọi `publishAll()` để đẩy lại **toàn bộ snapshot** xuống mọi kênh đang mở — không có bản vá từng phần. Snapshot ném lỗi thì kênh bị đóng (ví dụ sau `reset`).
- **`web/src`**: màn hình lấy dữ liệu qua `useSse<T>(url)` trong `api.ts`, thao tác ghi qua `api('POST', ...)`. Không có thư viện quản lý dữ liệu; server đã đẩy đủ mỗi lần thay đổi. Route đặt trong `main.tsx`, file màn hình đặt tên theo màn hình chứ không theo mã (`Journey.tsx`, không phải `S02Journey.tsx`); mã màn hình vẫn dùng trong comment, tên nhánh và tài liệu. `Ticket.tsx` (S03) nhúng thẳng `mock/hospital-map.json` vào bundle để vẽ sơ đồ tầng, không qua API.

Đường dẫn của web (ví dụ `/journey/CD-0001`) do `setNotFoundHandler` trả `index.html` khi có bản build — React Router xử lý phía client.

## Quy ước API

Xem `docs/SmartWait - Quy ước response API.md`. Điểm dễ sai:

- Response thành công trả **thẳng dữ liệu**, không bọc `{ data }`. Thao tác ghi trả snapshot mới của thứ vừa đổi.
- Trường rỗng vẫn có mặt và gán `null`, không bỏ trường.
- Frontend rẽ nhánh theo `error.code`, không theo `message`.
- "Không có gì để làm" không phải lỗi (gọi tiếp khi không ai sẵn sàng → 200, `current: null`).
- Thêm mã lỗi: sửa `ErrorCode` trong `core/types.ts` **và** bảng trong tài liệu, cùng một pull request.

## Tài liệu và mã tham chiếu

`docs/` là nguồn yêu cầu, không phải ghi chép phụ. Đọc tài liệu liên quan trước khi sửa nghiệp vụ; đổi một quyết định thì sửa mọi tài liệu nhắc tới nó trong cùng pull request. Mã dùng trong tên nhánh, PR, issue, comment code:

- `F01`–`F20` tính năng — *Phạm vi MVP*
- `R1`–`R10` quy tắc nghiệp vụ — *Luồng nghiệp vụ và quy tắc phân luồng*
- `S01`–`S11` màn hình — *Danh sách màn hình*

## Trạng thái hiện tại

Bộ khung chạy được, chưa phải MVP. Những chỗ code lệch so với tài liệu — đừng tưởng là thiếu sót cần "sửa" khi không được yêu cầu:

- `core/rules.ts` giữ R1, R4, R5, R6, R9; `store.ts` gọi vào đó, không tự tính. R7 làm trong `store.ts` (`absent`). R8/R10 chưa làm. Số liệu chỉ server biết (`peopleAhead`, `inServiceMinutes`, lượt đang bận ở phòng khác) gom trong `roomLoad`/`busyOf` rồi truyền vào `core/`.
- Tài liệu tech stack nêu Tailwind, SQLite, Firebase Auth, Web Push, PWA. Code hiện dùng CSS thuần (`web/src/styles.css`) và bộ nhớ trong tiến trình. Web Push chạy đủ hai đầu: server quyết định gửi gì (`server/push.ts`, R8), trình duyệt đăng ký ở `web/src/push.ts` và hiện thông báo bằng `web/public/sw.js`. Có manifest và icon nên thêm được vào màn hình chính, đó là điều kiện để iPhone nhận thông báo. Firebase Auth đã có cho màn hình nhân viên (`server/auth.ts`, `web/src/auth.ts`, F20); thiếu cấu hình thì API nhân viên trả 503, `STAFF_AUTH=off` để tắt khi chạy thử. Tailwind và SQLite chưa có.
- Hàng chờ có "lượt giả" (`orderCode: null`) để hàng chờ không trống khi demo.
- Comment bắt đầu bằng `ponytail:` đánh dấu chỗ đơn giản hoá có chủ ý, kèm hướng nâng cấp.

## Git

Không push thẳng `main`. Nhánh `<loại>/<mã>-<mô-tả>` (`feat/S02-journey-screen`). Commit `<loại>(<phạm vi>): <mô tả tiếng Việt>`, phạm vi là `web`/`server`/`core`/`mock`/`docs`. Pull request sửa `core/` phải kèm test.
