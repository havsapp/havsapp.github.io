# havsapp.github.io

Trang chủ **HAVS** — kho phần mềm trải nghiệm cho Windows. Mỗi phần mềm có một trang riêng.

- Trang chủ (cổng nhiều phần mềm): <https://havsapp.github.io/>
- Havs Text Search: <https://havsapp.github.io/havs-text-search/>
  · Bản tải về (zip + SHA-256): <https://github.com/havsapp/havs-text-search/releases>
  · Kích hoạt bản chính thức: <https://havsapp.github.io/havs-text-search/kich-hoat/>
- HAVS Audio: <https://havsapp.github.io/havs-audio/>
  · Bản tải về (zip + SHA-256): <https://github.com/havsapp/havs-audio/releases>
- HAVS Sharing Data: <https://havsapp.github.io/havs-lanshare-data/>
  · Bản dùng ngay (zip + SHA-256): <https://github.com/havsapp/havs-lanshare-data/releases>
  · Kích hoạt bản chính thức: <https://havsapp.github.io/havs-lanshare-data/#kich-hoat>
- H-PDF Full: <https://havsapp.github.io/h-pdf-full/>
  · Bản dùng ngay (zip + SHA-256): <https://github.com/havsapp/h-pdf-full/releases>
- HDC-Phân loại văn bản: <https://havsapp.github.io/havs-doc-classify/>
  · Bản dùng ngay (zip + SHA-256): <https://github.com/havsapp/havs-doc-classify/releases>
  · Kích hoạt bản chính thức: <https://havsapp.github.io/havs-doc-classify/#kich-hoat>
