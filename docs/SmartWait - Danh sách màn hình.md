# SmartWait – Danh sách màn hình

> Tài liệu gốc: "SmartWait - Phạm vi MVP", "SmartWait - Cây tính năng". Mỗi màn hình là một route, có mã S01, S02... để wireframe, component và task tham chiếu lại.

## 1. Phải có

| Mã | Màn hình | Route | Người dùng / thiết bị | Tính năng |
|---|---|---|---|---|
| S01 | Nhập mã phiếu | `/` | Bệnh nhân / điện thoại | F03 |
| S02 | Hành trình | `/journey/:orderCode` | Bệnh nhân / điện thoại | F04, F05, F07, F08 |
| S03 | Chi tiết lượt và chỉ đường | `/journey/:orderCode/:ticketId` | Bệnh nhân / điện thoại | F09 |
| S04 | Gọi số của phòng | `/room/:roomCode` | Bác sĩ / máy tính bảng | F10 |
| S05 | Điều khiển mô phỏng | `/simulation` | Nhóm demo / laptop | F01, F11 |
| S11 | Đăng nhập nhân viên | `/login` | Bác sĩ, Quản lý / máy tính bảng, laptop | F20 |

S01. Nhập mã phiếu

- Ô nhập mã phiếu chỉ định, nút "Bắt đầu".
- Trạng thái: mã không tồn tại.

S02. Hành trình (màn hình chính của bệnh nhân)

- Giờ dự kiến hoàn tất (F05).
- Lượt nên đi tiếp theo, làm nổi bật (R6).
- Danh sách lượt: dịch vụ, phòng, số thứ tự, số người phía trước, thời gian chờ dự kiến, trạng thái (F04).
- Banner xin quyền thông báo khi chưa cấp quyền (F08).
- Trạng thái: giữ chỗ, được gọi, vắng mặt, huỷ (mục 3 tài liệu luồng nghiệp vụ), hoàn tất hành trình.

S03. Chi tiết lượt và chỉ đường

- Thông tin lượt: dịch vụ, phòng, số thứ tự, thời gian chờ.
- Sơ đồ tầng đánh dấu vị trí phòng, hướng dẫn bằng chữ (F09).

S04. Gọi số của phòng

- Ô chọn phòng ở đầu trang, để một máy tính bảng dùng được cho mọi phòng khi demo.
- Lượt đang phục vụ, nút "Gọi tiếp", "Hoàn tất", "Vắng mặt" (F10).
- Danh sách hàng chờ, lượt đang giữ chỗ kèm lý do (R3).

S05. Điều khiển mô phỏng

- Nút bật/tắt bệnh nhân ảo, kèm trạng thái đang chạy hay đang dừng (F11).
- Nút xoá và làm lại, hỏi lại trước khi xoá vì bấm nhầm là mất sạch hàng chờ.
- Danh sách mã phiếu mẫu để đưa cho giám khảo nhập thử (F01); sáu mã `CD-0001`–`CD-0006` để riêng trên cùng.
- Không chỉnh tốc độ và không chọn phòng trên màn hình. Hai thứ đó đặt bằng biến môi trường `SMARTWAIT_SPEED` và `SMARTWAIT_ROOMS` lúc khởi động, mỗi buổi demo đặt một lần. Riêng thời gian thực hiện trung bình là dữ liệu bệnh viện, đầu vào của công thức R4: sửa nóng thì mọi con số "còn khoảng N phút" đang hiện trên máy bệnh nhân lệch ngay.

S11. Đăng nhập nhân viên

- Ô nhập, nút "Đăng nhập", quay lại màn hình vừa định mở.
- Trạng thái: sai thông tin đăng nhập.
- Số nhảy lên S11 vì S01–S10 đã dùng hết; không đánh số lại để tên nhánh và issue cũ còn đúng.

## 2. Nên có

