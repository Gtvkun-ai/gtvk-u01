# GTVK Memory World — v0.7 Pixel Art Kit

Portfolio đi dạo giữa White Space. v0.6 giữ Hyou, Ashes, Eris và hiệu ứng chuyển cảnh; bổ sung **kho lưu trữ có tìm kiếm/lọc, feed nhật ký và ba vị trí cửa nổi bật quản lý bằng dữ liệu**. Chưa cần backend hoặc pixel art mới.

## Chạy thử

```bash
python -m http.server 8080
```

Mở `http://localhost:8080`. Di chuyển WASD/phím mũi tên, tương tác `E`/Enter; đóng khung đọc bằng `Esc` hoặc nút ×. Di chuyển bằng D-pad trên điện thoại.

Từ nơi Hyou xuất hiện:

- **Đi lên:** cửa Ashes → xem giới thiệu → chọn “Bước vào demo”.
- **Đi phải:** cửa Eris → xem giới thiệu → vào demo mô phỏng.
- **Đi trái:** bảng tin → đọc các ghi chép, bài mới nằm đầu danh sách.
- **Đi chéo lên trái:** vật thể giới thiệu tác giả.
- **Đi xuống:** xấp hồ sơ **KHO LƯU TRỮ** → tìm kiếm, lọc Tác phẩm/Ghi chép, xem chi tiết. Dấu chân mờ cũng dẫn hướng xuống.

Trong Archive, dự án có demo chỉ được mở khi bạn tới **đúng cánh cửa** của nó trên map; mở thông tin từ kho không dịch chuyển Hyou tới một cửa ở xa.

## Thêm repo mà không sửa map

Mở **`src/content/memories.js`**. Thêm một object mới vào `MEMORIES`:

```js
'my-project': {
  id: 'my-project',
  type: 'project',
  featured: false,                 // Chỉ nằm trong Archive.
  title: 'Tên dự án thật',
  summary: 'Một vài câu nói dự án này làm gì.',
  status: 'WORK IN PROGRESS',
  mediums: ['JavaScript', 'Web'],
  details: ['Một tính năng đã làm được', 'Một điểm kỹ thuật nổi bật'],
  links: [
    { label: 'GitHub', url: 'https://github.com/USER/REPO' },
  ],
},
```

Đường dẫn mẫu phải được thay bằng **link có thật** trước khi public. Không cần `worldId` nếu repo không có demo trong Memory World. Nếu không có ảnh, viewer dùng hình placeholder mặc định. Để ảnh preview, đặt ảnh trong `assets/` rồi thêm:

```js
cover: { kind: 'image', src: 'assets/my-project/cover.png', alt: 'Ảnh dự án' },
```

**`featured: true`** (cùng `featuredOrder: 1`, `2`, `3`...) đưa dự án vào một trong **tối đa 3 slot cửa nổi bật**; chuyển cửa theo dữ liệu. Nếu dự án chưa có demo tích hợp, cửa vẫn mở trang giới thiệu chứ không tự tạo world giả. Muốn thêm demo game mới, phải tích hợp renderer/world thật và khai báo spawn tại `src/content/featured-layout.js`.

Các dự án không được featured vẫn ở trong Archive. Nếu hơn ba dự án có `featured: true`, chỉ ba dự án đứng đầu theo `featuredOrder` xuất hiện thành cửa; các dự án còn lại vẫn tìm thấy trong kho.

## Thêm bản tin / devlog

Mở **`src/content/journal.js`**, thêm phần tử cuối mảng `JOURNAL`:

```js
{
  id: 'devlog-moi',
  index: '004',
  tag: 'DEVLOG',
  title: 'Một bước tiến mới',
  excerpt: 'Nói ngắn gọn thay đổi lần này.',
  paragraphs: ['Nội dung đoạn 1.', 'Nội dung đoạn 2.'],
  // publishedAt: '2026-10-09', // Chỉ điền nếu đó là ngày đăng THẬT.
},
```

Không cần tạo cửa hoặc sửa UI: bài xuất hiện trong Nhật ký và Kho lưu trữ. Có ngày thật thì sắp theo ngày giảm dần; bài chưa có ngày được xếp theo thứ tự thêm vào file (mới ở trên trong nhóm bài chưa ngày).

## Cấu trúc quan trọng

