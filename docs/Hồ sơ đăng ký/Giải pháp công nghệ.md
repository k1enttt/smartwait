# SmartWait – Giải pháp công nghệ

> Mục "Giải pháp công nghệ" trong form đăng ký RE:ACT. Mỗi mục dưới đây ứng với một ô của form, câu hỏi của form ghi ở đầu mục. Số liệu lấy từ Tóm tắt ý tưởng (mục 9, tài liệu tham khảo), trạng thái tính năng lấy theo Phạm vi MVP, ngày 21/09/2026.

## 1. Xác định vấn đề

> _Khoảng 250 từ. Giải pháp mong muốn giải quyết (các) vấn đề cụ thể nào, nguyên nhân của vấn đề là gì, và (các) cộng đồng nào đang chịu ảnh hưởng?_

Bệnh viện tuyến cuối ở TP.HCM đang quá tải. Năm 2025, Bệnh viện Ung bướu TP.HCM tiếp nhận hơn 1,08 triệu lượt khám, tăng 22%, tức 4.500–5.000 lượt mỗi ngày. Ngày 07/09/2026, Bệnh viện Chợ Rẫy lập kỷ lục gần 10.000 lượt trong một ngày.

Điểm nghẽn nằm ở khâu sau khám lâm sàng. Bệnh nhân thường được chỉ định nhiều dịch vụ cận lâm sàng cùng lúc (xét nghiệm máu, siêu âm, X-quang), mỗi dịch vụ ở một phòng, có khi khác tầng. Họ phải tự bốc số từng phòng, tự đoán đi phòng nào trước và tự tìm đường. Hệ quả là chờ lâu ở phòng đông trong khi phòng khác vắng, lỡ lượt vì đang ở phòng khác đúng lúc được gọi, hoặc làm sai thứ tự y khoa nên phải làm lại.

Nguyên nhân là mỗi phòng quản lý hàng chờ riêng. Máy bốc số, màn hình gọi số và biển chỉ dẫn chỉ cho biết tình hình từng phòng; không công cụ nào nhìn thấy cả hành trình của một bệnh nhân. Bệnh viện đã số hoá khâu đặt lịch khám, nhưng khâu cận lâm sàng vẫn do bệnh nhân tự xoay xở.

Chịu ảnh hưởng nặng nhất là người cao tuổi, người bệnh nặng và người từ tỉnh xa lần đầu đến viện: khoảng 75% bệnh nhân Bệnh viện Ung bướu TP.HCM đến từ tỉnh khác. Họ khó tìm đường và dễ lỡ lượt nhất, mỗi giờ chờ thêm là thêm chi phí ăn ở và ngày công của cả người nhà. Bác sĩ, nhân viên cũng chịu áp lực khi gọi số không thấy người và phải trả lời các câu hỏi đường lặp đi lặp lại.

## 2. Mô tả giải pháp

> _Khoảng 150 từ. Giải pháp giải quyết vấn đề đã nêu như thế nào và công nghệ nào đã được sử dụng trong giải pháp?_

SmartWait là ứng dụng web điều phối bệnh nhân qua các phòng cận lâm sàng. Nhập mã phiếu chỉ định một lần, bệnh nhân có số thứ tự ở mọi phòng và chờ song song ở tất cả. Hệ thống gợi ý phòng nên đến tiếp theo theo thời gian chờ và thứ tự y khoa, báo qua điện thoại khi sắp đến lượt và chỉ đường tới phòng. Đang bận ở phòng khác khi tới lượt thì được giữ chỗ, không mất lượt. Bác sĩ gọi số bằng một chạm, hệ thống tự bỏ qua người chưa sẵn sàng.

Ứng dụng chạy trên trình duyệt, không cần cài đặt hay tài khoản; người nhà mở cùng link để theo dõi hộ. Công nghệ: TypeScript, React (web app cài được lên màn hình chính), Node.js, Server-Sent Events cho cập nhật thời gian thực, Web Push cho thông báo, Firebase cho đăng nhập nhân viên.

