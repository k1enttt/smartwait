# SmartWait – Phạm vi MVP và User stories

> Tài liệu gốc: "SmartWait - Tóm tắt ý tưởng". Mỗi tính năng có ID (F01, F02...) để wireframe, API và task tham chiếu lại.

## 1. Mục tiêu MVP và kịch bản demo

MVP chứng minh một điều: bệnh nhân có nhiều chỉ định cận lâm sàng được chờ song song ở mọi phòng, được điều phối để không lỡ lượt, không sai thứ tự, và luôn biết còn chờ bao lâu.

MVP được coi là xong khi chạy trọn kịch bản sau:

1. Script bệnh nhân ảo chạy nền, các phòng đã có hàng chờ.
2. Giám khảo đóng vai bệnh nhân, mở web app trên điện thoại, nhập mã phiếu `CD-0001` (gồm xét nghiệm máu, siêu âm bụng, X-quang ngực).
3. App hiện 3 số thứ tự kèm phòng, thời gian chờ dự kiến từng phòng, phòng nên đi trước và giờ dự kiến hoàn tất.
4. Giám khảo khoá màn hình điện thoại. Khi gần tới lượt ở phòng lấy máu, điện thoại nhận thông báo đẩy kèm chỉ đường.
5. Một thành viên đóng vai bác sĩ phòng lấy máu, bấm gọi và hoàn tất.
6. Trong lúc bệnh nhân đang ở phòng siêu âm, phòng X-quang tới lượt: bệnh nhân được giữ chỗ và được gọi lại ngay khi xong siêu âm.
7. Xong cả 3 dịch vụ, app báo hoàn tất.

## 2. Vai trò

| Vai trò | Mô tả |
|---|---|
| Bệnh nhân | Dùng web app (PWA) trên điện thoại, không cần đăng nhập, truy cập bằng mã phiếu chỉ định |
| Bác sĩ | Chỉ định dịch vụ cận lâm sàng (S07) và gọi số ở phòng mình phụ trách (S04) |
| Quản lý | Xem tình hình tải các phòng (mức Nên có) |
| HIS (giả lập) | Cung cấp phiếu chỉ định: bệnh nhân là ai, cần làm dịch vụ nào |
| Hệ thống bốc số (giả lập) | Hệ thống có sẵn của bệnh viện: cấp số thứ tự và gán phòng cho từng dịch vụ |
| Script mô phỏng | Sinh bệnh nhân ảo và thao tác thay bác sĩ ở các phòng không có người điều khiển |

Chốt ngày 21/09/2026: **gộp kỹ thuật viên vào vai trò bác sĩ**. Ở phòng cận lâm sàng, người bấm gọi số thường chính là bác sĩ phụ trách phòng đó. Tách hai vai chỉ làm tài liệu dài thêm mà không đổi gì trong code: cả hai vốn đã đi chung một cửa đăng nhập nhân viên (F20). Còn lại ba vai trò người dùng: bệnh nhân, bác sĩ, quản lý.

Phần giả lập được gọi qua một hàm duy nhất cho mỗi hệ thống (ví dụ `layPhieuChiDinh()`, `bocSo()`), để khi tích hợp thật chỉ cần thay phần bên trong. Bệnh nhân ảo và bác sĩ ảo đi qua đúng các API mà người thật dùng.

## 3. Danh sách tính năng

Trạng thái tính theo nhánh `main` cộng các pull request đang mở. Cập nhật trong cùng pull request làm xong tính năng.

