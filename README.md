# 📖 Kindle Dashboard Hub (Notion Tasks + E-Ink Preview)

Hệ thống biến máy đọc sách **Kindle** thành màn hình để bàn thông minh, hiển thị:
- **Việc cần làm từ Notion** (Database `Tasks`, phân loại theo Hôm nay, Next, Doing).
- **Lịch Âm Việt Nam** (Ngày tháng âm, Can Chi năm/ngày theo thuật toán Hồ Ngọc Đức).
- **Thời tiết & Chất lượng không khí (AQI)** thời gian thực (Open-Meteo API).
- **Thanh tiến độ năm (%)** và đếm ngược số ngày còn lại trong năm.
- **Tâm thế / Câu châm ngôn** truyền cảm hứng làm việc mỗi ngày.
- **Trang web điều khiển (Control Center)**: Mở trên điện thoại/máy tính để tùy biến những gì muốn hiển thị và xem trước tức thì (WYSIWYG).

---

## 🚀 1. Triển khai lên Vercel (1 phút)

1. Đẩy repo này lên tài khoản GitHub của bạn.
2. Mở [vercel.com](https://vercel.com) → **Add New Project** → Chọn repo `kindle-dashboard`.
3. Trong phần **Environment Variables**, thêm 2 biến:
   - `NOTION_API_KEY`: Token tích hợp Notion của bạn (dạng `ntn_...` hoặc `secret_...` lấy từ [notion.so/profile/integrations](https://www.notion.so/profile/integrations)).
   - `NOTION_DATABASE_ID`: `4537cb6a-2c98-4999-9137-9be0f221306a` (hoặc ID bảng Tasks của bạn).
4. Bấm **Deploy**.
   - Bạn sẽ nhận được đường link Web App: `https://your-app.vercel.app`
   - Link xuất ảnh cho Kindle: `https://your-app.vercel.app/api/dashboard.png`

> *Lưu ý*: Nhớ vào trang Notion, mở bảng `Tasks` → Bấm `...` góc phải trên → **Add connection** → Chọn tên Integration bạn vừa tạo để cấp quyền đọc Task.

Task trên Vercel cần `NOTION_API_KEY` riêng của ứng dụng; kết nối Notion trong trợ lý và bản xuất từ vựng đóng gói không tự cấp khóa này cho Vercel. Đặt khóa ở cấu hình bảo mật của Vercel, chia sẻ bảng Tasks với đúng integration, rồi triển khai lại để cấu hình có hiệu lực. Không lưu khóa trong mã nguồn hoặc gửi trong chat.

Task được lấy mới mỗi lần xuất ảnh, loại `Done` từ truy vấn và đọc các trang còn lại trước khi áp dụng bộ lọc/số lượng đã chọn. Thiếu khóa hoặc lỗi Notion sẽ hiển thị lỗi trong phần công việc, phân biệt với danh sách rỗng; không thay bằng task mẫu. Bộ lọc ngày dùng giờ Việt Nam. Kiểm tra bằng `node tests/notion-tasks.test.mjs`.

---

## 📱 2. Cài đặt lên Kindle (Chỉ làm 1 lần)

1. Mở file **`kindle/dashboard/config.sh`**:
   - Sửa dòng `IMAGE_URL`:
     ```bash
     IMAGE_URL="https://your-app.vercel.app/api/dashboard.png"
     ```
   - Chu kỳ làm mới đã được đặt sẵn là **4 tiếng / lần** (`INTERVAL_MIN=240`) để tiết kiệm pin tối đa (dùng 2–3 tuần không cần sạc).
2. Cắm Kindle vào máy tính qua cáp USB:
   - Chép cả thư mục **`kindle/dashboard/`** vào **thư mục gốc ổ Kindle** (thành `Kindle/dashboard/`).
   - Chép file **`kindle/documents/Dashboard.sh`** vào thư mục **`documents/`** của Kindle.
3. Rút cáp USB. Trong Thư viện sách của Kindle sẽ xuất hiện "cuốn sách" **Dashboard Lich & Todo**.
4. Bấm vào sách để kích hoạt Dashboard.

---

## 🎮 3. Làm chủ & Tùy biến nội dung

- **Tùy biến**: Truy cập vào trang web `https://your-app.vercel.app` để:
  - Sửa riêng tiêu đề Công việc, Từ vựng, Tâm thế và Lịch tuần; giữ nguyên chữ hoa/thường và biểu tượng bạn nhập. Ô trống dùng tiêu đề mặc định.
  - Nhấn **Lưu cài đặt** để xuất bản các thay đổi lên máy chủ. Tiêu đề và tùy chọn được khôi phục khi tải lại trang; Kindle lấy nội dung đã lưu ở lần tải ảnh tiếp theo qua địa chỉ `/api/dashboard.png`.
  - Xem thử bản chỉnh sửa bằng chính bộ xuất PNG dùng cho Kindle, bao gồm tiêu đề, số task, kích thước và trạng thái bật/tắt lịch. Bản xem trước chưa lưu không thay đổi nội dung trên thiết bị.
  - Bật/tắt các module (Thời tiết, Lịch âm, Thanh tiến độ năm, Ghi chú tâm thế).
  - Chọn lọc task theo chế độ: Việc hôm nay + Next, Chỉ việc Doing, hoặc Việc ưu tiên cao.
  - Chọn khu vực thời tiết (TP.HCM, Hà Nội, Đà Nẵng).
- **Bố cục**: Tối đa 5 task ở trên; lịch 7 ngày được căn giữa vùng trống trước cụm Từ vựng–Tâm thế bám đáy. Lịch giữ số tuần/tháng, chỉ ngày hôm nay có nền đen. Công tắc lịch vẫn cho phép người dùng chủ động ẩn/hiện.
- **Nhận nội dung mới trên Kindle**:
  - Từ vựng giữ cùng một từ suốt ngày Việt Nam (`Asia/Ho_Chi_Minh`), đổi ở lần tải ảnh đầu tiên sau 0h. Tải lại công việc hoặc ảnh nhiều lần trong ngày không đổi từ. Bộ chọn nhận thời điểm gốc; không truyền ngày đã cộng 7 giờ để tránh đổi từ sớm lúc 17h. Hiện danh sách và ảnh từ vựng là bản xuất Notion đóng gói cùng ứng dụng; thay đổi danh sách/thứ tự hoặc triển khai bản dữ liệu mới có thể đổi từ được gán. Kiểm tra bằng `node tests/daily-vocabulary.test.mjs`.
  - Sau khi lưu trên web, dùng trình cập nhật Dashboard đã cài trên Kindle để tải lại ảnh. Lưu trên web chỉ xuất bản nội dung, không xác nhận thiết bị đã nhận ảnh. Lịch cập nhật tự động và thao tác nút nguồn cần được kiểm chứng riêng trên thiết bị đang dùng.
- **Thoát về máy đọc sách bình thường**: Bấm nút nguồn 1 lần (nếu đang ở màn hình Dashboard).
