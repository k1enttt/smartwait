# SmartWait – Công thức thời gian chờ

> Đây là nơi duy nhất mô tả cách tính. Các tài liệu khác dẫn về đây. Quy tắc R4 (thời gian chờ) và R9 (giờ hoàn tất) trong tài liệu luồng nghiệp vụ chính là hai công thức ở mục 2 và 3.

## 1. Ý tưởng

Phòng phục vụ lần lượt theo số thứ tự. Vậy bạn phải chờ đúng bằng thời gian phòng phục vụ xong những người đứng trước bạn.

```
thời gian chờ = số người phía trước × thời gian trung bình mỗi người
```

Ví dụ: phòng X-quang, trước bạn 3 người, mỗi ca 4 phút → chờ khoảng 12 phút.

## 2. Công thức đầy đủ cho một lượt

| Ký hiệu | Nghĩa |
|---|---|
| `t_tb` | Thời gian trung bình một lượt của dịch vụ đó (xem mục 4) |
| `nguoi_truoc` | Số lượt đang chờ hoặc đang giữ chỗ ở cùng phòng, có số nhỏ hơn bạn |
| `con_lai` | Thời gian còn lại của người **đang ở trong phòng** |
| `di_chuyen` | Thời gian đi bộ giữa hai phòng: `2 + số tầng chênh lệch` (phút) |

```
con_lai      = max(0, t_tb − số phút người trong phòng đã làm)    (0 nếu phòng trống)
T_cho        = con_lai + nguoi_truoc × t_tb
```

Nếu bạn **đang làm dịch vụ ở phòng khác**, bạn không thể có mặt sớm hơn lúc xong phòng đó cộng thời gian đi bộ:

```
T_cho = max(T_cho, thời gian còn lại ở phòng hiện tại + di_chuyen)
```

```mermaid
flowchart TD
    A["Lượt ở phòng X"] --> B["nguoi_truoc × t_tb"]
    B --> C["+ con_lai của người đang trong phòng X"]
    C --> D{"Bạn đang làm ở phòng khác?"}
    D -- Không --> F["T_cho"]
    D -- Có --> E["Lấy số lớn hơn giữa:<br/>T_cho và (thời gian còn lại + đi bộ)"]
    E --> F
```

`T_cho` được tính lại mỗi khi hàng chờ đổi: gọi số, hoàn tất, vắng mặt, có người mới bốc số.

### Ví dụ

**Đề bài.** Bây giờ là 8:46. Bạn được chỉ định ba dịch vụ: xét nghiệm máu, siêu âm bụng và X-quang.

- Bạn chọn đi lấy máu trước. Lúc 8:44 kỹ thuật viên gọi bạn vào phòng lấy máu ở tầng 2, bạn vẫn đang trong phòng. Một lượt lấy máu trung bình 5 phút.
- Phòng X-quang ở tầng 1: không ai đang chờ, trong phòng có một người đã vào được 1 phút. Một lượt X-quang trung bình 4 phút.
- Phòng siêu âm ở tầng 3: có một người chờ trước bạn, trong phòng có một người đã vào được 6 phút. Một lượt siêu âm trung bình 10 phút.

Hỏi app hiển thị bạn còn chờ bao lâu ở hai phòng chưa làm, và nên đi phòng nào trước.

**Dữ kiện suy ra từ đề bài.**

| Câu trong đề bài | Ký hiệu | Giá trị |
|---|---|---|
| Bạn vẫn đang trong phòng lấy máu | Nhánh "Bạn đang làm ở phòng khác?" | Có |
| Lấy máu 5 phút, được gọi lúc 8:44, bây giờ 8:46 | Thời gian còn lại ở phòng hiện tại | 5 − 2 = 3 phút |
| Phòng X-quang không ai đang chờ | `nguoi_truoc` (X-quang) | 0 |
| Người trong phòng X-quang đã vào 1 phút, một lượt 4 phút | `con_lai` (X-quang) | 4 − 1 = 3 phút |
| Phòng siêu âm có một người chờ trước bạn | `nguoi_truoc` (siêu âm) | 1 |
| Người trong phòng siêu âm đã vào 6 phút, một lượt 10 phút | `con_lai` (siêu âm) | 10 − 6 = 4 phút |
| Bạn ở tầng 2, phòng X-quang ở tầng 1 | `di_chuyen` (X-quang) | 2 + 1 = 3 phút |
| Bạn ở tầng 2, phòng siêu âm ở tầng 3 | `di_chuyen` (siêu âm) | 2 + 1 = 3 phút |

**Bước 1. Hàng chờ mỗi phòng.** `T_cho = con_lai + nguoi_truoc × t_tb`

| Phòng | `con_lai` | `nguoi_truoc × t_tb` | `T_cho` |
|---|---|---|---|
| X-quang | 3 | 0 × 4 = 0 | 3 phút |
| Siêu âm | 4 | 1 × 10 = 10 | 14 phút |

**Bước 2. Bạn đang bận, thêm ràng buộc có mặt.** Sớm nhất có mặt = thời gian còn lại ở phòng hiện tại + `di_chuyen`.

