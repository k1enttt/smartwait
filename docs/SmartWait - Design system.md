# SmartWait – Design system

> Chỉ có theme sáng. Người dùng chính là bệnh nhân 40–60 tuổi, phần lớn đã lão thị, dùng điện thoại trong điều kiện ánh sáng bệnh viện. Mọi lựa chọn dưới đây ưu tiên dễ đọc hơn là đẹp.

## 1. Màu

Bảng màu xây từ 2 màu logo Bệnh viện Ung bướu TP.HCM: xanh lá `#6CBD45` và xanh dương `#567CBD`.

Hai màu gốc **không đủ tương phản để đặt chữ trắng lên** (xanh dương 4.19:1, xanh lá 2.33:1, chuẩn WCAG AA cần ≥ 4.5:1 cho chữ thường). Vì vậy mỗi màu có thêm một biến thể đậm dùng cho nút và chữ.

| Token | Hex | Dùng ở đâu | Tương phản |
|---|---|---|---|
| `--brand-blue` | `#567CBD` | Màu thương hiệu: viền, biểu đồ, chữ lớn | — |
| `--primary` | `#4A6FAD` | Nút chính, thanh tiêu đề (chữ trắng) | 5.0:1 với trắng ✓ |
| `--primary-strong` | `#33518A` | Link, chữ nhấn trên nền trắng, nút khi đang nhấn | 7.8:1 trên trắng ✓ |
| `--primary-bg` | `#EEF3FB` | Nền nhạt cho vùng được chọn, thẻ thông tin | — |
| `--brand-green` | `#6CBD45` | Màu thương hiệu: chấm trạng thái, viền nổi bật | — |
| `--success` | `#3F7A1F` | Chữ và nút "Nên đi tiếp theo", trạng thái hoàn tất | 5.2:1 hai chiều ✓ |
| `--success-bg` | `#F0F8EA` | Nền của lượt được đề xuất | — |
| `--warning` | `#8A5A00` | Chữ trạng thái "Đang giữ chỗ" | 5.9:1 trên trắng ✓ |
| `--warning-bg` | `#FFF4E5` | Nền cảnh báo nhẹ | — |
| `--danger` | `#C62828` | Lỗi, "Vắng mặt", "Đã huỷ" | 5.6:1 với trắng ✓ |
| `--danger-bg` | `#FDECEC` | Nền thông báo lỗi | — |
| `--text` | `#1A1D21` | Chữ chính | 16.7:1 ✓ |
| `--text-muted` | `#55606E` | Chữ phụ: mã phiếu, ghi chú | 6.4:1 ✓ |
| `--surface` | `#FFFFFF` | Nền thẻ, nền nội dung | — |
| `--bg` | `#F5F7FA` | Nền trang | — |
| `--border` | `#D7DCE3` | Viền, đường kẻ phân cách | — |

### Quy tắc dùng màu

1. **Không đặt chữ trắng lên `--brand-blue` hoặc `--brand-green`.** Cần nền màu kèm chữ trắng thì dùng `--primary` hoặc `--success`.
2. **Hai màu logo chỉ để nhận diện**: viền, chấm tròn, tiêu đề lớn, biểu đồ. Chữ và nút dùng biến thể đậm.
3. **Xanh dương cho điều hướng, xanh lá cho việc nên làm tiếp.** Không dùng lẫn, nếu không bệnh nhân không biết nhìn vào đâu.
4. Không dùng màu làm tín hiệu duy nhất. Trạng thái luôn có chữ đi kèm, để người mù màu vẫn đọc được.

### Màu theo trạng thái lượt

| Trạng thái | Chữ | Nền | Ý nghĩa thị giác |
|---|---|---|---|
| `WAITING` Đang chờ | `--text-muted` | `--surface` | Bình thường, không gây chú ý |
| `HELD` Đang giữ chỗ | `--warning` | `--warning-bg` | Cần lưu ý nhưng không phải lỗi |
| `CALLED` Mời vào phòng | `--surface` | `--primary` | Nổi bật nhất màn hình |
| `DONE` Hoàn tất | `--success` | `--surface` | Đã xong, không cần nhìn nữa |
| `ABSENT`, `CANCELLED` | `--danger` | `--danger-bg` | Có vấn đề |
| Lượt "Nên đi tiếp theo" | `--success` | `--success-bg`, viền `--brand-green` 2px | Hành động chính của màn hình |

## 2. Chữ

**Family:** `Be Vietnam Pro`, dự phòng `system-ui`.

| Lý do chọn | Chi tiết |
|---|---|
| Thiết kế riêng cho tiếng Việt | Dấu thanh và dấu mũ vẽ riêng, tổ hợp khó như "ế", "ộ", "ữ" không dính nhau hay lệch |
| Chữ cái phân biệt rõ | Chiều cao chữ thường lớn, nét mở, nên `l` `I` `1` và `o` `0` không bị nhầm |
| Miễn phí trên Google Fonts | Không vướng bản quyền khi nộp thi |

Thay thế được: **Inter** hoặc **Public Sans** (trung tính hơn). Nếu cần trang mở thật nhanh, **bỏ hẳn font tải về, chỉ dùng `system-ui`**: Android dùng Roboto, iPhone dùng SF, cả hai hiển thị tiếng Việt tốt, đổi lại mỗi máy một kiểu chữ.

**Variants tối thiểu:** chỉ 2 độ đậm, không có chữ nghiêng.

