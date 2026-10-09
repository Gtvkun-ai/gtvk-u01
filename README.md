# GTVK Memory World — White Space v0.4

Một portfolio đi dạo giữa khoảng trắng. Bản thử này cố tình **chưa dùng art AI**: điểm nhấn, sương, dấu chân và cửa đều được dựng bằng Canvas để kiểm tra trải nghiệm trước khi sản xuất pixel art.

## Chạy thử

```bash
python -m http.server 8080
```

Vào `http://localhost:8080`. Dùng `WASD` hoặc các phím mũi tên để đi; `E` hoặc `Enter` để tương tác. Trên điện thoại dùng D-pad và nút E.

## Khám phá ba tầng hiệu ứng

- **Tầng 1 — Nhịp mở đầu:** quanh khu spawn có một "khung ký ức khuyết" nổi rất nhẹ, nền sương và hạt bụi cực thưa. Dấu chân lẻ nhịp, không đều như đường debug.
- **Tầng 2 — Ký ức thức tỉnh:** khi đến gần một cánh cửa hoặc bảng tin, vật thể hiện dần rồi gợn sóng nhẹ **một lần**. Cửa Ashes có một dải đồng cỏ pixel mờ, Eris có một bầu trời sao pixel nhỏ.
- **Tầng 3 — Bước qua ký ức:** khi đứng gần cửa bấm E, màn hình phủ trắng; đúng đỉnh fade mới chuyển world, sau đó màu của Ashes/Eris xuất hiện. Đi ngược về Museum cũng vậy.

Từ spawn: đi **lên** đến Ashes, đi **phải** đến Eris, đi **trái** đến bảng tin. Các vật thể xa bị che bởi khoảng trắng, dấu chân chỉ hiện một cụm nhỏ trước Hyou và phai sau khi đi qua.

## Vị trí code

```text
src/game-core.js                    # Data world, tương tác, vị trí spawn, trạng thái "awakened".
src/worlds/memory-footprints.js      # Dấu chân động, chéo, quán tính mục tiêu, lệch pixel ổn định.
src/worlds/museum-renderer.js        # Canvas scene: relic, haze, preview cửa, hiệu ứng gợn.
src/runtime/memory-transition.js     # Timeline chuyển cảnh thuần dữ liệu và overlay.
src/runtime/game-runtime.js         # Gắn transition vào game loop, khóa input trong fade.
script.js                            # Ẩn HUD/prompt tạm thời trong lúc chuyển cảnh.
tests/                               # Kiểm tra game, khám phá, dấu chân và transition.
```

Kiểm tra: `npm test`. Vẫn giữ nguyên sprite Hyou, phần chơi thử Ashes và Eris. Đây chưa phải một hệ thống cập nhật tin/repo tự động; preview bên trong mỗi cửa hiện là placeholder có dữ liệu màu riêng.