| ID | Tính năng | Vai trò | Mức | Trạng thái |
|---|---|---|---|---|
| F01 | HIS giả lập: dữ liệu mẫu phiếu chỉ định | HIS (giả lập) | Phải có | Hoàn thành |
| F02 | Hệ thống bốc số giả lập: cấp số và gán phòng cho từng dịch vụ | Hệ thống bốc số (giả lập) | Phải có | Hoàn thành |
| F03 | Nhập mã phiếu, nhận số thứ tự cho mọi dịch vụ | Bệnh nhân | Phải có | Hoàn thành |
| F04 | Trang lộ trình: số, phòng, người phía trước, thời gian chờ dự kiến từng phòng, phòng nên đi tiếp | Bệnh nhân | Phải có | Hoàn thành |
| F05 | Giờ dự kiến hoàn tất tất cả dịch vụ | Bệnh nhân | Phải có | Đang làm |
| F06 | Ràng buộc thứ tự giữa các dịch vụ | Hệ thống | Phải có | Hoàn thành |
| F07 | Giữ chỗ khi trùng lượt hoặc chưa đủ điều kiện thứ tự | Hệ thống, Bác sĩ | Phải có | Hoàn thành |
| F08 | Thông báo sắp đến lượt: trên trang và Web Push | Bệnh nhân | Phải có | Hoàn thành |
| F09 | Chỉ đường bằng sơ đồ tĩnh | Bệnh nhân | Phải có | Hoàn thành |
| F10 | Màn hình bác sĩ: gọi số tiếp theo, hoàn tất, báo vắng mặt | Bác sĩ | Phải có | Hoàn thành |
| F11 | Script bệnh nhân ảo và bác sĩ ảo | Script mô phỏng | Phải có | Đang làm |
| F12 | Quét QR mã phiếu bằng camera | Bệnh nhân | Nên có | Chưa làm |
| F13 | Form bác sĩ chỉ định (thay dữ liệu mẫu cố định) | HIS (giả lập) | Nên có | Hoàn thành |
| F14 | Dashboard quản lý: tải, thời gian chờ từng phòng, cảnh báo quá tải hoặc phòng đứng yên | Quản lý | Nên có | Chưa làm |
| F15 | Nhắc chuẩn bị trước khi tới lượt (nhịn tiểu, nhịn ăn...) | Bệnh nhân | Nên có | Chưa làm |
| F16 | Thí nghiệm so sánh: bệnh nhân tự chọn thứ tự và theo lộ trình SmartWait | Script mô phỏng | Nên có | Chưa làm |
| F17 | Màn hình TV ở sảnh hiển thị số đang gọi | Bệnh nhân | Có thì tốt | Chưa làm |
| F18 | Ca ưu tiên chen hàng (người cao tuổi, cấp cứu) | Bác sĩ | Có thì tốt | Chưa làm |
| F19 | Báo cáo thời gian chờ theo giờ, theo ngày | Quản lý | Có thì tốt | Chưa làm |
| F20 | Đăng nhập nhân viên cho màn hình bác sĩ, mô phỏng và quản lý | Bác sĩ, Quản lý | Phải có | Hoàn thành |

## 4. User stories

### Bệnh nhân

**F03.** Là bệnh nhân, tôi muốn nhập mã phiếu chỉ định để nhận ngay số thứ tự ở mọi dịch vụ cần làm.

- Nhập mã hợp lệ: hiện đủ các dịch vụ trong phiếu, mỗi dịch vụ có số thứ tự và phòng.
- Nhập mã không tồn tại: báo lỗi, không tạo số.
- Nhập lại cùng một mã: trả về đúng các số đã cấp, không cấp số mới.

**F04, F05.** Là bệnh nhân, tôi muốn thấy lộ trình và thời gian chờ để biết nên đi đâu, lúc nào.

- Mỗi dịch vụ hiện: phòng, số thứ tự, số người phía trước, thời gian chờ dự kiến (phút), trạng thái (đang chờ / giữ chỗ / đang thực hiện / hoàn tất).
- Có một dịch vụ được đánh dấu "nên đi tiếp theo".
- Có giờ dự kiến hoàn tất tất cả dịch vụ.
- Khi bác sĩ ở bất kỳ phòng nào bấm gọi hoặc hoàn tất, trang cập nhật trong vòng 5 giây mà không cần tải lại.

**F08.** Là bệnh nhân, tôi muốn được báo khi sắp tới lượt để yên tâm rời khu chờ.

- Lần đầu mở trang lộ trình, app xin quyền thông báo. Nếu bị từ chối, app vẫn chạy và hiện nhắc nhở trên trang.
- Khi đạt ngưỡng "sắp đến lượt" ở một phòng, bệnh nhân nhận thông báo đẩy kể cả khi đã khoá màn hình.
- Khi được gọi vào phòng, bệnh nhân nhận thông báo thứ hai.
- Bấm vào thông báo thì mở đúng trang lộ trình, có chỉ đường tới phòng đó.

**F09.** Là bệnh nhân, tôi muốn xem vị trí phòng để không phải hỏi đường.

- Mỗi phòng có sơ đồ tầng đánh dấu vị trí phòng và một dòng hướng dẫn bằng chữ (ví dụ: "Tầng 2, rẽ phải sau thang máy").

### Hệ thống

**F06.** Là bệnh nhân, tôi muốn được xếp đúng thứ tự y khoa để không phải làm lại.

- Dịch vụ chưa đủ điều kiện (còn dịch vụ phải làm trước chưa hoàn tất) không được đánh dấu "nên đi tiếp theo".
- Tới lượt ở dịch vụ chưa đủ điều kiện: áp dụng giữ chỗ (F07).
- Quy tắc thứ tự lưu dưới dạng dữ liệu (dịch vụ A phải làm trước dịch vụ B), thêm hoặc sửa quy tắc không cần sửa code.

**F07.** Là bệnh nhân, tôi muốn được giữ chỗ khi đang bận ở phòng khác để không mất lượt.

- Phòng X gọi tới bệnh nhân đang thực hiện ở phòng khác, hoặc chưa đủ điều kiện thứ tự: hệ thống tự bỏ qua, phòng X gọi người kế tiếp.
- Bệnh nhân giữ nguyên quyền ưu tiên. Khi sẵn sàng, bệnh nhân được xếp lên đầu hàng phòng X.
- Màn hình bác sĩ phòng X thấy bệnh nhân đó ở trạng thái "giữ chỗ", kèm lý do.

