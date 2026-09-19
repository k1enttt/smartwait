# SmartWait – Luồng nghiệp vụ và quy tắc phân luồng

> Tài liệu gốc: "SmartWait - Tóm tắt ý tưởng", "SmartWait - Phạm vi MVP". ID tính năng (F01...) theo tài liệu Phạm vi MVP. Mã dịch vụ và mã phòng theo `mock/so-do-benh-vien.json`.

## 1. Thuật ngữ

| Thuật ngữ | Nghĩa |
|---|---|
| Phiếu chỉ định | Danh sách dịch vụ cận lâm sàng bác sĩ chỉ định cho một bệnh nhân, lấy từ HIS (giả lập) |
| Dịch vụ | Một loại cận lâm sàng, ví dụ `XN_MAU`, `SA_BUNG`, `XQ` |
| Lượt | Một số thứ tự của một dịch vụ, gắn với một phòng. Một phiếu chỉ định có nhiều lượt |
| Hành trình | Tất cả các lượt của một phiếu chỉ định |
| Hàng chờ | Các lượt chưa hoàn tất của một phòng, xếp theo thứ tự gọi |
| t_tb | Thời gian thực hiện trung bình của một dịch vụ (phút) |

## 2. Luồng tổng thể

```mermaid
flowchart TD
    A["Bác sĩ chỉ định dịch vụ cận lâm sàng"] --> B["Bệnh nhân nhập / quét mã phiếu chỉ định"]
    B --> C["SmartWait lấy danh sách dịch vụ từ HIS"]
    C --> D["Hệ thống bốc số cấp số và gán phòng cho từng dịch vụ"]
    D --> E["Hiển thị hành trình: thời gian chờ, phòng nên đi tiếp, giờ dự kiến hoàn tất"]
    E --> F["Sắp đến lượt ở phòng X: thông báo đẩy + chỉ đường"]
    F --> G{"Tới lượt: bệnh nhân sẵn sàng? (R1)"}
    G -- Không --> H["Giữ chỗ, phòng X gọi người kế tiếp (R3)"]
    H -- "Bệnh nhân sẵn sàng trở lại" --> F
    G -- Có --> I["Được gọi vào phòng X"]
    I --> V{"Có mặt?"}
    V -- "Không" --> W["Vắng mặt: lùi lượt hoặc huỷ (R7)"]
    W --> F
    V -- "Có" --> J["Thực hiện, kỹ thuật viên bấm hoàn tất"]
    J --> K{"Còn lượt chưa hoàn tất?"}
    K -- Còn --> E
    K -- Hết --> L["Hoàn tất cận lâm sàng, quay lại bác sĩ"]

    classDef gia_lap stroke:#c0392b,stroke-width:2px
    class A,C,D gia_lap
```

> *Ô viền đỏ: giả lập trong demo.*

## 3. Vòng đời một lượt

```mermaid
stateDiagram-v2
    [*] --> CHO: Bốc số
    CHO --> GIU_CHO: Tới lượt nhưng chưa sẵn sàng
    GIU_CHO --> DUOC_GOI: Sẵn sàng, được gọi ưu tiên
    CHO --> DUOC_GOI: Gọi tiếp
    DUOC_GOI --> DANG_THUC_HIEN: Bệnh nhân vào phòng
    DUOC_GOI --> VANG_MAT: Kỹ thuật viên báo vắng
    VANG_MAT --> CHO: Xếp lại hàng
    VANG_MAT --> HUY: Vắng quá số lần cho phép
    DANG_THUC_HIEN --> HOAN_TAT: Kỹ thuật viên bấm hoàn tất
    HOAN_TAT --> [*]
    HUY --> [*]
```