| Phòng | Sớm nhất có mặt | Lấy số lớn hơn | `T_cho` |
|---|---|---|---|
| X-quang | 3 + 3 = 6 | max(3, 6) | **6 phút** |
| Siêu âm | 3 + 3 = 6 | max(14, 6) | **14 phút** |

**Kết quả.** App hiển thị X-quang 6 phút, siêu âm 14 phút, và đề xuất đi X-quang ngay khi lấy máu xong.

Bước 2 chỉ ăn thua với X-quang: hàng chờ bên đó rảnh trước khi bạn tới nơi được. Bỏ bước này, X-quang hiện 3 phút — bạn còn đang nằm lấy máu mà app báo sắp tới lượt. Bỏ thêm `con_lai`, đúng như code hiện tại (mục 5), thì hiện 0 phút.

## 3. Giờ dự kiến hoàn tất cả hành trình

Mô phỏng bạn đi lần lượt từng phòng theo thứ tự được đề xuất (R6). Mỗi bước, bạn bắt đầu ở thời điểm **muộn hơn** giữa hai mốc: lúc bạn đi bộ tới nơi, và lúc hàng chờ tới lượt bạn.

```
con_tro = bây giờ
cho từng lượt theo thứ tự đề xuất:
    bat_dau = max(con_tro + di_chuyen, bây giờ + T_cho)
    con_tro = bat_dau + t_tb
gio_hoan_tat = con_tro
```

```mermaid
flowchart LR
    A["Bây giờ"] --> B["Lượt 1:<br/>đợi tới lượt, làm xong"]
    B --> C["Đi bộ sang phòng kế"]
    C --> D["Lượt 2:<br/>đợi tới lượt, làm xong"]
    D --> E["..."]
    E --> F["Giờ hoàn tất"]
```

Đây là ước tính: mô phỏng không lường được hàng chờ thay đổi trong lúc bạn đang đi.

## 4. `t_tb` lấy từ đâu

**Hiện tại:** số cố định cho từng dịch vụ trong `mock/hospital-map.json`, ví dụ X-quang 4 phút, siêu âm 10 phút, MRI 30 phút. Đây là **số giả định**, cần xin số thật từ bệnh viện hoặc tự bấm giờ khi khảo sát.

Nó là **thời gian chiếm phòng của một lượt**, tính cả lúc bệnh nhân vào ra và nhân viên nhập liệu, không chỉ thời gian máy chạy.

**Về sau, tính từ dữ liệu đã chạy:**

```
t_tb(phòng) = trung vị của 20 lượt gần nhất tại phòng đó
một lượt = finished_at − called_at
```

| Lựa chọn | Lý do |
|---|---|
| Trung vị, không phải trung bình cộng | Một ca khó 40 phút sẽ kéo lệch trung bình cộng |
| Theo từng phòng | Hai phòng siêu âm chênh nhau vì máy và người khác nhau. Phòng chưa đủ 20 lượt thì dùng số của dịch vụ |
| 20 lượt gần nhất | Bám theo nhịp hiện tại: kíp chiều chậm hơn kíp sáng thì con số tự điều chỉnh |
| Bỏ lượt dài quá 3 lần | Thường là quên bấm "Hoàn tất", không phải ca khó |

Việc này thuộc mức "phát triển sau". Điều kiện để làm được: server phải ghi `finished_at`, hiện chưa ghi.

## 5. Code đang làm tới đâu

`core/rules.ts` giữ công thức, `server/store.ts` gom số liệu rồi gọi vào (`waitMinutes`, `recommendOrder`, `schedule`).

| Phần | Trạng thái | Ghi chú |
|---|---|---|
| `nguoi_truoc × t_tb` | ✅ có | |
| `con_lai` | ✅ có | Đo từ `calledAt` của lượt đang trong phòng |
| Bận ở phòng khác, thời gian đi bộ | ✅ có | `travelMinutes` lấy từ `mock/hospital-map.json` |
| Giờ dự kiến hoàn tất | ✅ có | `estimatedFinishAt`, `estimatedStartAt`, `estimatedEndAt` |
| `t_tb` theo dữ liệu thật | ❌ chưa | Sai khi thực tế lệch số giả định. Cần ghi `finished_at` trước |

Chỗ còn ước lượng: bệnh nhân không bận phòng nào thì coi như đang đứng ở sảnh tầng 1, vì hệ thống không biết họ ở đâu.

## 6. Vì sao sai vài phút vẫn chấp nhận được

- Thứ cần đúng là **thứ tự nên đi phòng nào trước**, không phải con số phút. Chênh vài phút không đổi quyết định đó.
- Ước tính **ngắn hơn thực tế an toàn hơn** ước tính dài: bệnh nhân tới sớm thì chỉ chờ thêm, còn tới muộn thì mất lượt.
- Nguồn sai số lớn nhất là `t_tb`, không phải công thức. Sửa `t_tb` bằng dữ liệu thật đáng giá hơn làm công thức phức tạp hơn.