```text
src/content/
  memories.js          # Dữ liệu dự án — SỬA KHI THÊM REPO
  journal.js           # Bản tin — SỬA KHI THÊM BÀI
  profile.js           # Thông tin tác giả (hiện chưa tự điền thông tin thật)
  registry.js          # Gộp nội dung, chuẩn hóa archive
  content-schema.js    # Validate ID, trường bắt buộc, URL và ngày
  content-queries.js   # Tìm kiếm không dấu, lọc, featured, feed nhật ký
  featured-layout.js   # Ba vị trí cửa cố định, spawn demo và vị trí quay về
  catalog.js           # Ánh xạ memoryId của map tới registry
src/worlds/museum-renderer.js   # Vẽ props/cửa từ dữ liệu (không nạp nội dung text)
src/runtime/memory-panel.js     # Giao diện đọc, tìm kiếm/lọc Archive
src/game-core.js                # Logic game + tương tác, không chứa nội dung repo
```

**Luật dependency:** `content/*` không import `game-core.js`; map/renderer chỉ dùng `memoryId` và cấu hình slot; nội dung văn bản không được chép vào renderer. Thêm repo bình thường chỉ sửa `memories.js`; thêm tin chỉ sửa `journal.js`.

## Kiểm thử / giới hạn

```bash
npm test
```

CI test dữ liệu, lọc/tìm kiếm, cập nhật featured/return spawn, panel DOM và tương tác Ashes/Eris. Site vẫn là HTML/CSS/JS tĩnh: **cập nhật nội dung phải sửa repo rồi deploy lại**, chưa có CMS, GitHub API hay cập nhật realtime. `profile.js` và những URL thật vẫn cần bạn điền trước khi public.

## v0.7 — Bộ pixel art của White Space

v0.7 thay các placeholder Canvas ở White Space bằng **7 PNG pixel art có nền trong suốt**, cùng bộ thông số hiển thị. Không vẽ lại map, không làm dày White Space, không ảnh hưởng nội dung Archive v0.6.

| Sprite | Pixel gốc | Hiển thị trong game | Vai trò |
| --- | --- | --- | --- |
| `door-field.png` | 32×46 | 64×92 | Cửa ký ức đồng cỏ (Ashes) |
| `door-constellation.png` | 32×46 | 64×92 | Cửa ký ức tinh tú (Eris) |
| `door-plain.png` | 32×46 | 64×92 | Cửa dự án featured khác |
| `bulletin.png` | 36×30 | 72×60 | Bảng tin / nhật ký |
| `archive.png` | 34×34 | 68×68 | Kho lưu trữ |
| `profile.png` | 32×32 | 64×64 | Khung giới thiệu tác giả |
| `footprint.png` | 10×10 | 10×10 | Dấu chân quay theo hướng đi |

**Xem art anchor:** `assets/memory/preview/style-anchor-v07.png`. Chỉ là một ảnh tham khảo phong cách, **không phải map nền** và không cần tải khi chạy trang.

**Tạo lại PNG bằng code:**

```bash
python -m pip install Pillow
python tools/build_memory_sprites.py
```

- File tạo art: `tools/build_memory_sprites.py` (chú thích tiếng Việt, vẽ pixel trực tiếp, không dùng filter mosaic).
- File đăng ký kích thước/đường dẫn: `src/runtime/memory-art.js`.
- File nạp asset: `src/runtime/assets.js`.
- File vẽ: `src/worlds/museum-renderer.js` (fallback Canvas nếu thiếu sprite trong mock/test).
- File nguồn hình gốc: `assets/memory/sprites/`; sửa PNG bằng Aseprite/Piskel cũng được. **Không phải chỉnh `game-core.js` để thay sprite**.

**Nguyên tắc art:** nền White Space vẫn trắng; outline xám xanh mỏng, rất ít sắc độ, không có cột đá/khung cung điện. Cửa luôn có một góc khuyết để tạo nhận diện. Nội dung bên trong cửa khác màu, nhưng cùng kích thước khung. Hyou màu xanh là trung tâm của khung hình.

**Thêm dự án featured mới:** đăng ký `memoryPreview: 'field' | 'constellation' | 'plain'` trong `src/content/memories.js`. Nếu cần phong cách khác, hãy thêm PNG và một khóa mới vào `src/runtime/memory-art.js` và `getMemoryArtKey`, không sửa cơ chế camera, chuyển world hay content registry.