- Liên hệ: Zalo [0982 958 730](https://zalo.me/0982958730) · Email <mierpmta2024@gmail.com>

## Cấu trúc

```text
index.html                  Trang chủ HAVS — danh mục phần mềm trải nghiệm
havs-text-search/index.html Trang riêng của Havs Text Search (tính năng, ảnh, tải về, FAQ)
havs-text-search/kich-hoat/index.html Trang kích hoạt bản chính thức (3 bước, QR Zalo + QR chuyển khoản, FAQ)
havs-text-search/assets/     Tài nguyên riêng của Havs Text Search: ảnh OG, ảnh chụp (screenshots/), QR chuyển khoản của sản phẩm (qr/bank.png)
havs-audio/index.html       Trang riêng của HAVS Audio (văn bản → giọng nói 48 kHz)
havs-audio/assets/          Tài nguyên riêng của HAVS Audio: icon, ảnh OG, ảnh chụp (screenshots/)
havs-lanshare-data/index.html Trang riêng của HAVS Sharing Data (chia sẻ tệp, thư mục & chat trong LAN; section #kich-hoat)
havs-lanshare-data/assets/  Tài nguyên riêng của HAVS Sharing Data: icon, ảnh OG, ảnh minh hoạ (screenshots/), QR chuyển khoản (qr/bank.png)
h-pdf-full/index.html       Trang riêng của H-PDF Full (hơn 100 công cụ PDF, bản dùng ngay, minh hoạ CSS, FAQ)
h-pdf-full/assets/          Tài nguyên riêng của H-PDF Full: icon, ảnh OG (og-cover.png)
havs-doc-classify/index.html Trang riêng của HDC-Phân loại văn bản (OCR offline, metadata pháp luật, section #kich-hoat)
havs-doc-classify/assets/  Tài nguyên riêng của HDC-Phân loại văn bản: icon, ảnh OG, ảnh chụp (screenshots/)
assets/                     Tài nguyên dùng chung toàn site: icon + logo HAVS (nguồn: assets/havs-logo.svg, PNG xuất từ đó), favicon, font Be Vietnam Pro (OFL), QR Zalo dùng chung (qr/zalo.png), ảnh OG trang chủ (og-cover-hub.png)
styles.css, script.js       CSS và JS dùng chung (đường dẫn tuyệt đối từ gốc)
activation.js               JS riêng cho trang kích hoạt (đọc #may=, nội dung soạn sẵn, nút sao chép)
visibility.js               JS tải sớm trên mọi trang: đọc software-visibility.json, ẩn thẻ/liên kết/menu/lựa chọn của phần mềm bị ẩn và chặn trang riêng của phần mềm đó
settings.js                 Nút Cài đặt (chỉ chủ trang GitHub MiERP thấy sau khi xác thực): bật/tắt hiển thị phần mềm, ghi cấu hình qua GitHub Contents API
software-visibility.json    Cấu hình công khai {"hidden": [...]} — danh sách slug phần mềm đang ẩn (ghi bởi nút Cài đặt)
robots.txt, sitemap.xml     SEO
scripts/check-no-price.ps1  Kiểm tra không lộ giá công khai (chạy bởi CI)
scripts/download-stats.html Công cụ nội bộ theo dõi lượt tải GitHub Releases (noindex)
.nojekyll                  Tắt xử lý Jekyll để phục vụ nguyên trạng tệp tĩnh
```

## Thêm phần mềm mới

1. Tạo thư mục `ten-phan-mem/index.html` (chép từ `havs-text-search/index.html` rồi sửa nội dung; cập nhật `canonical`, `og:url`, JSON-LD, tiêu đề phần phản hồi và `selected` cho đúng phần mềm). Giữ lại `<script src="/visibility.js"></script>` trong `<head>`, `<script src="/settings.js" defer></script>` cuối trang và khối `<section class="software-hidden-screen">` để trang tự chặn khi phần mềm bị ẩn; thêm mục vào mảng `SOFTWARE` trong `visibility.js` (slug, tên, mô tả ngắn, icon).
2. Trong `index.html` ở gốc: đổi thẻ "Phần mềm tiếp theo" thành thẻ phần mềm mới (hoặc thêm thẻ vào `.hub-products-grid`).
3. Thêm mục vào dropdown **Phần mềm** trong header của cả 3 trang (`index.html`, `havs-text-search/index.html`, `havs-audio/index.html`) và thêm `<option>` tương ứng vào ô chọn phần mềm trong biểu mẫu `#lien-he` của cả 3 trang.
4. Thêm URL vào `sitemap.xml` và giữ tài nguyên riêng của sản phẩm trong `<slug>/assets/` (icon `icon.png`, ảnh OG `og-cover.png`, ảnh chụp `screenshots/` — chỉ ảnh đã kiểm duyệt, không có tài liệu thật); QR chuyển khoản của sản phẩm đặt tại `<slug>/assets/qr/bank.png`. Tài nguyên dùng chung toàn site (logo, favicon, font, QR Zalo) để ở `assets/` gốc.
5. Commit và push nhánh `main`; GitHub Pages tự triển khai.

## Ẩn / hiện phần mềm trên trang chủ (chỉ chủ trang)

- **Đăng nhập lần đầu:** mở <https://havsapp.github.io/?caidat=1> (nên lưu bookmark; có thể dùng `#caidat`). Hộp thoại yêu cầu **GitHub fine-grained token** của tài khoản `MiERP`:
  1. Vào GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token.
  2. Repository access: Only select repositories → `havsapp/havsapp.github.io`.
  3. Repository permissions → **Contents: Read and write** (Metadata: Read-only được GitHub tự bật).
  4. Dán token vào hộp thoại. Token chỉ lưu trong `sessionStorage` của tab hiện tại, chỉ gửi tới `api.github.com`, tự xoá khi đóng tab hoặc bấm **Đăng xuất**; không có token/bí mật nào trong mã nguồn.
- **Sau khi xác minh:** nút **Cài đặt** xuất hiện trên header mọi trang (chỉ trong tab đã đăng nhập; khách không thấy nút và không có UI đăng nhập công khai). Bấm **Cài đặt** để bật/tắt từng phần mềm rồi bấm **Lưu thay đổi**.
- **Lưu thay đổi:** `settings.js` ghi `/software-visibility.json` lên nhánh `main` bằng GitHub Contents API (mỗi lần lưu là một commit `chore(site): cập nhật hiển thị phần mềm`). GitHub Pages cần khoảng 1 phút để triển khai cho mọi người; trên trình duyệt vừa lưu, thay đổi được áp dụng ngay.
- **Tác dụng khi ẩn:** `visibility.js` ẩn thẻ phần mềm, mục dropdown, shelf ở hero, liên kết chân trang và `<option>` trong biểu mẫu phản hồi trên mọi trang; khách mở trực tiếp `/ten-phan-mem/` (kể cả trang con như `/kich-hoat/`) sẽ chỉ thấy màn hình “Phần mềm này đang tạm ẩn” kèm liên kết về trang chủ (`document.title` đổi thành “Phần mềm đang tạm ẩn — HAVS”, thêm `meta robots noindex`). Cấu hình được cache trong `localStorage` để khách quay lại không thấy nội dung loé lên trước khi chặn.
- **Giới hạn của site tĩnh (GitHub Pages):** đây là chặn ở phía trình duyệt — tệp HTML vẫn tồn tại công khai trong kho GitHub và trên GitHub Pages, người tắt JavaScript hoặc đọc mã nguồn trang vẫn xem được nội dung; link tải trên GitHub Releases cũng không bị gỡ. Nếu cần trả 404 thật ở phía máy chủ, phải chuyển sang build/deploy bằng GitHub Actions để loại trang bị ẩn khỏi bản phát hành (hoặc thêm backend).
- **Đổi tài khoản chủ trang:** sửa hằng `OWNER_LOGIN` trong `settings.js` (hiện là `MiERP`) và cập nhật tài liệu này. Nếu token hết hạn/thu hồi, bấm **Đăng xuất** hoặc xoá token trên GitHub rồi tạo token mới.

## Liên hệ & Phản hồi

- Mục `#lien-he` trên cả 3 trang dùng chung biểu mẫu `[data-feedback-form]` trong `script.js`; phản hồi luôn gắn với phần mềm được chọn.
- Hiện chưa có backend: biểu mẫu kiểm tra dữ liệu, tạo mã tham chiếu riêng (`HTS`/`HAU`/`HAVS-YYMMDD-XXXX`), soạn sẵn nội dung rồi mở email (`mailto:`) hoặc sao chép để gửi qua Zalo. HAVS trả lời trực tiếp qua email/Zalo người gửi để lại.
- Khi kết nối backend (Supabase/Worker…), thay bước gửi trong `setupFeedbackForm` bằng lời gọi API và giữ nguyên payload/mã tham chiếu; khi đó mới bật tra cứu trạng thái trực tuyến.

## Theo dõi lượt tải

- Mở `scripts/download-stats.html` trực tiếp bằng trình duyệt (double-click hoặc kéo vào cửa sổ trình duyệt), bấm **Làm mới** để lấy số liệu mới nhất.
- Công cụ đọc GitHub Releases API của từng kho trong `APPS` (mảng cấu hình trong file HTML), hiển thị tổng lượt tải, lượt tải từng phiên bản và từng tệp. Tổng không tính các tệp kiểm tra `.sha256`/`.sha512`/`.sig`…
- GitHub API công khai giới hạn 60 lượt gọi/giờ/IP; kết quả gần nhất được lưu trong `localStorage` để dùng tạm khi hết lượt hoặc mất mạng.
- Thêm ứng dụng mới: thêm một mục `{ slug, name, tagline, icon }` vào mảng `APPS` trong `scripts/download-stats.html` (repo GitHub phải cùng tên `slug` dưới tài khoản `havsapp`).

## Cập nhật khi có phiên bản mới

1. Đăng tệp `.zip` và `.zip.sha256` lên kho phát hành tương ứng (`havsapp/havs-text-search` hoặc `havsapp/havs-audio`) (Releases) — ví dụ `Havs-Text-Search-<phiên bản>-experience-windows-x64.zip` cho bản trải nghiệm.
2. Cập nhật trong `index.html` gốc (mục phần mềm: phiên bản, dung lượng, SHA-256 rút gọn, URL tải) và trong trang riêng `havs-text-search/index.html` hoặc `havs-audio/index.html`: URL tải, dung lượng, mã SHA-256, số ngày trải nghiệm, JSON-LD.
3. **Không công bố giá bán ở bất kỳ đâu công khai** (release notes, website, README, JSON-LD `price`/`offers`, UI): giá chỉ trao đổi riêng qua Zalo/email. Trước khi commit/push chạy `pwsh ./scripts/check-no-price.ps1` (workflow `Check no public price` cũng tự kiểm tra).
4. Commit và push nhánh `main`; GitHub Pages tự triển khai. Kiểm tra link tải trả 200 và SHA-256 khớp ở 3 nơi: tệp `.zip.sha256`, ghi chú phát hành GitHub, trang web.