| Weight | Dùng ở đâu |
|---|---|
| 400 Regular | Toàn bộ nội dung |
| 600 SemiBold | Tiêu đề, số thứ tự, nút, nhãn trạng thái |

Không dùng weight 300 (quá mảnh với người lớn tuổi), không dùng chữ nghiêng (dấu tiếng Việt nghiêng khó đọc), không tải weight 700 trừ khi thật sự cần.

### Cỡ chữ

Cỡ nền là **18px**, lớn hơn mức 16px thông thường.

| Token | Cỡ / giãn dòng | Weight | Dùng ở đâu |
|---|---|---|---|
| `--text-number` | 36px / 1.2 | 600 | Số thứ tự (S02, S04), số đang gọi |
| `--text-h1` | 26px / 1.3 | 600 | Tên bệnh nhân (S02), tên phòng (S04) |
| `--text-h2` | 21px / 1.35 | 600 | Tiêu đề mục: "Đang phục vụ", "Đang chờ" |
| `--text-body` | 18px / 1.6 | 400 | Nội dung chính, nhãn, nút |
| `--text-small` | 16px / 1.5 | 400 | Chữ phụ: mã phiếu, ghi chú |

Không dùng cỡ nhỏ hơn 16px, kể cả dòng ghi chú.

### Quy tắc dùng chữ

1. **Giãn dòng tối thiểu 1.5.** Tiếng Việt có dấu chồng lên chữ; dòng sát nhau làm dấu dòng dưới chạm chân chữ dòng trên.
2. **Không viết HOA TOÀN BỘ.** Chữ hoa tiếng Việt mang dấu, dễ bị cắt và khó đọc. Nút ghi "Gọi tiếp", không phải "GỌI TIẾP".
3. **Mỗi dòng tối đa 60–70 ký tự.**
4. **Dùng `tabular-nums` cho mọi con số thay đổi theo thời gian thực**, để số phút và số người không làm nhảy layout mỗi lần cập nhật.

## 3. Khoảng cách, bo góc, nút

| Token | Giá trị | Dùng ở đâu |
|---|---|---|
| `--space-1` | 4px | Khoảng hở nhỏ trong một dòng |
| `--space-2` | 8px | Giữa nhãn và giá trị |
| `--space-3` | 12px | Trong một thẻ |
| `--space-4` | 16px | Lề trang, giữa các thẻ |
| `--space-6` | 24px | Giữa các mục lớn |
| `--radius` | 8px | Thẻ, ô nhập, nút |
| `--max-width` | 560px | Bề rộng tối đa của nội dung |

**Nút:**

- Cao tối thiểu **48px**, chữ 18px, bo góc `--radius`.
- Nút chính: nền `--primary`, chữ trắng. Nút phụ: nền trắng, viền `--border`, chữ `--primary-strong`.
- Nút bị khoá: giảm độ mờ còn 50%, **không đổi màu chữ thành xám nhạt** (mất tương phản).
- Hai nút cạnh nhau cách nhau ít nhất `--space-3`, tránh bấm nhầm.

**Vùng chạm:** mọi thứ bấm được (nút, link, thẻ) có vùng chạm tối thiểu 48×48px.

**Viền focus:** khi dùng bàn phím, viền `--primary-strong` dày 2px, cách phần tử 2px. Không bỏ viền focus.

## 4. Token dạng CSS

```css
:root {
  /* Màu */
  --brand-blue: #567cbd;
  --primary: #4a6fad;
  --primary-strong: #33518a;
  --primary-bg: #eef3fb;
  --brand-green: #6cbd45;
  --success: #3f7a1f;
  --success-bg: #f0f8ea;
  --warning: #8a5a00;
  --warning-bg: #fff4e5;
  --danger: #c62828;
  --danger-bg: #fdecec;
  --text: #1a1d21;
  --text-muted: #55606e;
  --surface: #ffffff;
  --bg: #f5f7fa;
  --border: #d7dce3;

  /* Chữ */
  --font: 'Be Vietnam Pro', system-ui, sans-serif;
  --text-number: 600 36px/1.2 var(--font);
  --text-h1: 600 26px/1.3 var(--font);
  --text-h2: 600 21px/1.35 var(--font);
  --text-body: 400 18px/1.6 var(--font);
  --text-small: 400 16px/1.5 var(--font);

  /* Khoảng cách */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius: 8px;
  --max-width: 560px;
}

body {
  font: var(--text-body);
  color: var(--text);
  background: var(--bg);
  margin: 0 auto;
  max-width: var(--max-width);
  padding: var(--space-4);
}

.number,
.minutes {
  font-variant-numeric: tabular-nums;
}
```

Nạp font trong `web/index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600&display=swap"
  rel="stylesheet"
/>
```

## 5. Lưu ý về thương hiệu

Bảng màu lấy cảm hứng từ logo Bệnh viện Ung bướu TP.HCM, nhưng SmartWait là sản phẩm của nhóm, **không phải sản phẩm của bệnh viện**:

- **Không dùng logo bệnh viện** trong app hoặc bản demo.
- Trong hồ sơ và khi demo, nói rõ đây là giải pháp do nhóm phát triển, chưa có hợp tác chính thức với bệnh viện (trừ khi nhóm đã xin được).

## 6. Chưa có trong tài liệu này

Thêm khi làm tới, không dựng trước: biểu tượng (icon), hiệu ứng chuyển động, trạng thái đang tải dạng khung xương, theme tối và biểu đồ dashboard (F14). Sơ đồ tầng (F09) dùng token sẵn có, xem `.map` trong `web/src/styles.css`.