## 3. Kết quả kỳ vọng và đã đạt được

> _Tác động môi trường/xã hội mà giải pháp kỳ vọng sẽ tạo ra và cách thức đo lường tác động. Ví dụ: số người dùng/khách hàng, doanh thu, các mối quan hệ đối tác hiện có, các giải thưởng đã đạt được…_

### Đã đạt được

- **Nguyên mẫu chạy được**, công khai tại https://smartwait-a4km.onrender.com (nhập mã `CD-0001` để thử). Đã chạy: bốc số mọi phòng từ một mã phiếu, gợi ý phòng tiếp theo, thời gian chờ dự kiến, ràng buộc thứ tự y khoa, giữ chỗ, thông báo đẩy, sơ đồ tầng và chỉ đường, màn hình gọi số và form chỉ định cho bác sĩ.
- Nguyên mẫu dùng dữ liệu giả lập (12 tầng, 40 phòng, 13 loại dịch vụ). Lõi điều phối có 42 test tự động.
- Chưa có người dùng thật, doanh thu, đối tác hay giải thưởng. Đó là mục tiêu của giai đoạn Living Lab.

### Tác động kỳ vọng

Mục tiêu đo tại khu cận lâm sàng thử nghiệm, so với số liệu nền đo trong tháng đầu Living Lab, trước khi dùng SmartWait.

- **Giảm 20–30% số bệnh nhân phải ngồi chờ ở sảnh cận lâm sàng cùng một lúc**, vì bệnh nhân biết trước giờ đến lượt và được báo qua điện thoại nên có thể rời khu chờ. Việc này giúp bệnh viện bớt chen chúc ở sảnh, và giúp bệnh nhân ung bướu, vốn dễ nhiễm bệnh, bớt phải ngồi lâu giữa đám đông.
- **Giảm 30% độ chênh thời gian chờ giữa các phòng làm cùng một dịch vụ**, giúp bệnh viện phục vụ được nhiều lượt hơn với cùng số phòng thay vì để phòng đông phòng vắng.
- **Ít nhất 30% người dùng là người từ 60 tuổi trở lên hoặc từ tỉnh khác, và nhóm này chấm hài lòng từ 4/5 trở lên**. Chỉ số này cho biết người cao tuổi và người lần đầu đến viện tự đi hết hành trình được, không bị bỏ lại khi dịch vụ y tế số hoá.
- **Giảm 30% số lần nhân viên phải trả lời câu hỏi đường, hỏi thứ tự**, giúp bác sĩ, điều dưỡng, hộ lý có thêm thời gian cho người thực sự cần giúp.

Các con số trên là mục tiêu đề xuất. Nhóm sẽ chốt lại sau khi có số liệu nền và kết quả mô phỏng.

### Cách đo lường

Số liệu trước khi dùng SmartWait lấy từ hệ thống bốc số của bệnh viện hoặc ghi nhận thủ công; số liệu sau lấy từ nhật ký của SmartWait và khảo sát.

- **Số người ngồi chờ ở sảnh cận lâm sàng:** đếm số người trong khu chờ vào các khung giờ cố định (9h, 10h, 14h), cùng các ngày trong tuần ở hai giai đoạn.
- **Độ chênh thời gian chờ giữa các phòng cùng dịch vụ:** lấy từ nhật ký hàng chờ theo giờ.
- **Tỷ lệ người dùng từ 60 tuổi trở lên hoặc từ tỉnh khác, và mức hài lòng:** khảo sát ngắn cuối lượt, thang 5 mức.
- **Số câu hỏi đường, hỏi thứ tự nhân viên phải trả lời:** nhân viên quầy hướng dẫn đánh dấu trong một số ngày mẫu ở hai giai đoạn.

Trước khi thử với người thật, nhóm sẽ chạy mô phỏng cùng một tập bệnh nhân theo hai cách, bệnh nhân tự chọn thứ tự và theo lộ trình SmartWait, để ước tính trước mức giảm độ chênh thời gian chờ giữa các phòng.
