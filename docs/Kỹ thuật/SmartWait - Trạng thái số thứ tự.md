# SmartWait – Trạng thái số thứ tự

> Một số thứ tự đi qua những trạng thái nào, cái gì đẩy nó sang trạng thái kế tiếp. Quy tắc gốc ở mục 3 và R1, R3, R7 tài liệu [Luồng nghiệp vụ](../SmartWait%20-%20Luồng%20nghiệp%20vụ%20và%20quy%20tắc%20phân%20luồng.md); tài liệu này gom lại thành một chỗ.

## 1. Một lượt là gì

Bốc số cho một phiếu chỉ định sinh ra **một lượt cho mỗi dịch vụ**, mỗi lượt ở một phòng. Phiếu có lấy máu, siêu âm và X-quang thì có ba lượt, ba số, ba trạng thái riêng.

Mỗi lượt có hai con số khác nhau:

| Trường | Ý nghĩa | Có đổi không |
|---|---|---|
| `number` | Số in trên phiếu, tăng dần theo phòng | Không bao giờ |
| `queueOrder` | Vị trí thật trong hàng | Đổi khi vắng mặt (lùi 3 lượt, R7) |

## 2. Vòng đời

```mermaid
stateDiagram-v2
    [*] --> WAITING: Bốc số
    WAITING --> HELD: Tới lượt nhưng chưa sẵn sàng
    WAITING --> CALLED: Gọi tiếp
    HELD --> CALLED: Sẵn sàng, được gọi trước
    CALLED --> DONE: Hoàn tất
    CALLED --> WAITING: Vắng mặt lần 1, 2 (lùi 3 lượt)
    CALLED --> CANCELLED: Vắng mặt lần 3
    DONE --> [*]
    CANCELLED --> [*]
```

| `status` | Nhãn trên màn hình | Nghĩa |
|---|---|---|
| `WAITING` | Đang chờ | Trong hàng, chưa tới lượt |
| `HELD` | Đang giữ chỗ | Đã tới lượt nhưng bệnh nhân chưa sẵn sàng; giữ quyền được gọi trước |
| `CALLED` | Mời vào phòng | Đang được gọi. Trong MVP coi như đang thực hiện luôn |
| `DONE` | Hoàn tất | Xong dịch vụ |
| `CANCELLED` | Đã huỷ | Vắng mặt lần thứ 3 ở cùng phòng |

Hai trạng thái có trong kiểu dữ liệu nhưng **không lượt nào rơi vào**:

- `IN_SERVICE` (đang thực hiện): để dành cho nút "bệnh nhân đã vào phòng", chưa có.
- `ABSENT` (vắng mặt): trên giấy là bước chuyển tiếp; code chuyển thẳng `CALLED` → `WAITING` hoặc `CANCELLED`.

## 3. Ai chuyển trạng thái

Chỉ ba nút của bác sĩ làm đổi trạng thái — Gọi tiếp, Hoàn tất, Vắng mặt — theo đúng các mũi tên ở sơ đồ trên. Bệnh nhân không đổi được gì.

"Hoàn tất" và "Vắng mặt" chỉ áp dụng cho lượt đang `CALLED`; lượt ở trạng thái khác trả lỗi `INVALID_TRANSITION`. Phòng đang có lượt `CALLED` thì "Gọi tiếp" trả `ROOM_BUSY`.

Thứ tự "Gọi tiếp" chọn người (R3): lượt `HELD` đã sẵn sàng trước, rồi tới lượt `WAITING` sẵn sàng theo `queueOrder`. Không ai sẵn sàng thì phòng không gọi ai, không lượt nào đổi trạng thái — đây không phải lỗi.

## 4. Vắng mặt

Chi tiết ở [Cơ chế vắng mặt](SmartWait%20-%20Cơ%20chế%20vắng%20mặt.md). Tóm tắt:

- Lần 1 và 2: về `WAITING`, xếp sau 3 lượt **sẵn sàng** kế tiếp; ít hơn 3 thì xuống cuối hàng. `number` giữ nguyên.
- Lần 3: `CANCELLED`. Chỉ huỷ lượt này; các lượt khác trong phiếu không đổi, và lượt đã huỷ không chặn dịch vụ phía sau.
