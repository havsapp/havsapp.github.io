# havsapp.github.io

Trang giới thiệu **Havs Text Search** — phần mềm tìm kiếm tài liệu PDF, Word, Excel trên Windows.

- Trang: <https://havsapp.github.io>
- Bản tải về (zip + SHA-256): <https://github.com/havsapp/havs-text-search/releases>
- Mã nguồn ứng dụng: kho riêng tư của MiERP (không nằm trong kho này).

## Cấu trúc

- `index.html`, `styles.css`, `script.js` — trang tĩnh, không cần bước build.
- `assets/` — icon, font Be Vietnam Pro (OFL), ảnh chụp màn hình, ảnh chia sẻ mạng xã hội.
- `.nojekyll` — tắt xử lý Jekyll để phục vụ nguyên trạng tệp tĩnh.

## Cập nhật khi có phiên bản mới

1. Đăng tệp `.zip` và `.zip.sha256` lên kho `havsapp/havs-text-search` (Releases).
2. Cập nhật trong `index.html`: URL tải, dung lượng, mã SHA-256 (các chỗ đang ghi `v1.3.0`, `{{...}}` đã được thay bằng giá trị thật), số ngày dùng thử và ghi chú phiên bản.
3. Cập nhật `softwareVersion` trong JSON-LD và `lastmod` trong `sitemap.xml` nếu cần.
4. Commit và push lên nhánh `main`; GitHub Pages tự triển khai.