| Trạng thái | Nghĩa | Bệnh nhân thấy |
|---|---|---|
| `CHO` | Đang trong hàng, chưa tới lượt | Số người phía trước, thời gian chờ dự kiến |
| `GIU_CHO` | Đã tới lượt nhưng bệnh nhân chưa sẵn sàng, được giữ quyền ưu tiên | "Đã giữ chỗ, bạn sẽ được gọi ngay khi xong phòng hiện tại" |
| `DUOC_GOI` | Được gọi, chờ bệnh nhân vào phòng | "Mời vào phòng X" + chỉ đường |
| `DANG_THUC_HIEN` | Đang thực hiện dịch vụ | "Đang thực hiện" |
| `VANG_MAT` | Được gọi nhưng không có mặt | "Bạn đã lỡ lượt, đã được xếp lại hàng" |
| `HOAN_TAT` | Xong dịch vụ | Đánh dấu hoàn tất |
| `HUY` | Bị huỷ do vắng quá số lần | "Lượt đã bị huỷ, vui lòng liên hệ quầy hướng dẫn" |

Bước `DUOC_GOI` → `DANG_THUC_HIEN`: trong MVP, kỹ thuật viên bấm "Gọi tiếp" rồi bấm "Hoàn tất", chưa có nút riêng xác nhận bệnh nhân đã vào phòng. Lượt được coi là `DANG_THUC_HIEN` ngay khi được gọi, trừ khi kỹ thuật viên bấm "Vắng mặt".

## 4. Quy tắc

### R1. Bệnh nhân sẵn sàng cho một lượt

Một lượt ở phòng X là **sẵn sàng** khi đủ cả 2 điều kiện:

1. Bệnh nhân không có lượt nào khác đang ở trạng thái `DUOC_GOI` hoặc `DANG_THUC_HIEN`.
2. Mọi dịch vụ phải làm trước dịch vụ này (R5) đã `HOAN_TAT`.

### R2. Một bệnh nhân chỉ ở một phòng tại một thời điểm

Nếu hai phòng cùng gọi một bệnh nhân gần như đồng thời, phòng ghi nhận trước thắng; phòng còn lại thấy bệnh nhân không sẵn sàng và chuyển lượt sang `GIU_CHO`. Backend phải kiểm tra R1 và cập nhật trạng thái trong cùng một giao dịch (transaction) để không xảy ra việc một bệnh nhân bị gọi ở hai phòng.

### R3. Thứ tự gọi trong một phòng (nút "Gọi tiếp", F10)

Khi kỹ thuật viên bấm "Gọi tiếp", hệ thống xét các lượt `CHO` và `GIU_CHO` của phòng theo thứ tự:

1. Lượt `GIU_CHO` đã sẵn sàng, theo số thứ tự tăng dần.
2. Lượt `CHO` theo số thứ tự tăng dần.

Lượt đầu tiên sẵn sàng (R1) được gọi. Mọi lượt `CHO` đứng trước nó nhưng chưa sẵn sàng chuyển sang `GIU_CHO`: họ đã tới lượt nên giữ quyền ưu tiên, sẽ được gọi đầu tiên khi sẵn sàng.

Chỉ lượt đã thực sự tới lượt mới được giữ chỗ. Lượt còn xa phía sau thì dù chưa sẵn sàng vẫn ở `CHO`, không được ưu tiên.

### R4. Thời gian chờ dự kiến (F04)

Với lượt `l` ở phòng X:

```
nguoi_truoc(l) = số lượt đứng trước l theo thứ tự R3, không tính lượt đang thực hiện
T_cho(l)       = con_lai(X) + nguoi_truoc(l) × t_tb(dịch vụ của X)
con_lai(X)     = max(0, t_tb − số phút lượt hiện tại của X đã thực hiện)   (0 nếu X đang trống)
```

Nếu bệnh nhân đang bận ở phòng khác, lượt này không thể bắt đầu trước khi bệnh nhân xong phòng đó và đi tới:

```
T_cho(l) = max(T_cho(l), thời gian còn lại ở phòng hiện tại + di_chuyen(phòng hiện tại, X))
di_chuyen(P, Q) = 2 + |tầng P − tầng Q|   (phút)
```

`T_cho` được tính lại mỗi khi hàng chờ của phòng thay đổi (gọi, hoàn tất, vắng mặt, có lượt mới).

Trong MVP, `t_tb` là số cố định trong dữ liệu mẫu. Tính `t_tb` từ dữ liệu thực tế là hướng phát triển sau.

### R5. Ràng buộc thứ tự y khoa (F06)

Ràng buộc lưu dưới dạng dữ liệu, mỗi dòng là "dịch vụ A phải hoàn tất trước dịch vụ B". Quy tắc chỉ áp dụng khi phiếu chỉ định có cả A và B.

