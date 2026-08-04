# GTVK Museum MVP

Một trang chủ dạng bảo tàng pixel nhỏ, dùng HTML/CSS/JavaScript thuần.

## Chạy thử

Mở trực tiếp `index.html`, hoặc chạy local server:

```bash
python3 -m http.server 8080
```

Sau đó mở `http://localhost:8080`.

## Điều khiển

- `WASD` hoặc phím mũi tên: di chuyển
- `E` hoặc `Enter`: tương tác
- Click trực tiếp vào hiện vật: mở nội dung
- `Escape`: đóng panel
- Mobile có D-pad và nút `E`

## Cấu trúc

```text
gtvk-museum-mvp/
├── index.html
├── styles.css
├── script.js
├── README.md
├── run.sh
├── run.bat
└── assets/
    ├── museum-map.svg
    ├── character-placeholder.svg
    └── favicon.svg
```

## Chỉnh map

Thay file `assets/museum-map.svg`. Giữ tỉ lệ `16:9`.

Sau đó chỉnh vị trí exhibit trong `index.html`:

```html
style="--left:24%;--top:69%"
```

Và chỉnh vị trí tương tác tương ứng trong `script.js`:

```js
const EXHIBIT_POSITIONS = {
  ashes: { x: 24, y: 69, radius: 17 }
};
```

## Thay nhân vật

Thay `assets/character-placeholder.svg` bằng asset thật, hoặc sửa `.player img` trong `styles.css` để dùng sprite sheet.

## Chỉnh giới hạn di chuyển

Trong `script.js`:

```js
const PLAYER_CONFIG = {
  speed: 22,
  minX: 8,
  maxX: 92,
  minY: 35,
  maxY: 84
};
```

## Sửa nội dung

Chỉnh object `EXHIBIT_DATA` trong `script.js`.

Các link `#` hiện là placeholder. Thay bằng GitHub, CV, devlog và gameplay thật.
