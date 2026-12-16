// ĐỊNH NGHĨA ART PIXEL CHO WHITE SPACE v0.7
//
// Tất cả sprite được vẽ trên lưới pixel gốc, không dùng ảnh nền map lớn.
// Có thể thay từng PNG bằng art tự vẽ hoặc AI đã cleanup mà KHÔNG sửa world/game logic.
// Chiều rộng/cao ở đây tính theo pixel thế giới (sprite PNG phóng lên đúng 2 lần).
export const MEMORY_ART = Object.freeze({
  doorField: { path: 'assets/memory/sprites/door-field.png', width: 64, height: 92, bottomOffset: 6 },
  doorConstellation: { path: 'assets/memory/sprites/door-constellation.png', width: 64, height: 92, bottomOffset: 6 },
  doorPlain: { path: 'assets/memory/sprites/door-plain.png', width: 64, height: 92, bottomOffset: 6 },
  bulletin: { path: 'assets/memory/sprites/bulletin.png', width: 72, height: 60, bottomOffset: 10 },
  archive: { path: 'assets/memory/sprites/archive.png', width: 68, height: 68, bottomOffset: 10 },
  profile: { path: 'assets/memory/sprites/profile.png', width: 64, height: 64, bottomOffset: 7 },
  footprint: { path: 'assets/memory/sprites/footprint.png', width: 10, height: 10, bottomOffset: 0 },
});

export function getMemoryArtKey(item) {
  if (item.kind === 'memory-door') {
    if (item.memoryPreview === 'field') return 'doorField';
    if (item.memoryPreview === 'constellation') return 'doorConstellation';
    return 'doorPlain';
  }
  if (item.kind === 'bulletin') return 'bulletin';
  if (item.kind === 'archive') return 'archive';
  if (item.kind === 'profile') return 'profile';
  return null;
}

// Cửa featured chỉ biết preview/style theo data. Không hề phụ thuộc 'ashes-door' hay 'eris-door'.
export function getMemoryArtSources() {
  return Object.fromEntries(Object.entries(MEMORY_ART).map(([key, spec]) => [key, spec.path]));
}

// Hỗ trợ unit test bằng canvas mock. Nếu chưa có asset mới, renderer dùng fallback Canvas.
export function drawMemoryArt(ctx, item, assets, elapsed = 0) {
  const key = getMemoryArtKey(item);
  const spec = key && MEMORY_ART[key];
  const image = key && assets?.[key];
  if (!spec || !image) return false;
  const yBob = item.kind === 'profile' ? Math.round(Math.sin(elapsed * 1.2) * 2) : 0;
  // Không lấy tọa độ camera làm vị trí vẽ, vì renderMuseum đã nằm trong world transform.
  const x = Math.round(item.x - spec.width / 2);
  const y = Math.round(item.y + spec.bottomOffset - spec.height + yBob);
  ctx.drawImage(image, x, y, spec.width, spec.height);
  return true;
}
