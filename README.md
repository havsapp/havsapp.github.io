# havsapp.github.io

Trang chủ **HAVS** — kho phần mềm dùng thử cho Windows. Mỗi phần mềm có một trang riêng.

- Trang chủ (cổng nhiều phần mềm): <https://havsapp.github.io/>
- Havs Text Search: <https://havsapp.github.io/havs-text-search/>
  · Bản tải về (zip + SHA-256): <https://github.com/havsapp/havs-text-search/releases>
- HAVS Audio: <https://havsapp.github.io/havs-audio/>
  · Bản tải về (zip + SHA-256): <https://github.com/havsapp/havs-audio/releases>
- Liên hệ: Zalo [0982 958 730](https://zalo.me/0982958730) · Email <mierpmta2024@gmail.com>

## Cấu trúc

```text
index.html                  Trang chủ HAVS — danh mục phần mềm dùng thử
havs-text-search/index.html Trang riêng của Havs Text Search (tính năng, ảnh, tải về, FAQ)
havs-audio/index.html       Trang riêng của HAVS Audio (văn bản → giọng nói 48 kHz)
styles.css, script.js       CSS và JS dùng chung (đường dẫn tuyệt đối từ gốc)
assets/                     icon + logo HAVS (nguồn: assets/havs-logo.svg, PNG xuất từ đó), icon HAVS Audio, font Be Vietnam Pro (OFL), ảnh chụp, ảnh OG
  screenshots/              Chỉ dùng ảnh mẫu/tổng hợp đã kiểm duyệt (havs-text-search: hero.png, excel-preview.png, settings.png; HAVS Audio: havs-audio-*.png)
robots.txt, sitemap.xml     SEO
.nojekyll                  Tắt xử lý Jekyll để phục vụ nguyên trạng tệp tĩnh
```

## Thêm phần mềm mới

1. Tạo thư mục `ten-phan-mem/index.html` (chép từ `havs-text-search/index.html` rồi sửa nội dung; cập nhật `canonical`, `og:url`, JSON-LD).
2. Trong `index.html` ở gốc: đổi thẻ "Phần mềm tiếp theo" thành thẻ phần mềm mới (hoặc thêm thẻ vào `.hub-products-grid`).
3. Thêm URL vào `sitemap.xml` và giữ ảnh mới trong `assets/screenshots/` (chỉ ảnh đã kiểm duyệt, không có tài liệu thật).
4. Commit và push nhánh `main`; GitHub Pages tự triển khai.

## Cập nhật khi có phiên bản mới

1. Đăng tệp `.zip` và `.zip.sha256` lên kho phát hành tương ứng (`havsapp/havs-text-search` hoặc `havsapp/havs-audio`) (Releases).
2. Cập nhật trong `index.html` gốc (mục phần mềm: phiên bản, dung lượng, SHA-256 rút gọn, URL tải) và trong trang riêng `havs-text-search/index.html` hoặc `havs-audio/index.html`: URL tải, dung lượng, mã SHA-256, số ngày dùng thử, JSON-LD.
3. Commit và push nhánh `main`; GitHub Pages tự triển khai. Kiểm tra link tải trả 200 và SHA-256 khớp ở 3 nơi: tệp `.zip.sha256`, ghi chú phát hành GitHub, trang web.
