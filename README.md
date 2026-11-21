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

### Màn hình chờ gốc qua KUAL + linkss (đang dùng)

- Thành phần đang duy trì: [`kindle/extensions/dashboard/`](kindle/extensions/dashboard/), cài vào `/mnt/us/extensions/dashboard/` khi KUAL và linkss đã hoạt động.
- `Cap nhat Dashboard ngay` đọc `/mnt/us/dashboard/config.sh`, bật cả bộ quản lý radio và dịch vụ Wi-Fi, chờ kết nối rồi tải qua HTTPS. Trình cập nhật kiểm tra mã thoát, giải mã PNG và kích thước 1072 × 1448 trước khi thay file ảnh trong thư mục linkss. Tải lỗi giữ ảnh cũ; Wi-Fi được yêu cầu tắt khi kết thúc, kể cả khi lỗi. Nhật ký ghi lệnh và trạng thái đọc lại vào `/mnt/us/dashboard/sync.log`.
- `Kiem tra ket noi va lich cap nhat` ghi thông tin nguồn điện, hỗ trợ đánh thức, tiến trình/lịch liên quan và mount màn hình chờ vào `/mnt/us/dashboard/diagnostics.txt`, sau đó chạy một lần cập nhật thật. Không thu thập mật khẩu hoặc hồ sơ mạng.
- **Đã xác nhận trên thiết bị ngày 16/11/2026 lúc 15:35–15:36:** bắt đầu với Wi-Fi tắt, bật được cả radio và wifid, kết nối sau 7 giây, tải/kiểm tra ảnh PNG 1072 × 1448 thành công; trạng thái sau cập nhật là Wi-Fi tắt. Người dùng xác nhận ảnh mới và khóa/mở trở lại đọc sách bình thường. Việc tắt mạng có độ trễ nên trình cập nhật đọc lại trong giới hạn 5 giây trước khi kết luận.
- Thay ảnh không dừng/restart framework và không thay cả thư mục đang được linkss bind-mount. Cần xác nhận hiển thị ở lần khóa tiếp theo trên thiết bị, riêng với việc tải ảnh thành công.
- **Lịch 4 giờ:** chọn KUAL → Dashboard Notion → **Bat tu cap nhat 4 gio va khi khoi dong** sau khi cài các file phần mở rộng. Mục này cài riêng Upstart job `kindle-dashboard`, tạm ghi root rồi trả về chế độ mount ban đầu, bật cờ `dashboard/schedule-enabled` và khởi động bộ lịch. Lần đầu bắt kịp sau khoảng 3 phút; sau thành công hẹn tiếp `INTERVAL_MIN=240` phút, kể cả ban đêm. Tải lỗi thử lại sau 15 phút. Giá trị cấu hình một mình không tạo lịch; chép file qua USB chưa kích hoạt lịch.
- Bộ lịch chạy từ vùng tạm, nghe mọi `readyToSuspend` để đặt lại RTC đến cùng mốc kế tiếp. Timer 60 giây chỉ phục vụ lúc đang đọc, không thay cho RTC khi ngủ. Khi USB Drive giữ phân vùng người dùng, bộ lịch không tải hoặc ghi vào phân vùng đó; khi ổ trở lại sẽ bắt kịp lượt đến hạn. Không dừng framework hoặc ép suspend. Khi đang đọc, tải âm thầm, tắt Wi-Fi, để ảnh mới cho lần khóa tiếp theo; chỉ vẽ ngay nếu vẫn ở màn hình chờ.
- Mục **Xem va luu trang thai lich tu dong** ghi `dashboard/schedule-status.txt`, `schedule.log` và `next-update.txt` để đối chiếu tiến trình thật, job khởi động, lượt tải và giờ tiếp theo. **Tat lich tu cap nhat** bỏ cờ và dừng riêng service này, giữ cập nhật thủ công. Cài/bật lỗi sẽ khôi phục job, cờ và mốc giờ cũ; nếu trước đó có lịch bật, yêu cầu chạy lại service cũ và ghi lỗi nếu chưa xác nhận được. Sau cập nhật firmware cần kiểm tra lại startup job; không hứa giữ qua mọi bản firmware.
- **Bằng chứng ngày 17/11:** đọc lại nhật ký/ảnh xác nhận phép thử hôm 16/11 đã tự thức lúc 17:24:18, tải PNG lúc 17:24:48, đọc Wi-Fi=0 lúc 17:24:50 và vẽ ảnh thành công lúc 17:24:51. Bài thử kết thúc sau một lần nên không có lượt qua đêm. Bản lịch lặp mới cần kích hoạt trên Kindle và kiểm tra riêng lượt đầu, lượt 4 giờ tiếp theo và khởi động lại; kiểm tra trên máy tính không thay thế bằng chứng này.
- **Lượt lịch đầu đã xác nhận lúc 09:25 ngày 17/11:** nhật ký ghi cài/bật service lúc 09:21:10, tự thức 09:24:39, tải PNG RGBA 1072 × 1448 lúc 09:25:10 (MD5 `be600d25a9cd5589e728fe21a2ed9e1d`, khớp ảnh lưu), Wi-Fi=0 lúc 09:25:11, rồi hẹn tiếp 13:25:12 (+14.400 giây). Người dùng thấy ảnh mới nhưng bước vẽ trực tiếp RGBA bằng `eips` làm giãn/cắt hình; mở rồi khóa lại hiển thị đúng. Helper mới chuyển một bản tạm trong RAM bằng `linkss/bin/convert` sang PNG thang xám 8-bit theo cài đặt có sẵn trong `linkss/bin/cover-extract`, xác nhận ảnh 1072 × 1448 không alpha rồi mới vẽ bằng `eips`. Không resize/crop, không đổi ảnh gốc tải về; lỗi chuyển/kiểm ảnh không vẽ bản RGBA. Đọc lại trạng thái nguồn sau chuyển ảnh để giữ màn hình đọc nếu người dùng đã mở máy. FBInk có sẵn là bản `Image=No`, không dùng nó để giải mã ảnh. Sau chép file cần bật lại lịch trong KUAL để nạp helper mới vào RAM; lượt đầu sau khoảng 3 phút, sau thành công hẹn tiếp 4 giờ. Cần xác nhận hình sau chuyển ảnh trên thiết bị, lượt 4 giờ thực tế và tự chạy sau reboot riêng; mã thoát vẽ=0 không chứng minh bố cục vật lý đúng. [Tùy chọn PNG của ImageMagick](https://legacy.imagemagick.org/script/defines.php).
- `Thu danh thuc sau khi ngu (1 lan)` là phép thử riêng: nghe liên tục các sự kiện nguồn bằng một đăng ký, đặt `powerd.rtcWakeup=180` ở lần `readyToSuspend` đầu tiên thành công, rồi đặt lại phần thời gian còn lại đến cùng giờ hẹn ở những lần chuẩn bị ngủ tiếp theo. Không dời giờ hẹn thêm 180 giây sau mỗi lần chuẩn bị ngủ. Chờ `wakeupFromSuspend`, rồi đợi 15 giây để kiểm tra trạng thái; chỉ ghi nhận tự thức khi thức gần giờ hẹn và vẫn ở màn hình chờ. Ghi vào `/mnt/us/dashboard/wake-test.log`; bản gốc ở `/tmp/dashboard-wake-test/result.log`, kèm sự kiện và lỗi trong cùng thư mục. Chỉ ghi vùng tạm trong giai đoạn chuẩn bị ngủ, xuất ra phân vùng người dùng khi thức/kết thúc hoặc khi chọn lấy kết quả. Không tải ảnh, đổi mạng, ép suspend, dừng framework hay thiết lập lịch lặp. Khóa máy, đợi 10 phút không thao tác; sau đó mở máy, đợi 20 giây, chọn lấy kết quả trước khi cắm USB. Nếu không tự thức, thao tác mở máy cuối phép thử sẽ được nhận diện qua thời gian trễ/trạng thái active. Phép thử ngắn chưa chứng minh lịch 4 giờ hoạt động.
- Nếu nhật ký USB dừng ở bước đặt giờ, dùng **Lay ket qua thu danh thuc** trước khi chạy lại phép thử hoặc khởi động lại máy. Mục này chỉ xuất nhật ký gốc đang có trong vùng tạm ra `/mnt/us/dashboard/wake-test-runtime.log` và thông tin đọc lại vào `wake-collection.txt`, giữ nguyên `wake-test.log`; không đặt giờ, tải ảnh hay thay đổi Wi-Fi. KUAL giữ mở, không tải lại menu; dòng trạng thái yêu cầu chờ 5 giây rồi Quit và cắm USB lại. Lệnh gọi dùng đường dẫn đầy đủ và ghi lỗi vào `wake-collector-launch.log`; đọc file này để xác minh lệnh có bắt đầu/kết thúc khi thông báo màn hình không rõ. Trạng thái nguồn lúc lấy kết quả không được tính là bằng chứng tự thức trước đó. Ngày 16/11 lúc 16:02:32, thiết bị đã báo chuẩn bị ngủ và chấp nhận lệnh hẹn 180 giây; bản nhật ký USB chưa ghi nhận thức dậy, nên chưa xác nhận phép thử thành công.
- **Kết quả đã thu ngày 16/11 lúc 16:30:** nhật ký gốc của phép thử cũ ghi đặt giờ lúc 16:02:32, thức lúc 16:12:30 (598 giây sau), và trạng thái active sau 15 giây. Phép thử kết luận không đủ điều kiện tự thức đúng hẹn; thời điểm thức gần lúc người dùng cắm USB. Chưa xác nhận cơ chế tự thức, nguyên nhân hoặc lịch lặp 4 giờ. Bản chẩn đoán mới xử lý việc chuẩn bị ngủ lặp lại để kiểm tra khả năng này; chưa được xác nhận trên phần cứng.
- **Tự thức đã được xác nhận ngày 16/11 lúc 16:50:** bản thử mới ghi 6 lần chuẩn bị ngủ từ 16:47:22 đến 16:47:47, giữ cùng giờ hẹn; sự kiện thức lúc 16:50:12, 170 giây sau lần đặt đầu và sớm 10 giây so với giờ hẹn. Sau 15 giây trạng thái vẫn là `screenSaver`, kết quả `native_sleep_wakeup_observed`. Đây là bằng chứng tự thức một lần, chưa phải tải ảnh tự động hoặc lịch 4 giờ. Các file thu thủ công lúc 16:30 thuộc lần thử cũ; ở lần này dùng `wake-test.log` mới có đầy đủ kết quả.
- **Thu tu cap nhat khi ngu (1 lan)** vẫn là phép thử độc lập, không bật lịch lặp. Tải và vẽ khi ngủ đã có bằng chứng ở lượt 17:24 ngày 16/11. Bộ lịch tái sử dụng `refresh-asleep.sh` và `sync.sh`; helper bảo vệ tải có giới hạn 120 giây và dọn listener sau khi kết thúc. Chỉ tính lượt thành công sau tải hợp lệ và đọc Wi-Fi=0; khi người dùng đã mở máy, bộ lịch giữ giao diện đọc và ghi hoãn vẽ.

### Gói dashboard chuyên dụng cũ

Các bước dưới đây thuộc vòng lặp hiển thị chuyên dụng cũ, **không phải đường cài màn hình chờ đang dùng**. `loop.sh` dừng giao diện đọc sách, nên không khởi chạy nó để bổ sung lịch cho linkss.

1. Mở file **`kindle/dashboard/config.sh`**:
   - Sửa dòng `IMAGE_URL`:
     ```bash
     IMAGE_URL="https://your-app.vercel.app/api/dashboard.png"
     ```
   - Cấu hình gói cũ đặt chu kỳ **4 tiếng / lần** (`INTERVAL_MIN=240`); thời lượng pin thực tế cần đo trên thiết bị.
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
- **Đọc sách với màn hình chờ linkss**: Khóa và mở khóa theo giao diện Kindle thông thường; xác nhận trở lại đúng sách/vị trí đọc trên thiết bị. Trình tải ảnh không dừng framework.
