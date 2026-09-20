# SmartWait – Phân công

> Giai đoạn: hoàn thành các tính năng `Phải có` trên nền bộ khung đã chạy. Mỗi dòng là một việc, một người có nhiều dòng.
>
> Danh sách tính năng và mức ưu tiên: [Phạm vi MVP](SmartWait%20-%20Ph%E1%BA%A1m%20vi%20MVP.md) (F01–F19), xem nhanh ở [Cây tính năng](SmartWait%20-%20C%C3%A2y%20t%C3%ADnh%20n%C4%83ng.jpg). Quy tắc R1–R10: [Luồng nghiệp vụ](SmartWait%20-%20Lu%E1%BB%93ng%20nghi%E1%BB%87p%20v%E1%BB%A5%20v%C3%A0%20quy%20t%E1%BA%AFc%20ph%C3%A2n%20lu%E1%BB%93ng.md). Màn hình S01–S10: [Danh sách màn hình](SmartWait%20-%20Danh%20s%C3%A1ch%20m%C3%A0n%20h%C3%ACnh.md).

## 1. Mỗi người làm gì

- **Kiên** – lõi điều phối: viết các quy tắc R4, R5, R6, R9 thành hàm thuần trong `core/` kèm test, và dựng CI. Đây là phần "hồn" của sản phẩm, không có giao diện.
- **Khánh** – backend: đưa lõi vào server, làm quy tắc vắng mặt, gửi thông báo đẩy và đăng nhập cho nhân viên. Người giữ toàn bộ `server/`.
- **Phong** – giao diện bệnh nhân: hoàn thiện màn hình hành trình, làm màn hình chỉ đường kèm sơ đồ tầng, và phần nhận thông báo trên trình duyệt.
- **Nhân** – giao diện vận hành và mô phỏng: script sinh bệnh nhân ảo để hàng chờ luôn có người khi demo, màn hình điều khiển mô phỏng, và nút vắng mặt cho kỹ thuật viên.

## 2. Bảng việc

| Người | Mã | Việc | Vùng code | Chờ việc | Xong khi |
|---|---|---|---|---|---|
| **Kiên** | T01 | R4: thời gian chờ đầy đủ (thời gian còn lại của lượt đang làm, thời gian di chuyển) | `core/` | | Test R4 qua, số phút khớp ví dụ trong tài liệu luồng nghiệp vụ |
| | T02 | R5: ràng buộc thứ tự y khoa (F06) | `core/` | | Lượt chưa đủ điều kiện có `blockedBy` và không được đề xuất |
| | T03 | R6: đề xuất phòng tiếp theo, kèm phá hoà | `core/` | T01, T02 | Phiếu CD-0002 (siêu âm bụng trước nước tiểu) được đề xuất đúng thứ tự |
| | T04 | R9: giờ dự kiến hoàn tất (F05) | `core/` | T01, T03 | Ví dụ CD-0001 ra 9:00 như tài liệu |
| | T05 | CI trên GitHub Actions: `npm ci`, typecheck, test mỗi pull request | `.github/` | | Pull request hiện dấu kiểm xanh |
| **Khánh** | T06 | Thay phần tính giản lược trong `server/store.ts` bằng `core/rules.ts` | `server/` | T01–T04 | Không còn comment `ponytail:` về R4/R6 trong `store.ts` |
| | T07 | R7: vắng mặt, API `POST /tickets/:id/absent` (F10) | `server/` | | Vắng 1 lần lùi 3 chỗ, vắng 3 lần chuyển `CANCELLED` |
| | T08 | Web Push phía server (F08): khoá VAPID, lưu đăng ký, gửi theo R8 | `server/` | | Điện thoại thật nhận được thông báo khi lượt sắp tới |
| | T09 | Đăng nhập nhân viên cho S04, S05 (chờ nhóm chốt, xem mục 5) | `server/`, `web/` | | Không đăng nhập thì không gọi được API của kỹ thuật viên |
| **Phong** | T10 | S02 hoàn chỉnh: giờ dự kiến hoàn tất, lý do bị chặn, trạng thái giữ chỗ | `web/` | T04, T06 | Ba thông tin trên hiện đúng trên điện thoại |
| | T11 | Service worker, xin quyền, nhận và bấm thông báo (F08 phía trình duyệt) | `web/` | T08 | Khoá màn hình vẫn nhận thông báo; bấm vào mở đúng S03 |
| | T12 | S03: chi tiết lượt, sơ đồ tầng SVG, hướng dẫn bằng chữ (F09) | `web/` | | Mỗi phòng có sơ đồ đánh dấu vị trí, vẽ từ `mock/hospital-map.json` |
| **Nhân** | T13 | Script bệnh nhân ảo và kỹ thuật viên ảo (F11) | `server/` | | Bật lên thì mọi phòng có hàng chờ tự chạy, chỉ gọi qua API công khai |
| | T14 | S05: bật/tắt mô phỏng, chỉnh tốc độ, danh sách mã phiếu mẫu | `web/` | T13 | Bật và tắt được khi demo, tắt là dừng hẳn |
| | T15 | Nút "Vắng mặt" ở S04 | `web/` | T07 | Bấm thì lượt lùi hàng, màn hình cập nhật ngay |