| Mã | Màn hình | Route | Người dùng / thiết bị | Tính năng |
|---|---|---|---|---|
| S06 | Dashboard quản lý | `/dashboard` | Quản lý / laptop | F14 |
| S07 | Form bác sĩ chỉ định | `/doctor` | Bác sĩ (HIS giả lập) / laptop | F13, F20 |
| S08 | Kết quả thí nghiệm so sánh | `/simulation/compare` | Nhóm demo / laptop | F16 |

- S06: tải và thời gian chờ từng phòng, cảnh báo phòng quá tải hoặc đứng yên.
- S07: nhập tên bệnh nhân, tích các dịch vụ, sinh mã phiếu. Cần đăng nhập nhân viên (F20) vì đây là cửa nhập chỉ định, không phải màn hình bệnh nhân. Mã QR để sau, khi làm F12 (quét QR).
- S08: so sánh tổng thời gian chờ giữa bệnh nhân tự chọn thứ tự và theo lộ trình SmartWait. Có thể gộp thành một tab của S05.

## 3. Có thì tốt

| Mã | Màn hình | Route | Người dùng / thiết bị | Tính năng |
|---|---|---|---|---|
| S09 | TV sảnh | `/tv/:floor` | Màn hình công cộng / TV | F17 |
| S10 | Báo cáo | `/dashboard/reports` | Quản lý / laptop | F19 |

## 4. Tính năng không có màn hình riêng

| Tính năng | Nằm ở |
|---|---|
| F12 Quét QR mã phiếu (Nên có) | Nút mở camera trong S01 |
| F15 Nhắc chuẩn bị (Nên có) | Thông báo đẩy và dòng nhắc trong S02 |
| F18 Ca ưu tiên (Có thì tốt) | Nút đánh dấu trong S04 |
| F02, F06, F07, R4, R6, R9 | Lõi điều phối và giả lập, chạy ở backend |

## 5. Điều hướng

```mermaid
flowchart LR
    S01["S01 Nhập mã phiếu"] --> S02["S02 Hành trình"]
    S02 --> S03["S03 Chi tiết lượt"]
    S03 --> S02
    S02 --> S01
    N(["Thông báo đẩy"]) --> S03
    S04["S04 Gọi số của phòng"] <--> S07["S07 Form bác sĩ chỉ định"]
    S05["S05 Điều khiển mô phỏng"] --> S08["S08 So sánh"]
```

Ba màn hình bệnh nhân dùng chung thanh điều hướng dưới, hai nút:

- **Hành trình**: mở S02 của phiếu xem gần nhất trên máy này. Chưa nhập mã lần nào, hoặc phiếu đã lưu không còn trên server, thì mở S01. Mã phiếu lưu trong trình duyệt, không gửi đi đâu.
- **Đi tiếp**: mở S03 của lượt nên đi tiếp theo (R6). Không có lượt được đề xuất thì nút bị khoá.

Đổi sang phiếu khác bằng link "Đổi phiếu" cạnh mã phiếu ở S02, không đặt ở thanh dưới vì cả buổi khám làm cùng lắm một lần. Bấm vào thông báo đẩy mở thẳng S03 của lượt tương ứng.

Màn hình nhân viên dùng chung thanh điều hướng **trên**, không đặt dưới như phía bệnh nhân: nhân viên dùng máy tính bảng, laptop, và thanh dưới nằm sát các nút "Gọi tiếp", "Hoàn tất", "Vắng mặt" của S04, dễ bấm nhầm.

- **Gọi số**: mở S04 của phòng mở gần nhất trên máy này, vì mỗi máy tính bảng đặt cố định ở một phòng. Chưa mở phòng nào, hoặc phòng đã lưu không còn, thì mở màn chọn phòng.
- **Chỉ định**: mở S07.
- **Đăng xuất**, căn phải.

Đổi phòng bằng link "Đổi phòng" ở S04. Chưa có mục cho S05 và S06 vì hai màn này chưa làm; thêm một dòng khi làm. Chưa ẩn mục theo vai trò vì F20 mới có một cửa đăng nhập chung.
