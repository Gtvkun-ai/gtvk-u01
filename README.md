# GTVK Memory World — White Space v0.5

Portfolio tương tác giữa khoảng trắng. Giữ thế giới Hyou / Ashes / Eris của v0.4, thêm giao diện đọc ký ức từ nội dung khai báo bằng dữ liệu. **Không cần AI art mới.**

## Chạy thử

```bash
python -m http.server 8080
```

Truy cập `http://localhost:8080`.

- WASD / phím mũi tên để đi, `E` / Enter để tương tác.
- Đến gần cửa Ashes hoặc Eris: `E` mở trang giới thiệu → bấm **Bước vào demo** để chuyển world. Esc hoặc nút × để đóng.
- Đi sang trái gặp bảng tin: `E` để đọc các ghi chép theo danh sách.
- Đi chếch lên trái từ spawn gặp khung ký ức: `E` xem thông tin về người làm.
- Trên điện thoại dùng D-pad và nút `E`.

## Chỉnh nội dung

```text
src/content/memories.js  # Ashes/Eris, ảnh preview, những điều mô tả và link (nếu có)
src/content/profile.js   # Tên tác giả, giới thiệu bản thân, liên hệ (hiện chưa có URL)
src/content/journal.js   # Bài viết/nhật ký, thêm vào JOURNAL[] không cần sửa map
src/content/catalog.js   # Ánh xạ memoryId tới loại nội dung
```

Trong `src/game-core.js`, object trong `WORLD_DEFS.museum` có `memoryId` tương ứng. Để thêm một dự án mới, cần thêm dữ liệu trong `memories.js` và một object/cửa đặt vào world. Hệ thống hiện chưa tự đặt vị trí cho cửa mới và **chưa có CMS/backend**.

## Kiến trúc

- `src/runtime/memory-panel.js`: panel DOM tạo bằng `textContent` thay vì chèn HTML từ dữ liệu; hỗ trợ nút đóng, Esc, Tab và CTA.
- `src/runtime/game-runtime.js`: khi ở Museum, chỉ mở trang ký ức lần đầu; nút CTA mới gọi lại tương tác vào world, giữ fade của v0.4.
- `src/runtime/input.js`: khóa WASD khi panel mở, tránh di chuyển Hyou phía sau nội dung.
- `src/worlds/museum-renderer.js`: khung ký ức khuyết nay là prop tác giả, không còn đè lên sprite.

Thử `npm test`. Các nội dung hiện có chỉ mô tả những chức năng có mặt trong chính repo này; bạn cần sửa phần profile và thêm link GitHub thật trước khi phát hành.
