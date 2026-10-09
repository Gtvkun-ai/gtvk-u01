// Nhật ký dùng dữ liệu tĩnh ở v0.5: không có CMS/backend hay ngày đăng giả.
// Thêm một phần tử vào mảng là có một bài mới, không cần thêm cửa/bản đồ.
export const JOURNAL = [
  {
    id: 'white-space',
    index: '001',
    tag: 'WORLD',
    title: 'Một khoảng trắng để bắt đầu',
    excerpt: 'Vì sao portfolio này là một nơi có thể đi dạo.',
    paragraphs: [
      'White Space bắt đầu từ một câu hỏi: làm sao để giới thiệu những thứ mình tạo ra mà không biến chúng thành danh sách liên kết?',
      'Câu trả lời thử nghiệm là một khoảng trắng thật rộng. Đi đến gần vật thể, người xem mới thấy một mẩu nội dung xuất hiện.',
    ],
  },
  {
    id: 'footprints',
    index: '002',
    tag: 'INTERACTION',
    title: 'Dấu chân biết dẫn đường',
    excerpt: 'Một cách chỉ đường mà không cần minimap.',
    paragraphs: [
      'Dấu chân chỉ hiện trong vùng nhỏ phía trước nhân vật. Khi bước qua, chúng tan đi và không xuất hiện lại trong lượt chơi.',
      'Hệ thống hướng dẫn thử dự đoán hướng di chuyển chéo, đồng thời giữ một chút quán tính để không chuyển mục tiêu quá đột ngột.',
    ],
  },
  {
    id: 'awakening',
    index: '003',
    tag: 'VISUAL',
    title: 'Một cánh cửa được nhớ ra',
    excerpt: 'Những thay đổi ở bản White Space v0.4.',
    paragraphs: [
      'Các cánh cửa hiện dần khi người chơi đến gần. Trong khung cửa là một mảnh màu sắc gợi nhớ đến thế giới bên kia.',
      'Hiệu ứng chuyển cảnh làm khoảng trắng phủ lên màn hình trước khi đưa người chơi vào Ashes hoặc Eris.',
    ],
  },
];

export function findJournalEntry(id) {
  return JOURNAL.find((entry) => entry.id === id) ?? null;
}
