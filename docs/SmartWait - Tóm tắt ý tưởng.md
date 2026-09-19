> *"Biết giờ khám, hết lo chờ đợi"*

**Cuộc thi:** React do NIC tổ chức
**Nhóm:** SmartWait


| Thành viên         | Vai trò     |
| ------------------ | ----------- |
| Tạ Thúc Trung Kiên | Trưởng nhóm |
| Nguyễn Duy Khánh   |             |
| Trần Nam Phong     |             |
| Ngô Tùng Nhân      |             |


---

## 1. Vấn đề

**Bệnh viện tuyến cuối đang quá tải, và áp lực còn tăng.** Năm 2025, Bệnh viện Ung bướu TP.HCM tiếp nhận hơn **1,08 triệu lượt khám, tăng 22%** so với năm 2024 [1], tức **4.500–5.000 lượt mỗi ngày** [2], và dự kiến tăng thêm 10–15% trong năm 2026 [3]. Ngày 07/09/2026, Bệnh viện Chợ Rẫy lập kỷ lục gần **10.000 lượt** trong một ngày [2].

**Điểm nghẽn nằm ở giai đoạn sau khám lâm sàng.** Bệnh nhân thường được chỉ định nhiều dịch vụ cận lâm sàng cùng lúc (xét nghiệm máu, siêu âm, X-quang...), mỗi dịch vụ ở một phòng. Họ phải tự bốc số từng phòng, tự đoán đi phòng nào trước và tự tìm đường. Kết quả là chờ lâu ở phòng đông trong khi phòng khác vắng, lỡ lượt vì không biết khi nào được gọi, hoặc làm sai thứ tự (ăn trước khi lấy máu, đi tiểu trước khi siêu âm) nên phải làm lại. Ngay cả Chợ Rẫy cũng cho biết phần lớn bệnh nhân hoàn tất các kết quả trong "chưa đầy 3 giờ" [2], tức vẫn mất gần nửa buổi.

Các công cụ hỗ trợ hiện có chỉ giải quyết từng mảnh rời rạc:

- Bản đồ giấy, biển chỉ dẫn: cho biết phòng ở đâu nhưng không cho biết nên đi phòng nào trước.
- Hộ lý, nhân viên dẫn đường: không đủ người để hỗ trợ 4.500–5.000 lượt khám mỗi ngày.
- Màn hình TV gọi số ở sảnh từng khoa: buộc bệnh nhân đứng trong tầm nhìn và không cho biết còn phải chờ bao lâu.

Không công cụ nào nhìn thấy toàn bộ hành trình của một bệnh nhân qua nhiều phòng.

**Các bệnh viện đã số hoá khâu đặt lịch, nhưng chưa số hoá khâu này.** Hơn 70% bệnh nhân Chợ Rẫy và khoảng 95% bệnh nhân Bệnh viện ĐH Y Dược TP.HCM đã đặt lịch qua ứng dụng [4]. Như vậy bệnh nhân đã quen dùng app ở bệnh viện, nhưng hành trình qua nhiều phòng cận lâm sàng thì vẫn do họ tự xoay xở.

## 2. Đối tượng người dùng


| Nhóm người dùng                              | Nỗi đau hiện tại                                                  | Điều họ cần                                                                                       |
| -------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Bệnh nhân                                    | Không biết đi phòng nào trước, chờ bao lâu, phòng ở đâu           | Biết đi đâu, lúc nào, chờ bao lâu để yên tâm rời khu chờ, chuẩn bị đúng và không phải làm lại     |
| Kỹ thuật viên / nhân viên phòng cận lâm sàng | Gọi số không thấy người, bệnh nhân hỏi đường, hỏi thứ tự liên tục | Gọi số tiếp theo nhanh, biết bệnh nhân nào đang bận ở phòng khác                                  |
| Quản lý khoa / bệnh viện                     | Không thấy được phòng nào đang quá tải                            | Thấy sớm phòng quá tải hoặc gặp sự cố để điều động người kịp thời; có số liệu để xếp ca và đầu tư |


## 3. Giải pháp

SmartWait là ứng dụng giúp bệnh nhân đi hết các dịch vụ cận lâm sàng nhanh nhất có thể: bốc số ở mọi phòng cùng lúc, được xếp lộ trình theo hàng chờ ngắn nhất và được báo khi sắp đến lượt.

**Tính năng cốt lõi:**

- **Bốc số một lần cho tất cả phòng:** nhập mã phiếu chỉ định, bệnh nhân nhận ngay số thứ tự cho mọi dịch vụ cần làm, mỗi phiếu ghi kèm phòng.
- **Xếp lộ trình thông minh:** đề xuất phòng tiếp theo có thời gian chờ ngắn nhất, đồng thời tuân thủ các ràng buộc y khoa về thứ tự (ví dụ xét nghiệm máu lúc đói làm trước, siêu âm bụng làm trước xét nghiệm nước tiểu).
- **Dự đoán thời gian đến lượt:** ở từng phòng, tính theo số người phía trước × thời gian thực hiện trung bình của dịch vụ đó, cập nhật theo thời gian thực.
- **Thông báo và dẫn đường:** báo khi sắp đến lượt và chỉ vị trí phòng trên sơ đồ khu khám.

