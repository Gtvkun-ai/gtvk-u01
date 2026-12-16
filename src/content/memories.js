// Nội dung giới thiệu tác phẩm trong Editorial Portfolio và White Space.
// Mỗi cửa chỉ tham chiếu memoryId: không nhét văn bản portfolio vào game-core.
export const MEMORIES = {
  ashes: {
    id: 'ashes',
    featured: true,
    featuredOrder: 1,
    accent: '#8fa895',
    memoryPreview: 'field',
    type: 'project',
    edition: 'TÁC PHẨM / 03',
    title: 'Ashes of a Dying World',
    subtitle: 'Tàn Sinh — Thế giới RPG 2D giàu ánh sáng và sự hồi sinh.',
    summary: 'Dự án RPG 2D pixel art xoay quanh nguyên lý thị giác "thế giới đủ đẹp để sự mất mát trở nên có ý nghĩa". Bao gồm bản đồ đồng cỏ sống động, điều khiển nhân vật Hyou, hệ thống HUD sắc nét và bản demo chơi thử trực tiếp ngay trong Memory World.',
    details: [
      'Kiến trúc gameplay trên Godot C# tách biệt rõ dữ liệu thế giới, tương tác và tầng hiển thị.',
      'Ngôn ngữ thị giác & UI thủ công (pixel-integer grid, daylight/night HUD, thanh trạng thái rõ ràng).',
      'Có bản demo tương tác ngay trong portfolio: bước qua cánh cửa White Space để tự điều khiển Hyou.',
    ],
    status: 'PLAYABLE DEMO',
    mediums: ['Godot C#', 'Pixel Art', '2D RPG', 'UI System'],
    cover: {
      kind: 'image',
      src: 'assets/showcase/ashes-concept-art.png',
      alt: 'Concept art phong cảnh thế giới Ashes of a Dying World',
    },
    worldId: 'ashes',
    links: [
      { label: 'GitHub · ashes-of-a-dying-world', url: 'https://github.com/Gtvkun-ai/ashes-of-a-dying-world' },
    ],
  },
  eris: {
    id: 'eris',
    featured: true,
    featuredOrder: 2,
    accent: '#9c9ab8',
    memoryPreview: 'constellation',
    type: 'project',
    edition: 'AI AGENT / 02',
    title: 'Eris',
    subtitle: 'Desktop Companion, Autonomous AI Agent & 3D Studio Engine.',
    summary: 'Sinh thể số đồng hành trên Windows kết hợp thân thể Live2D Cubism Native (60 FPS), mô hình tâm lý INFJ 4 pha, giọng nói ElevenLabs v3 lip-sync thời gian thực và năng lực AI Agent hiện đại (MCP Stdio, SKILL.md, Machine Tools kèm phê duyệt Human-in-the-Loop).',
    details: [
      'Kiến trúc Multi-Runtime IPC (UDP 4242/4252) nối Godot 4 C# Shell, Python Orchestrator và Live2D OpenGL.',
      'Hệ thống AI Agent chuẩn hoá: ToolRegistry, Markdown Skills (SKILL.md) và MCP Stdio Bridge an toàn.',
      'Tích hợp trực tiếp ngay trên trang web này: trò chuyện với Eris Live2D + giọng nói tiếng Việt thời gian thực.',
    ],
    status: 'FLAGSHIP v1.0',
    mediums: ['Python / C#', 'Live2D Cubism', 'MCP & SKILL.md', 'ElevenLabs Voice'],
    cover: {
      kind: 'image',
      src: 'assets/showcase/eris-illustration.png',
      alt: 'Minh họa nhân vật Eris — AI Companion & Live2D',
    },
    worldId: 'eris',
    links: [
      { label: 'GitHub · eris', url: 'https://github.com/Gtvkun-ai/eris' },
    ],
  },
  anima: {
    id: 'anima',
    featured: false,
    accent: '#6f856b',
    type: 'project',
    edition: 'TÁC PHẨM / 01',
    title: 'ANIMA',
    subtitle: 'Thế giới HD-2D địa hình 3D & hệ sinh thái phân lớp.',
    summary: 'Đồ án game HD-2D xây dựng trên Godot 4.7 (Forward+, Jolt Physics), kết hợp chiều sâu địa hình Terrain3D với nhân vật sprite 2D/billboard và thảm thực vật phân tầng. Khu vực Whispering Fields sử dụng 4 vùng địa hình 256×256 cùng hơn 9.200 cụm cỏ MultiMesh.',
    details: [
      'Pipeline Terrain3D native (.res) với height/control/color map và 4 vật liệu địa hình procedural pha trộn mượt.',
      'Tối ưu hiệu năng hiển thị bằng MultiMesh phân vùng (9.220 cụm cỏ, cỏ bờ nước, đá) bám chính xác cao độ địa hình.',
      'Thiết kế nhiều phân khu liên thông (Hikaru Farm, Morning Mist Village, Traveler Outpost, Whispering Fields).',
    ],
    status: 'ACTIVE · HD-2D',
    mediums: ['Godot 4.7', 'Terrain3D', 'Forward+ / Jolt', 'HD-2D'],
    cover: {
      kind: 'image',
      src: 'assets/showcase/anima-whispering-fields.png',
      alt: 'Sơ đồ địa hình và vật liệu Whispering Fields từ dữ liệu map thật của ANIMA',
    },
    links: [
      { label: 'GitHub · anima', url: 'https://github.com/Gtvkun-ai/anima' },
    ],
  },
  relic: {
    id: 'relic',
    featured: false,
    accent: '#8c7a62',
    type: 'project',
    edition: 'BACKEND / 04',
    title: 'RELIC — Collectible Vault',
    subtitle: 'Limited-Edition E-Commerce · Evolutionary Modular Monolith → Microservices.',
    summary: 'Nền tảng thương mại điện tử đồ sưu tầm ấn bản giới hạn xây dựng bằng Java 21, Spring Boot 4.1, Spring Modulith 2.1 và Spring AI 2.0, tích hợp thanh toán VNPay IPN, xử lý bất đồng bộ RabbitMQ/Kafka và 150 integration tests trên Testcontainers.',
    details: [
      'Kiến trúc Modular Monolith tiến hóa sang Microservices với Spring Modulith 2.1 và PostgreSQL 17 (Flyway V1–V19).',
      'Hệ thống phân tán thực chiến: Redis 8 Fail-Open cache, RabbitMQ 4, Apache Kafka analytics, GraphQL & JasperReports 7 PDF.',
      'Độ tin cậy cao: tích hợp VNPay IPN + QueryDR cùng bộ 150 kiểm thử tự động chạy trên Testcontainers.',
    ],
    status: 'ENTERPRISE JAVA',
    mediums: ['Java 21', 'Spring Boot 4.1', 'Kafka / RabbitMQ', 'Testcontainers'],
    cover: { kind: 'portrait-placeholder', alt: 'Hồ sơ kiến trúc RELIC' },
    links: [
      { label: 'GitHub · relic', url: 'https://github.com/Gtvkun-ai/relic' },
    ],
  },
  'happyfish-abyss': {
    id: 'happyfish-abyss',
    featured: false,
    accent: '#5f8799',
    type: 'project',
    edition: 'SIMULATION / 05',
    title: 'HappyFish Abyss',
    subtitle: 'Mô phỏng bể sinh thái cá 2D khắc nghiệt bằng Spine 3.8.99 WebGL.',
    summary: 'Game mô phỏng hệ sinh thái 2D chạy thuần trên trình duyệt (kể cả offline file:///) với 20 loài cá Spine WebGL: chu kỳ Ngày/Đêm, O₂, NH₃, nhiệt độ, đàn Boids, Utility AI săn mồi, địa hình hang động và biên niên sử cá thể.',
    details: [
      'Render hoạt ảnh xương mượt bằng Spine 3.8.99 WebGL kết hợp 4 bản đồ địa hình có vùng môi trường cục bộ.',
      'Mô phỏng sinh học & AI đa tầng: Boids schooling, Utility AI, độc tố, hang trú ẩn, sinh sản và chuỗi thức ăn.',
      'Đóng gói offline gọn nhẹ không cần build server hay framework nặng.',
    ],
    status: 'PLAYABLE WEBGL',
    mediums: ['JavaScript', 'Spine WebGL', 'Boids & Utility AI', 'Simulation'],
    cover: {
      kind: 'image',
      src: 'assets/showcase/happyfish-abyss.png',
      alt: 'Bộ sưu tập 20 loài cá Spine WebGL trong HappyFish Abyss',
    },
    links: [
      { label: 'GitHub · happyfish-abyss', url: 'https://github.com/Gtvkun-ai/happyfish-abyss' },
    ],
  },
  brewlite: {
    id: 'brewlite',
    featured: false,
    accent: '#7c6f64',
    type: 'project',
    edition: 'FULL-STACK / 06',
    title: 'BrewLite',
    subtitle: 'Mobile-first PWA gọi món & thanh toán quán cà phê — Requirements to Deployment.',
    summary: 'Đồ án Công nghệ Phần mềm (ĐH Sài Gòn) xây dựng trọn quy trình từ phân tích yêu cầu tới triển khai production: Frontend Next.js PWA, Backend NestJS, PostgreSQL (Prisma ORM), đóng gói Docker và deploy Cloud HTTPS.',
    details: [
      'Thiết kế Mobile-first PWA tối ưu tốc độ đặt món giờ cao điểm và giảm sai sót order tại quầy.',
      'Full-stack TypeScript đồng nhất giữa Next.js và NestJS + Prisma ORM trên PostgreSQL.',
      'Triển khai trực tuyến tại brewlite-a2.vercel.app với quy trình Docker & CI rõ ràng.',
    ],
    status: 'DEPLOYED LIVE',
    mediums: ['TypeScript', 'Next.js PWA', 'NestJS', 'PostgreSQL / Docker'],
    cover: { kind: 'portrait-placeholder', alt: 'Hồ sơ dự án BrewLite' },
    links: [
      { label: 'GitHub · brewlite-a2', url: 'https://github.com/Gtvkun-ai/brewlite-a2' },
      { label: 'Live Demo', url: 'https://brewlite-a2.vercel.app' },
    ],
  },
  'tntt-abalone': {
    id: 'tntt-abalone',
    featured: false,
    accent: '#7d8a78',
    type: 'project',
    edition: 'ML / 07',
    title: 'AbaloneAge (TNTT)',
    subtitle: 'Dự đoán tuổi bào ngư từ đặc trưng hình thái bằng Machine Learning.',
    summary: 'Dự án môn Trí Tuệ Nhân Tạo / Machine Learning phân tích dữ liệu sinh học và huấn luyện mô hình hồi quy dự đoán số vòng tuổi (Rings) của bào ngư từ kích thước và khối lượng cơ thể.',
    details: [
      'Thực nghiệm làm sạch dữ liệu, phân tích tương quan đặc trưng và đánh giá nhiều mô hình hồi quy.',
      'Tài liệu hóa rõ quy trình thí nghiệm và kết quả trên Jupyter Notebook.',
    ],
    status: 'ML EXPERIMENT',
    mediums: ['Python', 'Machine Learning', 'Jupyter Notebook', 'Data Analysis'],
    cover: { kind: 'portrait-placeholder', alt: 'Hồ sơ dự án AbaloneAge ML' },
    links: [
      { label: 'GitHub · TNTT_Repo_Abalone6', url: 'https://github.com/Gtvkun-ai/TNTT_Repo_Abalone6' },
    ],
  },
};

// Thêm repo mới tại đây: featured=false sẽ tự vào Archive mà KHÔNG cần sửa game-core.
// Chỉ bật featured=true nếu muốn dự án chiếm một slot cửa chính (tối đa 3 slot).
export function findMemory(id) {
  return MEMORIES[id] ?? null;
}
