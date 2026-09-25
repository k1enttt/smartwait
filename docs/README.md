# Tài liệu SmartWait

> _"Biết giờ khám, hết lo chờ đợi"_ – ứng dụng điều phối bệnh nhân qua các phòng cận lâm sàng.

## Đọc theo thứ tự

| # | Tài liệu | Nội dung | Dành cho |
|---|---|---|---|
| 1 | [Tóm tắt ý tưởng](SmartWait%20-%20Tóm%20tắt%20ý%20tưởng.md) | Vấn đề, người dùng, giải pháp, điểm khác biệt, tài liệu tham khảo. Dùng làm thuyết minh nộp thi | Cả nhóm, giám khảo |
| 2 | [Phạm vi MVP](SmartWait%20-%20Phạm%20vi%20MVP.md) | Kịch bản demo, danh sách tính năng F01–F20 theo mức ưu tiên, user stories, những gì không làm | Cả nhóm |
| 3 | [Cây tính năng](SmartWait%20-%20Cây%20tính%20năng.jpg) ([bản sửa được](SmartWait%20-%20Cây%20tính%20năng.drawio)) | Tính năng F01–F20 nhóm theo người dùng | Cả nhóm |
| 4 | [Luồng nghiệp vụ và quy tắc phân luồng](SmartWait%20-%20Luồng%20nghiệp%20vụ%20và%20quy%20tắc%20phân%20luồng.md) | Vòng đời một lượt, quy tắc R1–R10, ví dụ tính tay | Lõi điều phối, backend |
| 4b | [Công thức thời gian chờ](Kỹ%20thuật/SmartWait%20-%20Công%20thức%20thời%20gian%20chờ.md) | Cách tính thời gian chờ và giờ hoàn tất, `t_tb` lấy từ đâu, code đang làm tới đâu | Lõi điều phối, backend |
| 4c | [Cơ chế vắng mặt](Kỹ%20thuật/SmartWait%20-%20Cơ%20chế%20vắng%20mặt.md) | Xử lý khi gọi số mà bệnh nhân không có mặt: lùi hàng, huỷ sau 3 lần, rủi ro của tham số | Cả nhóm |
| 4d | [Sơ đồ tuần tự ba vai trò](SmartWait%20-%20S%C6%A1%20%C4%91%E1%BB%93%20tu%E1%BA%A7n%20t%E1%BB%B1%20ba%20vai%20tr%C3%B2.drawio) | Bệnh nhân, bác sĩ/y tá và quản lý trao đổi gì với SmartWait, theo thứ tự thời gian | Cả nhóm |
| 4e | [Trạng thái số thứ tự](Kỹ%20thuật/SmartWait%20-%20Trạng%20thái%20số%20thứ%20tự.md) | Các trạng thái của một lượt và ai chuyển | Cả nhóm |
| 5 | [Danh sách màn hình](SmartWait%20-%20Danh%20sách%20màn%20hình.md) | Màn hình S01–S11, route, nội dung chính, điều hướng | Frontend |
| 6 | [Mô hình dữ liệu và API](SmartWait%20-%20Mô%20hình%20dữ%20liệu%20và%20API.md) | Bảng dữ liệu, endpoint REST, luồng SSE, dữ liệu mẫu | Backend, frontend |
| 6b | [Quy ước response API](SmartWait%20-%20Quy%20ước%20response%20API.md) | Dạng response thành công và lỗi, mã lỗi, định dạng SSE | Backend, frontend |
| 7 | [Tech stack và cách làm việc nhóm](SmartWait%20-%20Tech%20stack%20và%20cách%20làm%20việc%20nhóm.md) | Công nghệ, cấu trúc thư mục, quy ước nhánh và commit, phân công, mốc thời gian | Cả nhóm |
| 7b | [Phân công](SmartWait%20-%20Phân%20công.md) | Ai làm gì, bảng việc T01–T15 theo người, thứ tự làm, quy tắc tránh giẫm chân. Đối chiếu với Phạm vi MVP và Cây tính năng | Cả nhóm |
| 8 | [Đối chiếu thể lệ](SmartWait%20-%20Đối%20chiếu%20thể%20lệ.md) | Thể lệ RE:ACT (hạn nộp 23:59 ngày 22/09/2026), đối chiếu 6 tiêu chí lựa chọn, những gì còn thiếu, kế hoạch thử nghiệm Living Lab | Cả nhóm |

### Hồ sơ đăng ký RE:ACT

Các mục nộp vào form đăng ký, trong thư mục [Hồ sơ đăng ký](Hồ%20sơ%20đăng%20ký).

| Tài liệu | Nội dung |
|---|---|
| [Giải pháp công nghệ](Hồ%20sơ%20đăng%20ký/Giải%20pháp%20công%20nghệ.md) | Ba ô của form: xác định vấn đề, mô tả giải pháp, kết quả kỳ vọng và cách đo |
| [Động lực và nhu cầu](Hồ%20sơ%20đăng%20ký/Động%20lực%20và%20nhu%20cầu.md) | Hai ô của form: động lực tham gia RE:ACT, thách thức của giải pháp |

Người mới vào dự án: đọc 1, 2, 7, 8 trước, sau đó đọc tài liệu theo mảng mình phụ trách.

## Mã tham chiếu

Các tài liệu dẫn chiếu lẫn nhau bằng mã. Ghi mã này trong tên nhánh, pull request và issue.

| Mã | Ý nghĩa | Định nghĩa tại |
|---|---|---|
| `F01`–`F20` | Tính năng | Phạm vi MVP, mục 3 |
| `R1`–`R10` | Quy tắc nghiệp vụ | Luồng nghiệp vụ, mục 4 |
| `S01`–`S11` | Màn hình | Danh sách màn hình |

Mức ưu tiên: Phải có, Nên có, Có thì tốt.

## Dữ liệu mẫu

Thư mục [`../mock`](../mock) chứa dữ liệu giả lập để frontend code được khi chưa có backend. Chi tiết ở mục 5 tài liệu Mô hình dữ liệu và API.

| File | Nội dung |
|---|---|
| `hospital-map.json` | Sơ đồ bệnh viện giả lập: 12 tầng, 40 phòng, 13 dịch vụ |
| `service-rules.json` | Ràng buộc thứ tự giữa các dịch vụ (R5) |
| `orders.json` | 20 phiếu chỉ định mẫu của HIS giả lập |
| `api/*.json` | Response mẫu của API |

Sơ đồ bệnh viện, thời gian thực hiện và quy tắc thứ tự đều là **giả định**. Quy tắc thứ tự cần bác sĩ hoặc điều dưỡng xác nhận.

## Cập nhật tài liệu

- Tài liệu viết bằng tiếng Việt; tên bảng, trường, route và mã dịch vụ dùng tiếng Anh hoặc mã viết hoa.
- Sơ đồ dùng Mermaid, xem được trên GitHub và Obsidian.
- Đổi một quyết định thì sửa mọi tài liệu có nhắc tới nó trong cùng một pull request.
