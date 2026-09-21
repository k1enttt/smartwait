# SmartWait

> _"Biết giờ khám, hết lo chờ đợi"_

Ứng dụng điều phối bệnh nhân qua các phòng cận lâm sàng. Sau khi khám lâm sàng, bệnh nhân thường được chỉ định nhiều dịch vụ cùng lúc (xét nghiệm máu, siêu âm, X-quang) ở các phòng khác nhau. SmartWait cho bệnh nhân **chờ song song ở mọi phòng**, điều phối để không lỡ lượt, không sai thứ tự y khoa, và luôn biết còn phải chờ bao lâu.

Dự án dự thi **RE:ACT – Youth Innovation for Resilient Communities** (NIC và UNDP tổ chức, Samsung hỗ trợ).

**Bản chạy thử: https://smartwait-a4km.onrender.com** — nhập mã phiếu `CD-0001` để xem thử. Màn hình kỹ thuật viên ở [/room](https://smartwait-a4km.onrender.com/room).

## Trạng thái

Đang ở mức **bộ khung chạy được**, chưa phải MVP đầy đủ.

| Đã có | Chưa có |
|---|---|
| Bốc số cho mọi dịch vụ từ một mã phiếu | Service worker nhận thông báo trên trình duyệt |
| Đăng nhập nhân viên cho màn hình gọi số (F20) | Quét QR mã phiếu, dashboard quản lý |
| Ràng buộc thứ tự y khoa (R5), giờ dự kiến hoàn tất (R9) | Chỉ đường trên sơ đồ tầng (S03) |
| Hàng chờ, gọi số, hoàn tất, vắng mặt; bật/tắt mô phỏng (S05) | |
| Giữ chỗ khi bệnh nhân đang ở phòng khác | Lưu trữ lâu dài (đang giữ dữ liệu trong bộ nhớ) |
| Cập nhật thời gian thực bằng SSE, gửi Web Push phía server | |

## Chạy thử

Yêu cầu **Node 26** (xem `.nvmrc`).

```bash
npm install

# Màn hình kỹ thuật viên cần đăng nhập. Chưa có khoá Firebase thì tắt đi để chạy thử:
echo "STAFF_AUTH=off" > .env

# Terminal 1: API
npm run dev:server

# Terminal 2: web
npm run dev:web
```

`.env` không có trên git, mỗi người tự tạo trên máy mình. Ai cần đăng nhập thật thì xem bảng
biến môi trường ở cuối mục này.

Mở http://localhost:5173 rồi nhập mã phiếu mẫu, ví dụ `CD-0001`. Màn hình kỹ thuật viên ở `/room`.

Chạy như khi triển khai, một tiến trình phục vụ cả web lẫn API (đây cũng là cách bản trên Render chạy):

```bash
npm run build
npm start          # http://localhost:3000
```

Các lệnh khác: `npm run typecheck`, `npm test`.

Màn hình kỹ thuật viên (`/room`) cần đăng nhập. Chưa cấu hình Firebase thì API nhân viên trả
503 chứ **không tự mở ra**. Chạy thử trên máy mình mà chưa có Firebase thì đặt `STAFF_AUTH=off`
trong `.env`; đừng đặt dòng này trên bản triển khai.

```
# .env — cho máy chủ
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...        # từ service account JSON
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
SMARTWAIT_TOKEN=...              # tuỳ chọn, chỉ cần khi chạy mô phỏng từ máy khác
# .env — cho web, Vite đọc lúc build
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
```

Tài khoản nhân viên tạo sẵn trong Firebase Console, bật Authentication > Email/Password.

Thông báo đẩy cần một cặp khoá VAPID. Không có thì server tự sinh khi khởi động và in ra
màn hình; chép hai dòng đó vào `.env` để đăng ký trên điện thoại còn dùng được sau khi
khởi động lại. `.env` không được commit.

### Thử thông báo đẩy trên điện thoại

Thông báo đẩy chỉ chạy trên HTTPS. `localhost` được miễn, còn IP mạng nội bộ
(`192.168.x.x`) thì không — mở kiểu đó trên điện thoại sẽ không đăng ký được. Thử trên bản
Render, hoặc một đường hầm HTTPS.

Trên **iPhone**, Safari chỉ cho nhận thông báo khi trang đã được thêm vào màn hình chính:
mở trang, bấm nút Chia sẻ, chọn "Thêm vào Màn hình chính", rồi mở app từ biểu tượng vừa tạo.
Mở thẳng trong Safari thì nút "Bật thông báo" không làm gì cả. Android và máy tính không cần
bước này. Đăng ký thông báo gắn với từng mã phiếu, nên mỗi phiếu bật một lần.

Đăng ký chỉ nằm trong bộ nhớ máy chủ: khởi động lại là mất, bệnh nhân phải mở lại trang một
lần để đăng ký lại (trang tự làm, không phải bấm gì). Bản trên Render ngủ sau 15 phút nên cứ
coi như mỗi buổi demo phải mở lại trang một lượt.