| Làm trước | Làm sau | Lý do |
|---|---|---|
| `SA_BUNG` | `XN_NUOC_TIEU` | Siêu âm bụng cần bàng quang đầy |
| `XN_MAU` | `NOI_SOI_DD`, `NOI_SOI_DT` | Nội soi cần kết quả xét nghiệm máu |
| `XN_MAU` | `CT` | CT có thuốc cản quang cần chỉ số chức năng thận |
| Mọi dịch vụ khác | `NOI_SOI_DD`, `NOI_SOI_DT` | Sau nội soi có gây mê cần nghỉ hồi tỉnh |

Quy tắc mềm: `XN_MAU` được **ưu tiên làm sớm** vì bệnh nhân thường nhịn ăn để lấy máu. Quy tắc này chỉ dùng để phá hoà ở R6.

> _Toàn bộ bảng trên là giả định, cần bác sĩ hoặc điều dưỡng xác nhận. Dữ liệu mẫu coi mọi ca `CT` đều có cản quang._

### R6. Đề xuất phòng nên đi tiếp theo (F04)

Xét các lượt chưa hoàn tất của bệnh nhân mà mọi dịch vụ phải làm trước đã hoàn tất:

1. Nếu có lượt `GIU_CHO`, chọn lượt đó (bệnh nhân sẽ được gọi ngay khi rảnh).
2. Nếu không, chọn lượt có `T_cho` nhỏ nhất.
3. Hoà nhau (chênh dưới 2 phút): ưu tiên dịch vụ được ưu tiên làm sớm (R5), rồi đến phòng có `di_chuyen` ngắn hơn.

### R7. Vắng mặt

Kỹ thuật viên bấm "Vắng mặt" cho lượt `DUOC_GOI` khi bệnh nhân không vào phòng. Trường hợp bệnh nhân đang bận ở phòng khác không xảy ra ở đây, vì R3 đã tự chuyển sang giữ chỗ.

- Lượt chuyển sang `VANG_MAT`, rồi quay lại `CHO` ở vị trí **sau 3 lượt sẵn sàng kế tiếp**.
- Bệnh nhân nhận thông báo đẩy "Bạn đã lỡ lượt ở phòng X".
- Vắng lần thứ 3 ở cùng một lượt: chuyển sang `HUY`.

### R8. Thông báo (F08)

| Sự kiện | Điều kiện | Nội dung |
|---|---|---|
| Sắp đến lượt | `nguoi_truoc ≤ 3` hoặc `T_cho ≤ 10` phút, gửi 1 lần mỗi lượt | "Còn khoảng N phút tới lượt ở phòng X" + chỉ đường |
| Được gọi | Lượt chuyển sang `DUOC_GOI` | "Mời vào phòng X" + chỉ đường |
| Giữ chỗ | Lượt chuyển sang `GIU_CHO` | "Phòng X đã tới lượt, bạn được giữ chỗ" |
| Vắng mặt | Lượt chuyển sang `VANG_MAT` hoặc `HUY` | Theo bảng trạng thái ở mục 3 |
| Hoàn tất hành trình | Mọi lượt `HOAN_TAT` hoặc `HUY` | "Bạn đã hoàn tất cận lâm sàng" |

Không gửi "Sắp đến lượt" khi bệnh nhân đang `DANG_THUC_HIEN` ở phòng khác, vì bệnh nhân không thể đi ngay. Thông báo sẽ được gửi khi bệnh nhân xong phòng đó, nếu điều kiện vẫn đúng.

### R9. Giờ dự kiến hoàn tất (F05)

Mô phỏng bệnh nhân đi lần lượt theo đề xuất R6:

```
con_tro = bây giờ;  phong_truoc = vị trí hiện tại
lặp khi còn lượt chưa hoàn tất:
    l = lượt được R6 chọn
    bat_dau = max(con_tro + di_chuyen(phong_truoc, phòng của l), bây giờ + T_cho(l))
    con_tro = bat_dau + t_tb(l);  phong_truoc = phòng của l
gio_hoan_tat = con_tro
```

