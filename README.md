# havsapp.github.io

Trang chủ **HAVS** — kho phần mềm trải nghiệm cho Windows. Mỗi phần mềm có một trang riêng.

- Trang chủ (cổng nhiều phần mềm): <https://havsapp.github.io/>
- Havs Text Search: <https://havsapp.github.io/havs-text-search/>
  · Bản tải về (zip + SHA-256): <https://github.com/havsapp/havs-text-search/releases>
  · Kích hoạt bản chính thức: <https://havsapp.github.io/havs-text-search/kich-hoat/>
- HAVS Audio: <https://havsapp.github.io/havs-audio/>
  · Bản tải về (zip + SHA-256): <https://github.com/havsapp/havs-audio/releases>
- Liên hệ: Zalo [0982 958 730](https://zalo.me/0982958730) · Email <mierpmta2024@gmail.com>

## Cấu trúc

```text
index.html                  Trang chủ HAVS — danh mục phần mềm trải nghiệm
havs-text-search/index.html Trang riêng của Havs Text Search (tính năng, ảnh, tải về, FAQ)
havs-text-search/kich-hoat/index.html Trang kích hoạt bản chính thức (3 bước, QR Zalo + QR chuyển khoản, FAQ)
havs-text-search/assets/     Tài nguyên riêng của Havs Text Search: ảnh OG, ảnh chụp (screenshots/), QR chuyển khoản của sản phẩm (qr/bank.png)
havs-audio/index.html       Trang riêng của HAVS Audio (văn bản → giọng nói 48 kHz)
havs-audio/assets/          Tài nguyên riêng của HAVS Audio: icon, ảnh OG, ảnh chụp (screenshots/)
assets/                     Tài nguyên dùng chung toàn site: icon + logo HAVS (nguồn: assets/havs-logo.svg, PNG xuất từ đó), favicon, font Be Vietnam Pro (OFL), QR Zalo dùng chung (qr/zalo.png), ảnh OG trang chủ (og-cover-hub.png)
styles.css, script.js       CSS và JS dùng chung (đường dẫn tuyệt đối từ gốc)
activation.js               JS riêng cho trang kích hoạt (đọc #may=, nội dung soạn sẵn, nút sao chép)
robots.txt, sitemap.xml     SEO
.nojekyll                  Tắt xử lý Jekyll để phục vụ nguyên trạng tệp tĩnh
```

## Thêm phần mềm mới

1. Tạo thư mục `ten-phan-mem/index.html` (chép từ `havs-text-search/index.html` rồi sửa nội dung; cập nhật `canonical`, `og:url`, JSON-LD, tiêu đề phần phản hồi và `selected` cho đúng phần mềm).
2. Trong `index.html` ở gốc: đổi thẻ "Phần mềm tiếp theo" thành thẻ phần mềm mới (hoặc thêm thẻ vào `.hub-products-grid`).
3. Thêm mục vào dropdown **Phần mềm** trong header của cả 3 trang (`index.html`, `havs-text-search/index.html`, `havs-audio/index.html`) và thêm `<option>` tương ứng vào ô chọn phần mềm trong biểu mẫu `#lien-he` của cả 3 trang.
4. Thêm URL vào `sitemap.xml` và giữ tài nguyên riêng của sản phẩm trong `<slug>/assets/` (icon `icon.png`, ảnh OG `og-cover.png`, ảnh chụp `screenshots/` — chỉ ảnh đã kiểm duyệt, không có tài liệu thật); QR chuyển khoản của sản phẩm đặt tại `<slug>/assets/qr/bank.png`. Tài nguyên dùng chung toàn site (logo, favicon, font, QR Zalo) để ở `assets/` gốc.
5. Commit và push nhánh `main`; GitHub Pages tự triển khai.

## Liên hệ & Phản hồi

- Mục `#lien-he` trên cả 3 trang dùng chung biểu mẫu `[data-feedback-form]` trong `script.js`; phản hồi luôn gắn với phần mềm được chọn.
- Hiện chưa có backend: biểu mẫu kiểm tra dữ liệu, tạo mã tham chiếu riêng (`HTS`/`HAU`/`HAVS-YYMMDD-XXXX`), soạn sẵn nội dung rồi mở email (`mailto:`) hoặc sao chép để gửi qua Zalo. HAVS trả lời trực tiếp qua email/Zalo người gửi để lại.
- Khi kết nối backend (Supabase/Worker…), thay bước gửi trong `setupFeedbackForm` bằng lời gọi API và giữ nguyên payload/mã tham chiếu; khi đó mới bật tra cứu trạng thái trực tuyến.

## Cập nhật khi có phiên bản mới

1. Đăng tệp `.zip` và `.zip.sha256` lên kho phát hành tương ứng (`havsapp/havs-text-search` hoặc `havsapp/havs-audio`) (Releases) — ví dụ `Havs-Text-Search-<phiên bản>-experience-windows-x64.zip` cho bản trải nghiệm.
2. Cập nhật trong `index.html` gốc (mục phần mềm: phiên bản, dung lượng, SHA-256 rút gọn, URL tải) và trong trang riêng `havs-text-search/index.html` hoặc `havs-audio/index.html`: URL tải, dung lượng, mã SHA-256, số ngày trải nghiệm, JSON-LD.
3. **Không công bố giá bán ở bất kỳ đâu công khai** (release notes, website, README, JSON-LD `price`/`offers`, UI): giá chỉ trao đổi riêng qua Zalo/email. Trước khi commit/push chạy `pwsh ./scripts/check-no-price.ps1` (workflow `Check no public price` cũng tự kiểm tra).
4. Commit và push nhánh `main`; GitHub Pages tự triển khai. Kiểm tra link tải trả 200 và SHA-256 khớp ở 3 nơi: tệp `.zip.sha256`, ghi chú phát hành GitHub, trang web.