### Bác sĩ

**F10.** Là bác sĩ, tôi muốn gọi số và ghi nhận kết quả bằng một chạm để phục vụ nhanh.

- Nút "Gọi tiếp": gọi người đứng đầu hàng đã sẵn sàng, bỏ qua người đang giữ chỗ.
- Nút "Hoàn tất": kết thúc lượt hiện tại, cập nhật lộ trình của bệnh nhân.
- Nút "Vắng mặt": áp dụng quy tắc vắng mặt (xem mục 6).
- Màn hình hiện danh sách hàng chờ của phòng, người đang giữ chỗ và lý do.

**F20.** Là bác sĩ, tôi muốn màn hình gọi số chỉ mở được sau khi đăng nhập, để người ngoài không bấm loạn hàng chờ.

- Chưa đăng nhập mà mở S04, S05 hoặc S06: chuyển sang màn hình đăng nhập, không gọi được API của nhân viên.
- Đăng nhập xong: quay lại đúng màn hình vừa định mở, phiên giữ qua lần tải lại trang.
- Luồng SSE của nhân viên cũng phải kiểm đăng nhập, không chỉ các route REST.
- Sai thông tin đăng nhập: báo lỗi chung, không nói rõ sai ở đâu.
- Bệnh nhân không đăng nhập. S01–S03 vẫn mở bằng mã phiếu như cũ.

### Giả lập

**F01, F02.** Là nhóm phát triển, chúng tôi cần HIS và hệ thống bốc số giả lập để demo khi không có hệ thống thật.

- Có sẵn ít nhất 20 phiếu chỉ định mẫu với tổ hợp dịch vụ khác nhau.
- Mỗi lần bốc số, hệ thống bốc số giả lập trả về số thứ tự và phòng cho từng dịch vụ.

**F11.** Là nhóm phát triển, chúng tôi cần bệnh nhân ảo để hàng chờ có người khi demo.

- Cấu hình được tốc độ bệnh nhân đến (người/phút) và thời gian thực hiện trung bình của từng dịch vụ.
- Bệnh nhân ảo và bác sĩ ảo chỉ thao tác qua API công khai, giống người thật.
- Bật hoặc tắt script mà không ảnh hưởng dữ liệu của bệnh nhân thật.

## 5. Không làm

| Hạng mục | Lý do |
|---|---|
| Kết nối HIS thật | Không có quyền truy cập, dùng HIS giả lập (F01) |
| Gán phòng, mở/đóng nhận số từng phòng | Thuộc hệ thống bốc số có sẵn của bệnh viện |
| Thanh toán viện phí / BHYT | Ngoài luồng cận lâm sàng |
| Trả kết quả cận lâm sàng | Ngoài luồng, thuộc HIS |
| Định vị và dẫn đường trong nhà | Cần phần cứng, dùng sơ đồ tĩnh (F09) |
| Ứng dụng cài đặt (native) | Dùng PWA, một codebase React |
| Đăng nhập, xác thực OTP qua SMS | Bệnh nhân truy cập bằng mã phiếu |
| Khám lâm sàng, đặt lịch khám | Đã có các ứng dụng đặt lịch đảm nhận |

## 6. Giả định và câu hỏi còn mở

| Nội dung | Đề xuất mặc định | Trạng thái |
|---|---|---|
| Quy tắc thứ tự y khoa (xét nghiệm máu lúc đói làm trước; siêu âm bụng trước xét nghiệm nước tiểu; nội soi sau xét nghiệm máu và làm cuối; CT cản quang sau xét nghiệm máu) | Dùng 4 quy tắc này làm dữ liệu mẫu | Cần bác sĩ hoặc điều dưỡng xác nhận |
| Ngưỡng "sắp đến lượt" | Còn 3 người phía trước hoặc 10 phút | Chưa chốt |
| Quy tắc vắng mặt (không bận phòng nào nhưng không có mặt khi được gọi) | Xếp lại sau 3 người kế tiếp; vắng 3 lần thì huỷ số | Chưa chốt |
| Thời gian thực hiện trung bình từng dịch vụ | Số giả định (ví dụ X-quang 3 phút, siêu âm 10 phút) | Xin số liệu thật từ bệnh viện nếu có thể |
| Tích hợp với hệ thống bốc số thật | Hệ thống thật cần cho SmartWait đọc hàng chờ và nhận lệnh giữ chỗ | Chưa xác định bệnh viện có hỗ trợ không |
| Mã phiếu dùng làm "chìa khoá" truy cập | Mã khó đoán để người khác không xem được lộ trình của nhau | Chấp nhận cho demo |
| Backend và cơ chế thời gian thực | Node + Fastify, SQLite, Server-Sent Events | Đã chốt, xem tài liệu "Tech stack và cách làm việc nhóm" |