Đây là ước tính: mô phỏng không tính việc hàng chờ thay đổi trong lúc bệnh nhân đi. Kết quả được tính lại mỗi khi `T_cho` của một lượt thay đổi.

### R10. Ca ưu tiên (F18, Có thì tốt)

Kỹ thuật viên đánh dấu một lượt là ưu tiên (người cao tuổi, người khuyết tật, trẻ nhỏ). Lượt ưu tiên xếp sau nhóm `GIU_CHO` sẵn sàng và trước nhóm `CHO` thường ở R3. Ca cấp cứu đi theo luồng cấp cứu riêng của bệnh viện, không qua SmartWait.

## 5. Ví dụ

Lúc 8:00, bệnh nhân có phiếu `CD-0001` gồm `XN_MAU`, `SA_BUNG`, `XQ` và đang ở sảnh tầng 1. Hệ thống bốc số trả về:

| Lượt | Phòng | Tầng | Người phía trước | t_tb | T_cho |
|---|---|---|---|---|---|
| `XQ` | `T1-XQ01` | 1 | 3 | 4 | 3 × 4 = 12 phút |
| `XN_MAU` | `T2-LM01` | 2 | 8 | 5 | 8 × 5 = 40 phút |
| `SA_BUNG` | `T3-SA01` | 3 | 5 | 10 | 5 × 10 = 50 phút |

(Giả sử các phòng đang trống, `con_lai = 0`.)

Không có ràng buộc R5 giữa 3 dịch vụ này. R6 đề xuất đi X-quang trước vì `T_cho` nhỏ nhất. Giờ dự kiến hoàn tất theo R9:

| Bước | Lượt | Bắt đầu | Kết thúc |
|---|---|---|---|
| 1 | `XQ` | max(8:00 + 2, 8:12) = 8:12 | 8:16 |
| 2 | `XN_MAU` | max(8:16 + 3, 8:40) = 8:40 | 8:45 |
| 3 | `SA_BUNG` | max(8:45 + 3, 8:50) = 8:50 | 9:00 |

App hiển thị: "Nên đi: X-quang, phòng `T1-XQ01`" và "Dự kiến hoàn tất lúc 9:00".

Tình huống giữ chỗ: phòng lấy máu chạy chậm, bệnh nhân vào lấy máu lúc 8:44. Lúc 8:46 phòng siêu âm bấm "Gọi tiếp" và tới lượt bệnh nhân. Bệnh nhân đang `DANG_THUC_HIEN` nên không sẵn sàng (R1): lượt `SA_BUNG` chuyển sang `GIU_CHO`, phòng siêu âm gọi người kế tiếp (R3), bệnh nhân nhận thông báo "đã giữ chỗ" (R8). Lấy máu xong lúc 8:49, lần "Gọi tiếp" sau của phòng siêu âm sẽ gọi bệnh nhân trước những người `CHO` khác.

## 6. Tham số cấu hình

| Tham số | Mặc định | Dùng ở |
|---|---|---|
| Ngưỡng "sắp đến lượt": số người phía trước | 3 | R8 |
| Ngưỡng "sắp đến lượt": số phút | 10 | R8 |
| Số lượt lùi khi vắng mặt | 3 | R7 |
| Số lần vắng tối đa trước khi huỷ | 3 | R7 |
| Thời gian di chuyển | 2 phút + 1 phút mỗi tầng chênh lệch | R4, R9 |
| Ngưỡng hoà khi đề xuất phòng | 2 phút | R6 |
| `t_tb` từng dịch vụ | Theo `mock/so-do-benh-vien.json` | R4, R9 |

## 7. Câu hỏi còn mở

- Bảng ràng buộc R5 và danh sách dịch vụ ưu tiên làm sớm cần bác sĩ hoặc điều dưỡng xác nhận.
- Khi triển khai thật, hệ thống bốc số của bệnh viện cần cho SmartWait đọc hàng chờ và điều khiển thứ tự gọi (R3), hoặc bệnh viện dùng màn hình gọi số của SmartWait.
- Có cần nút riêng "Bệnh nhân đã vào phòng" để tách `DUOC_GOI` và `DANG_THUC_HIEN` không? Nếu có, cần thêm thời gian chờ tối đa trước khi coi là vắng mặt.