Bản trên Render dùng gói miễn phí nên **ngủ sau khoảng 15 phút không có truy cập**, lần mở đầu tiên sau đó sẽ chờ khoảng nửa phút. Mở trước vài phút khi cần demo.

## Màn hình

| Đường dẫn | Màn hình | Dùng cho |
|---|---|---|
| `/` | Nhập mã phiếu (S01) | Bệnh nhân |
| `/journey/:orderCode` | Hành trình: các lượt, thời gian chờ, lượt nên đi tiếp (S02) | Bệnh nhân |
| `/journey/:orderCode/:ticketId` | Chi tiết lượt, sơ đồ tầng và chỉ đường (S03) | Bệnh nhân |
| `/doctor` | Form bác sĩ chỉ định, cấp mã phiếu mới (S07) | Bác sĩ, cần đăng nhập |
| `/room` | Chọn phòng | Kỹ thuật viên |
| `/room/:roomCode` | Gọi số của phòng (S04) | Kỹ thuật viên |
| `/simulation` | Bật, tắt và đặt lại mô phỏng (S05) | Nhóm demo, cần đăng nhập |

## Cấu trúc thư mục

```
core/     Hợp đồng dữ liệu và lõi điều phối (hàm thuần, không đọc DB, không gọi mạng)
server/   Node + Fastify: API, SSE, dữ liệu trong bộ nhớ, HIS và hệ thống bốc số giả lập
web/      React + Vite: giao diện bệnh nhân và kỹ thuật viên
mock/     Dữ liệu giả lập: sơ đồ bệnh viện, phiếu chỉ định, quy tắc thứ tự
docs/     Tài liệu dự án
```

## Công nghệ

TypeScript, React + Vite, Node + Fastify, Server-Sent Events. Chi tiết và lý do chọn: [docs/SmartWait - Tech stack và cách làm việc nhóm.md](<docs/SmartWait - Tech stack và cách làm việc nhóm.md>).

## Dữ liệu mẫu

Toàn bộ dữ liệu là **giả lập**, không phải dữ liệu bệnh viện thật: sơ đồ 12 tầng với 40 phòng, 20 phiếu chỉ định, thời gian thực hiện trung bình của 13 dịch vụ. `CD-0001` đến `CD-0006` là các phiếu cố định dùng để demo.

Khởi động lại server là dữ liệu trở về trạng thái ban đầu. Muốn nạp lại giữa chừng: `POST /api/simulation/reset`.

### Mô phỏng

Bệnh nhân ảo và kỹ thuật viên ảo chạy ngay trong tiến trình server. Sau khi đăng nhập,
nhóm demo bật, tắt hoặc đặt lại dữ liệu tại `/simulation`. Các thao tác tương ứng dùng
`POST /api/simulation/start`, `/stop` và `/reset`; trạng thái hiện tại đọc từ
`GET /api/simulation`.

Mô phỏng gọi số và hoàn tất qua đúng API mà kỹ thuật viên thật dùng, nên nó cũng phải qua cửa
đăng nhập. Nó đi bằng một vé riêng mà server tự sinh lúc khởi động, không phải cấu hình gì.
Chỉ khi chạy mô phỏng **từ máy khác** (`npm run simulate` với `SMARTWAIT_URL` trỏ tới server)
mới cần đặt `SMARTWAIT_TOKEN` giống hệt nhau ở cả hai đầu.

## Tài liệu

Bắt đầu từ [docs/README.md](docs/README.md). Đáng đọc trước:

- [Tóm tắt ý tưởng](<docs/SmartWait - Tóm tắt ý tưởng.md>) – vấn đề, người dùng, giải pháp
- [Phạm vi MVP](<docs/SmartWait - Phạm vi MVP.md>) – tính năng F01–F20 theo mức ưu tiên
- [Luồng nghiệp vụ và quy tắc phân luồng](<docs/SmartWait - Luồng nghiệp vụ và quy tắc phân luồng.md>) – quy tắc R1–R10
- [Mô hình dữ liệu và API](<docs/SmartWait - Mô hình dữ liệu và API.md>) và [Quy ước response API](<docs/SmartWait - Quy ước response API.md>)
- [Design system](<docs/SmartWait - Design system.md>) – màu, chữ, thành phần giao diện

## Đóng góp

- Không push thẳng lên `main`. Nhánh đặt tên `<loại>/<mã>-<mô-tả>`, ví dụ `feat/S02-journey-screen`.
- Commit dạng `feat(core): mô tả bằng tiếng Việt`.
- Pull request cần 1 người duyệt. Pull request sửa `core/` phải kèm test.
- Code và tên trường dùng tiếng Anh; nội dung hiển thị, comment và tài liệu dùng tiếng Việt.