## 3. Thứ tự

**Đợt 1 – làm ngay, không phụ thuộc ai:** T01, T02 (Kiên) · T07, T08 (Khánh) · T12 (Phong) · T13 (Nhân)

**Đợt 2 – sau khi đợt 1 xong:** T03, T04, T05 (Kiên) · T06, T09 (Khánh) · T10, T11 (Phong) · T14, T15 (Nhân)

Hai việc nên bắt đầu sớm nhất:

- **T08 và T11 (Web Push)** là rủi ro kỹ thuật lớn nhất: service worker, quyền thông báo, hạn chế trên iPhone. Khánh và Phong thống nhất cách làm trước khi code, và thử thông suốt một lần càng sớm càng tốt.
- **T13 (mô phỏng)** xong sớm thì cả nhóm có hàng chờ thật để thử, không phải bấm tay.

## 4. Quy tắc tránh giẫm chân

1. **Chia theo thư mục, không theo màn hình:** Kiên sửa `core/`, Khánh sửa `server/`, Phong và Nhân chia nhau `web/src/`. Cần đụng vùng của người khác thì nhắn trước.
2. **`core/types.ts` là chỗ duy nhất cả 4 người dùng chung.** Thêm trường thì tự nhiên, đổi tên hoặc xoá trường phải báo cả nhóm.
3. **Pull request nhỏ, mỗi ngày một cái.** Gom nhiều ngày vào một PR lớn sẽ đụng nhau nặng hơn.

## 5. Chưa phân, cần nhóm chốt

| Việc | Đề xuất |
|---|---|
| Đăng nhập nhân viên (T09) | Chưa có mã tính năng. Đề xuất thêm **F20, mức Phải có**, vì link công khai thì ai cũng bấm được "Gọi tiếp" |
| SQLite | **Hoãn.** Dữ liệu nạp lại được từ `mock/`, MVP không cần lưu lâu dài. Chỉ làm nếu Living Lab chạy nhiều ngày |
| Wireframe S01–S05 | Đã có design system và trang xem trước. Wireframe riêng có thể bỏ, vì giao diện thật đã theo đúng bộ token |

## 6. Xong việc sớm thì nhận gì

Theo thứ tự:

1. **Việc đang chặn người khác** (cột "Chờ việc" ở bảng trên).
2. Việc còn trống ở mục 5.
3. Tính năng mức `Nên có`: F12 quét QR, F13 form bác sĩ chỉ định, F14 dashboard quản lý, F16 thí nghiệm so sánh.
