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

`server/store.ts` mới làm phần rút gọn:

```ts
waitMinutes = peopleAhead * avgMinutes
```

| Phần | Trạng thái | Hệ quả nếu thiếu |
|---|---|---|
| `nguoi_truoc × t_tb` | ✅ có | |
| `con_lai` | ❌ chưa | Ước tính **ngắn hơn thực tế**, nhiều nhất là một lượt |
| Bận ở phòng khác, thời gian đi bộ | ❌ chưa | Ước tính ngắn hơn khi bệnh nhân đang bận |
| Giờ dự kiến hoàn tất | ❌ chưa | `estimatedFinishAt` trả `null` |
| `t_tb` theo dữ liệu thật | ❌ chưa | Sai khi thực tế lệch số giả định |

Ba dòng đầu là việc T01 và T04 trong tài liệu phân công.

## 6. Vì sao sai vài phút vẫn chấp nhận được

- Thứ cần đúng là **thứ tự nên đi phòng nào trước**, không phải con số phút. Chênh vài phút không đổi quyết định đó.
- Ước tính **ngắn hơn thực tế an toàn hơn** ước tính dài: bệnh nhân tới sớm thì chỉ chờ thêm, còn tới muộn thì mất lượt.
- Nguồn sai số lớn nhất là `t_tb`, không phải công thức. Sửa `t_tb` bằng dữ liệu thật đáng giá hơn làm công thức phức tạp hơn.
