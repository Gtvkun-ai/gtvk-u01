// Nội dung giới thiệu tác phẩm trong White Space.
// Mỗi cửa chỉ tham chiếu memoryId: không nhét văn bản portfolio vào game-core.
// Đường dẫn demo dùng world có thật trong project; chưa có URL GitHub đáng tin thì để links rỗng.
export const MEMORIES = {
  ashes: {
    id: 'ashes',
    type: 'project',
    edition: 'TÁC PHẨM / 01',
    title: 'Ashes of a Dying World',
    subtitle: 'Một thế giới đang thành hình.',
    summary: 'Một lát cắt game RPG 2D: nhân vật Hyou có thể đi qua bản đồ, giữa thảm cỏ và những tán cây. Đây là bản demo đang phát triển, không phải một trò chơi hoàn chỉnh.',
    details: [
      'Bản đồ ngoài trời sử dụng art và sprite đã có trong repo.',
      'Có điều khiển nhân vật, animation và các tương tác cơ bản.',
      'Mở cửa để tự bước vào thế giới thay vì chỉ xem ảnh giới thiệu.',
    ],
    status: 'PROTOTYPE',
    mediums: ['Game 2D', 'Pixel art', 'Exploration'],
    cover: { kind: 'image', src: 'assets/ashes/field-01.png', alt: 'Bản đồ đồng cỏ từ demo Ashes of a Dying World' },
    worldId: 'ashes',
    links: [],
  },
  eris: {
    id: 'eris',
    type: 'project',
    edition: 'THỬ NGHIỆM / 02',
    title: 'Eris',
    subtitle: 'Một lời đối thoại chưa kết thúc.',
    summary: 'Không gian giới thiệu ý tưởng trợ lý AI có trí nhớ, khả năng quan sát và công cụ. Bản trong portfolio hiện chỉ là phòng mô phỏng với terminal mẫu, chưa kết nối hệ thống Eris thực.',
    details: [
      'Các node trong phòng gợi mở Memory, Observer và Tools.',
      'Có terminal thử nghiệm để tương tác với câu trả lời mô phỏng.',
      'Một hướng nghiên cứu đang tiếp tục, không phải bản demo AI hoàn chỉnh.',
    ],
    status: 'EXPERIMENT',
    mediums: ['AI agent', 'Interaction', 'Prototype'],
    cover: { kind: 'constellation', alt: 'Minh họa trừu tượng cho không gian Eris' },
    worldId: 'eris',
    links: [],
  },
};

// Khi thêm dự án, thêm bản ghi ở đây và một item có memoryId tương ứng trong WORLD_DEFS.
export function findMemory(id) {
  return MEMORIES[id] ?? null;
}
