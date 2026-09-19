# SmartWait – Tech stack và cách làm việc nhóm

> Tài liệu gốc: "SmartWait - Phạm vi MVP", "SmartWait - Mô hình dữ liệu và API". Thể lệ cuộc thi không yêu cầu công nghệ cụ thể.

## 1. Công nghệ


| Phần                           | Công nghệ                                                           | Ghi chú                                                                                                                                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ngôn ngữ                       | TypeScript                                                          | Dùng cho cả frontend, backend và lõi điều phối                                                                                                                                                                                |
| Cấu trúc repo                  | Một `package.json` ở gốc                                            | Ba thư mục `web/`, `server/`, `core/`. `core` được import bằng đường dẫn tương đối                                                                                                                                            |
| Frontend                       | React + Vite, React Router                                          | Dữ liệu màn hình lấy từ luồng SSE, giữ bằng `useState`                                                                                                                                                                        |
| PWA, Web Push phía trình duyệt | `public/manifest.json` và `public/sw.js` viết tay                   | Service worker chỉ xử lý nhận thông báo và bấm vào thông báo; MVP không cần chạy offline                                                                                                                                      |
| Giao diện                      | Tailwind CSS                                                        |                                                                                                                                                                                                                               |
| Sơ đồ tầng (F09)               | SVG vẽ từ `mock/hospital-map.json`                                  | Không dùng thư viện bản đồ                                                                                                                                                                                                    |
| Backend                        | Node + Fastify, chạy TypeScript bằng `tsx`                          | Có thể thay bằng Express nếu nhóm quen hơn                                                                                                                                                                                    |
| Realtime                       | Server-Sent Events (SSE), dùng `EventSource` có sẵn của trình duyệt | 3 luồng, xem mục 3 tài liệu Mô hình dữ liệu và API                                                                                                                                                                            |
| Cơ sở dữ liệu                  | SQLite (better-sqlite3)                                             | Nạp lại từ `mock/` mỗi lần khởi động                                                                                                                                                                                          |
| Web Push phía server           | web-push (khoá VAPID)                                               |                                                                                                                                                                                                                               |
| Mô phỏng (F11)                 | Chạy trong tiến trình server                                        | Có hệ số tua nhanh thời gian                                                                                                                                                                                                  |
| Test                           | Vitest                                                              | Bắt buộc cho `core/`                                                                                                                                                                                                          |
| Đăng nhập nhân viên            | Firebase Authentication (email và mật khẩu)                         | Chỉ cho màn hình S04, S05, S06. Tài khoản tạo sẵn trên Firebase Console. `EventSource` không đặt được header, nên luồng SSE của nhân viên truyền ID token qua query string. Bệnh nhân không đăng nhập, truy cập bằng mã phiếu |
| Triển khai                     | Render, một dịch vụ Node phục vụ cả API và bản build React          | Dự phòng: chạy trên laptop, mở ra ngoài qua Cloudflare Tunnel                                                                                                                                                                 |


### Lý do chọn

- React + Vite thay vì Next.js: SmartWait không cần render phía server hay SEO, nhưng cần luồng dữ liệu realtime giữ kết nối lâu và script mô phỏng chạy nền. Next.js triển khai dạng serverless không đáp ứng được hai việc này, nên vẫn phải dựng thêm server Node riêng.
- Node thay vì Python hay Go: lõi điều phối và kiểu dữ liệu API viết một lần bằng TypeScript, dùng chung cho backend và frontend. Server chạy một tiến trình nên các lệnh "gọi tiếp" tự nối tiếp nhau, đảm bảo R2 (không gọi trùng bệnh nhân) mà không cần khoá.
- SSE thay vì Socket.io hay WebSocket: server chỉ đẩy dữ liệu một chiều xuống màn hình, còn thao tác đi qua REST. SSE có sẵn trong trình duyệt, tự kết nối lại, mỗi URL là một luồng nên không cần thư viện hay cơ chế "room".
- SQLite thay vì Supabase: logic R1–R9 viết bằng TypeScript có test dễ hơn viết bằng SQL. Dữ liệu demo nhỏ và nạp lại được từ `mock/`.
- Firebase chỉ dùng cho đăng nhập nhân viên: khi triển khai lên mạng, ai biết đường dẫn màn hình kỹ thuật viên hay mô phỏng cũng có thể thao tác. Firebase Authentication miễn phí, không phải tự làm phần lưu mật khẩu. Không dùng Firestore và FCM để giữ kiến trúc một tiến trình (R2) và tránh phụ thuộc hạn mức gói miễn phí.
- Không dùng thư viện quản lý dữ liệu (TanStack Query) và plugin PWA: server đã đẩy dữ liệu đầy đủ mỗi lần thay đổi, và service worker chỉ cần vài chục dòng để nhận thông báo.

### Giới hạn đã biết

- SQLite và một tiến trình không mở rộng được sang nhiều server. Khi triển khai thật cần chuyển sang PostgreSQL và dùng transaction có khoá dòng cho R2.
- Gói miễn phí của Render ngủ khi không có truy cập và xoá dữ liệu khi triển khai lại. Trước buổi demo cần mở trang trước vài phút.
- Web Push trên iPhone chỉ hoạt động khi người dùng đã "Thêm vào màn hình chính". Kịch bản demo nên dùng điện thoại Android, hoặc cài PWA trước trên iPhone.

## 2. Cấu trúc thư mục

