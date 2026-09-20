# SmartWait – Cơ chế vắng mặt

> Mô tả cách hệ thống xử lý khi gọi số mà bệnh nhân không có mặt. Đây là quy tắc R7 trong tài liệu luồng nghiệp vụ, viết lại đầy đủ cho người không đọc code.

## 1. Vấn đề

Phòng gọi số 15, không ai bước vào. Kỹ thuật viên chờ vài chục giây rồi phải quyết định: chờ tiếp hay gọi người kế tiếp.

Hai cách xử lý thường thấy ở bệnh viện đều có giá:

- **Huỷ luôn lượt.** Bệnh nhân phải bốc số lại từ đầu, xuống cuối hàng, có khi mất cả buổi. Quá nặng cho một lần đi vệ sinh.
- **Chờ tới khi họ quay lại.** Máy đứng im, cả hàng phía sau chờ theo.

SmartWait chọn ở giữa: **lùi lại vài lượt, không mất lượt.**

## 2. Diễn biến

1. Kỹ thuật viên bấm **"Vắng mặt"**. Chỉ bấm được khi đang có người được gọi.
2. Lượt của bệnh nhân **quay lại hàng chờ**, xếp sau 3 người kế tiếp.
3. Phòng gọi người tiếp theo ngay, máy không phải chờ.
4. Bệnh nhân nhận thông báo trên điện thoại: _"Bạn đã lỡ lượt ở [phòng], đã được xếp lại hàng"_, kèm số thứ tự mới.
5. Vắng lần thứ **ba** ở cùng một phòng: lượt đó bị huỷ.

Số thứ tự in trên phiếu **không đổi** sau khi lùi hàng. Chỉ vị trí trong hàng đổi, để bệnh nhân không hoang mang vì con số trên giấy khác với con số trên màn hình.

Lượt bị huỷ chỉ là **một dịch vụ**. Các dịch vụ khác trong cùng phiếu chỉ định vẫn giữ nguyên số và vị trí.

## 3. Những gì không tính là vắng mặt

Bệnh nhân đang làm dịch vụ ở phòng khác thì **không bao giờ** bị báo vắng. Hệ thống biết họ đang bận, nên khi tới lượt sẽ tự giữ chỗ và gọi người kế tiếp — việc này xảy ra trước, kỹ thuật viên không kịp bấm gì.

Nút "Vắng mặt" chỉ dành cho người thật sự không có mặt.

## 4. Lùi sau "3 người kế tiếp" nghĩa là gì

Đếm 3 người **đang sẵn sàng**, tức đang đứng chờ và không bận ở phòng nào khác.

Lý do không đếm đầu người: những người đang bận ở phòng khác đằng nào cũng bị bỏ qua khi gọi. Tính cả họ thì hoá ra chẳng lùi được bao nhiêu, người vắng mặt lại được gọi gần như ngay lập tức.

Hàng chờ có ít hơn 3 người sẵn sàng thì lượt đó xuống cuối hàng.

## 5. Hai con số 3, và rủi ro của chúng

| Tham số                 | Giá trị | Ý nghĩa                     |
| ----------------------- | ------- | --------------------------- |
| Số người chèn xuống sau | 3       | Lùi bao xa mỗi lần vắng     |
| Số lần vắng tối đa      | 3       | Vắng đủ số này thì huỷ lượt |

Cả hai là **giả định**, chưa hỏi bệnh viện.

Rủi ro đã thấy: "lùi 3 lượt" quy ra thời gian rất khác nhau tuỳ phòng, vì mỗi dịch vụ có thời gian thực hiện khác nhau.

| Phòng          | Một lượt mất | Lùi 3 lượt là mất |
| -------------- | ------------ | ----------------- |
| X-quang        | 4 phút       | 12 phút           |
| Xét nghiệm máu | 5 phút       | 15 phút           |
| Siêu âm        | 10 phút      | 30 phút           |
| Chụp MRI       | 30 phút      | 90 phút           |
| Chụp PET-CT    | 45 phút      | 135 phút          |

Cùng một lần đi vệ sinh, ở X-quang mất 12 phút, ở MRI mất một tiếng rưỡi. Nếu ý định là "cho họ đủ thời gian quay lại" thì đơn vị đúng phải là **phút**, không phải số người.

Chưa đổi vì kịch bản demo chỉ chạy quanh X-quang, xét nghiệm máu và siêu âm — vùng 12 đến 30 phút, chênh lệch không lộ ra. Cần đổi trước khi chạy thử ở bệnh viện thật, nơi có MRI và PET-CT.

## 6. Hiện trạng

Đã chạy được: nút "Vắng mặt" trên màn hình kỹ thuật viên, lùi hàng, huỷ sau 3 lần, thông báo đẩy về điện thoại bệnh nhân.

Chưa có: hộp xác nhận trước khi bấm. Bấm nhầm là bệnh nhân tụt 3 chỗ, và nhầm lần thứ ba là huỷ lượt của họ. Bỏ qua vì yêu cầu F10 đòi thao tác "một chạm" để phục vụ nhanh — đổi được nếu nhóm thấy an toàn quan trọng hơn tốc độ.