## 4. Cách hoạt động

1. Bác sĩ khám lâm sàng và chỉ định các dịch vụ cận lâm sàng (trong demo, phiếu chỉ định được lấy từ hệ thống HIS mô phỏng).
2. Bệnh nhân mở ứng dụng trên điện thoại, nhập hoặc quét mã phiếu chỉ định, rồi nhận số thứ tự ở tất cả các phòng liên quan.
3. Hệ thống đề xuất phòng nên đến trước, hiển thị thời gian chờ dự kiến ở từng phòng và chỉ đường tới phòng.
4. Khi bệnh nhân đang ở phòng này mà phòng khác gọi tới lượt, bệnh nhân được giữ chỗ và gọi lại ngay khi xong phòng hiện tại.
5. Kỹ thuật viên gọi số và ghi nhận hoàn tất; hệ thống cập nhật lộ trình cho đến khi bệnh nhân làm xong mọi dịch vụ.

```mermaid
flowchart TD
    A["Bác sĩ chỉ định dịch vụ cận lâm sàng"] --> B["Bệnh nhân nhập / quét mã phiếu chỉ định"]
    B --> C["Hệ thống lấy danh sách dịch vụ (HIS mô phỏng)"]
    C --> D["Bốc số cho từng dịch vụ, phiếu ghi kèm phòng"]
    D --> E["Hiển thị lộ trình + thời gian chờ dự kiến từng phòng"]
    E --> F["Sắp đến lượt ở phòng X: thông báo + chỉ đường"]
    F --> G{"Bệnh nhân đang ở phòng khác,<br/>hoặc chưa đủ điều kiện thứ tự?"}
    G -- Có --> H["Giữ chỗ, phòng X gọi người kế tiếp.<br/>Gọi lại bệnh nhân ngay khi sẵn sàng"]
    H --> F
    G -- Không --> I["Bệnh nhân vào phòng X, kỹ thuật viên ghi nhận hoàn tất"]
    I --> J{"Còn dịch vụ chưa làm?"}
    J -- Còn --> E
    J -- Hết --> K["Hoàn tất cận lâm sàng, quay lại bác sĩ"]

    classDef gia_lap stroke:#c0392b,stroke-width:2px
    class A,C,D gia_lap
```

> *Ô viền đỏ: giả lập trong demo vì không có HIS và hệ thống bốc số thật.*

> *Sơ đồ luồng chi tiết: xem tài liệu "Luồng nghiệp vụ và quy tắc phân luồng".*

## 5. Điểm khác biệt

So với máy bốc số từng phòng và các ứng dụng đặt lịch khám hiện có:

- **Tối ưu lộ trình qua nhiều phòng**, thay vì chỉ cấp một số thứ tự cho từng phòng riêng lẻ.
- **Tôn trọng ràng buộc y khoa về thứ tự** giữa các dịch vụ, giúp tránh việc phải làm lại.
- **Xếp hàng động theo thời gian thực** thay vì đặt khung giờ cố định: thời gian chờ được tính lại liên tục theo tình hình thực tế ở từng phòng.

So với các phương pháp hỗ trợ hiện tại:


| Phương pháp hiện tại                | Hạn chế                                                                                                                                                                                                                  | SmartWait                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Bản đồ giấy, biển chỉ dẫn           | Tĩnh, chỉ cho biết vị trí phòng mà không cho biết phòng nào đông, nên đi đâu trước. Khó dùng với người lớn tuổi và người lần đầu đến viện, trong khi khoảng 75% bệnh nhân Bệnh viện Ung bướu TP.HCM đến từ tỉnh khác [3] | Chỉ đường tới đúng phòng cần đến tiếp theo, trên điện thoại của bệnh nhân                            |
| Hộ lý, nhân viên dẫn đường          | Mỗi lần chỉ giúp được một người, không theo kịp hàng nghìn lượt khám mỗi ngày. Hướng dẫn dựa vào kinh nghiệm cá nhân, không biết tình hình hàng chờ lúc đó. Tốn nhân lực vốn đang thiếu                                  | Tự động hướng dẫn mọi bệnh nhân cùng lúc. Nhân viên chỉ cần hỗ trợ những người không dùng điện thoại |
| Màn hình TV gọi số ở sảnh từng khoa | Chỉ hiện số đang gọi, không cho biết còn bao lâu. Bệnh nhân phải đứng trong tầm nhìn nên không dám rời đi. Người giữ số ở nhiều khoa, nhiều tầng không thể theo dõi các màn hình cùng lúc                                | Theo dõi mọi hàng chờ trên một màn hình, có thời gian chờ dự kiến và thông báo khi sắp đến lượt      |


So với cách ước tính thời gian chờ hiện nay:


| Cách hiện tại                                | Thời gian dự kiến                                                                                                           | SmartWait                                                                                        |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Phiếu in từ máy lấy số                       | Chỉ ghi số thứ tự, phòng và số người phía trước. Bệnh nhân phải tự đoán thời gian chờ, và con số chỉ đúng tại lúc in        | Quy đổi ra phút chờ dự kiến theo loại dịch vụ, cập nhật liên tục                                 |
| Ứng dụng đặt lịch khám (Medpro, UMC Care...) | Ghi giờ khám dự kiến theo khung giờ chọn khi đặt lịch [5] [6]. Giờ này cố định từ lúc đặt, và chỉ áp dụng cho khám lâm sàng | Áp dụng cho từng phòng cận lâm sàng sau khám lâm sàng, là khâu các ứng dụng hiện có chưa phủ tới |


Thời gian dự kiến của SmartWait được tính lại theo thời gian thực bằng công thức: số người phía trước × thời gian thực hiện trung bình của dịch vụ. Khi một phòng làm chậm, có người bỏ lượt hoặc có ca ưu tiên, con số được cập nhật và báo ngay cho bệnh nhân.

Điểm chung của các phương pháp trên: thông tin nằm rải rác tại chỗ, và bệnh nhân phải tự ghép chúng lại. SmartWait gom thông tin về một nơi và tính sẵn bước tiếp theo cho bệnh nhân.

## 6. Công nghệ dự kiến


| Thành phần              | Công nghệ                                                 |
| ----------------------- | --------------------------------------------------------- |
| Frontend                | React + Vite, dạng web app cài được trên điện thoại (PWA) |
| Backend / Cơ sở dữ liệu | Node + Fastify (TypeScript), SQLite                       |
| Cập nhật thời gian thực | Server-Sent Events, thông báo đẩy qua Web Push            |
| Dữ liệu chỉ định        | HIS mô phỏng (dữ liệu mẫu), có thể thay bằng API HIS thật |
| Triển khai              | Render, dự phòng Cloudflare Tunnel                        |


## 7. Phạm vi và hướng phát triển

### Phạm vi

- Bốc số tất cả phòng từ một mã phiếu chỉ định
- Xếp lộ trình theo thời gian chờ + ràng buộc thứ tự
- Dự đoán thời gian chờ, thông báo sắp đến lượt
- Chỉ đường bằng sơ đồ tĩnh
- Màn hình gọi số cho kỹ thuật viên

### Hướng phát triển

- Tích hợp HIS thật của bệnh viện
- Thanh toán viện phí / BHYT trong ứng dụng
- Theo dõi và nhận kết quả cận lâm sàng
- Định vị và dẫn đường trong nhà
- Dự đoán thời gian chờ bằng dữ liệu lịch sử

## 8. Kết quả kỳ vọng

- **Mục tiêu:** rút ngắn tổng thời gian bệnh nhân hoàn thành các dịch vụ cận lâm sàng và giảm tình trạng dồn ứ ở một số phòng.
- **Cách kiểm chứng:** chạy mô phỏng cùng một tập bệnh nhân với hai cách, (a) bệnh nhân tự chọn thứ tự và (b) theo lộ trình của SmartWait, rồi so sánh tổng thời gian chờ. Đây là mục tiêu cần kiểm chứng, chưa phải kết quả đã đo được.

## 9. Tài liệu tham khảo

1. [CafeBiz, 05/12/2025 – Năm 2025, Viện Ung bướu TP HCM tiếp nhận 1,08 triệu lượt khám](https://cafebiz.vn/nam-2025-vien-ung-buou-tp-hcm-tiep-nhan-108-trieu-luot-kham-tang-hon-200000-luot-so-voi-nam-2024-176251205150712825.chn)
2. [Tuổi Trẻ, 16/09/2026 – Hàng dài người chờ khám tại nhiều bệnh viện TP.HCM, Chợ Rẫy phá kỷ lục](https://tuoitre.vn/hang-dai-nguoi-cho-kham-tai-nhieu-benh-vien-tphcm-benh-vien-cho-ray-pha-ky-luc-lich-su-100260916165036137.htm)
3. [VnExpress, 15/07/2026 – Bệnh viện Ung bướu TP HCM quá tải, 1.000 người chờ mổ](https://vnexpress.net/benh-vien-ung-buou-tp-hcm-qua-tai-1-000-nguoi-cho-mo-5097714.html)
4. [VietNamNet, 16/09/2026 – Số lượt khám tăng kỷ lục, hai bệnh viện lớn nhất TPHCM vận hành như thế nào?](https://vietnamnet.vn/cham-moc-luot-kham-ky-luc-hai-benh-vien-lon-nhat-tphcm-van-hanh-the-nao-2555089.html)
5. [Medpro, 23/11/2025 – Đặt lịch khám online lấy số thứ tự trên ứng dụng Medpro](https://medpro.vn/tin-tuc/dat-lich-kham-lay-so-thu-tu-tren-medpro)
6. [Bệnh viện Đại học Y Dược TP.HCM – Ứng dụng UMC Care](https://bvdaihoc.com.vn/ung-dung-umc-care)