```
smartwait/
├── package.json      # Một file duy nhất cho cả dự án
├── core/             # Lõi điều phối R1–R9: hàm thuần, không đọc DB, không gọi mạng
│   ├── types.ts      # Kiểu dữ liệu dùng chung với web và server
│   ├── rules.ts
│   └── rules.test.ts
├── server/           # Node + Fastify
│   ├── main.ts
│   └── ...           # Thêm file khi cần, ví dụ routes.ts, push.ts, simulation.ts, his.ts
├── web/              # React + Vite
│   ├── public/       # manifest.json, sw.js
│   └── src/
├── mock/             # Dữ liệu mẫu (đã có)
└── docs/             # Tài liệu (đã có)
```

Nguyên tắc:

- `core/` chỉ nhận dữ liệu vào và trả kết quả ra. Nhờ vậy test được bằng dữ liệu mẫu, và frontend dùng lại được khi chưa có backend.
- Không tạo trước thư mục hay file chưa có code. File nào dài quá khoảng 300 dòng thì tách.

## 3. Quy ước

### Nhánh và pull request

- `main` luôn chạy được. Không push thẳng lên `main`, mọi thay đổi đi qua pull request.
- Tên nhánh: `<loại>/<mã>-<mô-tả-ngắn>`, ví dụ `feat/S02-journey-screen`, `feat/R4-wait-time`, `fix/R3-held-order`.
- Mỗi pull request cần ít nhất 1 người khác duyệt, merge kiểu squash.
- Pull request có thay đổi trong `core/` phải kèm test.

### Commit

Theo dạng `<loại>(<phạm vi>): <mô tả tiếng Việt>`:

- Loại: `feat` (tính năng), `fix` (sửa lỗi), `docs` (tài liệu), `test`, `refactor`, `chore` (cấu hình, công cụ).
- Phạm vi: `web`, `server`, `core`, `mock`, `docs`.
- Ví dụ: `feat(core): tính thời gian chờ dự kiến theo R4`.

### Đặt tên

- Code, tên file code, route, tên bảng và trường: tiếng Anh.
- Nội dung hiển thị cho người dùng, comment, tài liệu: tiếng Việt.
- Ghi mã tính năng, quy tắc, màn hình (F.., R.., S..) trong tên nhánh, pull request và issue để truy ngược về tài liệu.

## 4. Bảng công việc

Dùng GitHub Projects gắn với repo, dạng bảng với các cột: Backlog → Todo → In progress → Review → Done.

- Mỗi màn hình (S..) và mỗi quy tắc (R..) là một issue. Tính năng không có màn hình riêng (F02, F11...) cũng là một issue.
- Nhãn mức ưu tiên: `phai-co`, `nen-co`, `co-thi-tot`. Chỉ nhận việc `nen-co` khi mọi việc `phai-co` đã ở cột Review hoặc Done.
- Nhãn phần: `web`, `server`, `core`.

## 5. Phân công


| Mảng                            | Nội dung                                                                        | Người phụ trách |
| ------------------------------- | ------------------------------------------------------------------------------- | --------------- |
| Lõi điều phối                   | `core/`: R1–R9 và test                                                          |                 |
| Backend                         | API, SSE, Web Push, SQLite, adapter HIS và bốc số, kiểm tra đăng nhập nhân viên |                 |
| Frontend bệnh nhân              | S01–S03, PWA, service worker                                                    |                 |
| Frontend vận hành và triển khai | S04, S05, màn hình đăng nhập nhân viên, mô phỏng F11, triển khai lên Render     |                 |


Trưởng nhóm: Tạ Thúc Trung Kiên.

## 6. Mốc thời gian

Hạn nộp: [điền theo thể lệ]. Kế hoạch dưới đây tính theo tuần kể từ khi bắt đầu code; điền ngày cụ thể khi có hạn nộp.


| Tuần | Ngày | Mục tiêu                                                                                     | Xong khi                                                     |
| ---- | ---- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1    |      | Dựng khung repo; `core` R1–R4 và test; S01, S02 chạy trên dữ liệu mẫu; schema và nạp dữ liệu | Test ví dụ CD-0001 (mục 5 tài liệu luồng nghiệp vụ) chạy qua |
| 2    |      | API bệnh nhân và kỹ thuật viên; S04; SSE; R5–R7                                              | Bấm "Gọi tiếp" ở S04 thì S02 trên điện thoại khác cập nhật   |
| 3    |      | Web Push (F08); S03 và sơ đồ tầng (F09); R8, R9; mô phỏng F11 và S05                         | Khoá màn hình điện thoại vẫn nhận được thông báo             |
| 4    |      | Triển khai lên Render; chạy thử trọn kịch bản demo (mục 1 tài liệu Phạm vi MVP); sửa lỗi     | Kịch bản demo chạy trọn trên bản triển khai. MVP xong        |
| 5    |      | Nên có: F12, F14, F13, F16                                                                   | Theo tiêu chí từng tính năng                                 |
| 6    |      | Quay video demo, hoàn thiện thuyết minh, đối chiếu thể lệ                                    | Nộp bài                                                      |


## 7. Việc cần làm ngay

- [ ] Đọc lại thể lệ: hạn nộp, tiêu chí chấm, yêu cầu về demo và video. Điền hạn nộp vào mục 6.
- [ ] Phân công mục 5.
- [ ] Bật bảo vệ nhánh `main` trên GitHub (bắt buộc pull request và 1 người duyệt).
- [ ] Tạo GitHub Project và các issue từ tài liệu Danh sách màn hình và Luồng nghiệp vụ.
- [ ] Dựng khung repo theo mục 2.
- [ ] Tạo project Firebase, bật đăng nhập bằng email và mật khẩu, tạo tài khoản cho kỹ thuật viên và nhóm demo.

