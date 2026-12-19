import type {
  AISettings,
  BriefingSnapshot,
  ChatSession,
  MemoryItem,
  ModelOption,
  NoteItem,
  ShinneAppState,
  TaskItem,
  UserProfile,
} from "./types";

const SEED_ISO = "2026-12-19T04:00:00.000Z";

export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: "gemini-2.5-flash",
    label: "Gemini 2.5 Flash",
    provider: "gemini",
    badge: "Siêu nhanh ~0.5s • Khuyên dùng",
    description: "Phản hồi gần như tức thì, tiếng Việt ấm áp tự nhiên, tối ưu cho cả Chat & Voice Call.",
    supportsSearch: true,
  },
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    provider: "gemini",
    badge: "Thế hệ mới • Nhẹ",
    description: "Tốc độ cao (~0.6s), tiết kiệm hạn mức cho hỏi đáp & ghi chú nhanh hằng ngày.",
    supportsSearch: true,
  },
  {
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash",
    provider: "gemini",
    badge: "Tư duy sâu",
    description: "Suy luận sâu hơn cho kiến trúc phần mềm, đồ án tốt nghiệp & giải bài toán phức tạp.",
    supportsSearch: true,
  },
  {
    id: "gpt-4.1-mini",
    label: "GPT-4.1 Mini",
    provider: "openai",
    badge: "Cân bằng",
    description: "Nhanh, chuẩn xác, tiết kiệm chi phí, phù hợp viết nội dung & code UI.",
    supportsSearch: true,
  },
  {
    id: "gpt-4.1",
    label: "GPT-4.1",
    provider: "openai",
    badge: "Mạnh mẽ",
    description: "Tư duy lập trình, phân tích sản phẩm và lập kế hoạch sâu sắc.",
    supportsSearch: true,
  },
  {
    id: "gpt-4o-mini",
    label: "GPT-4o Mini",
    provider: "openai",
    badge: "Nhanh • Ổn định",
    description: "Phản hồi gọn nhẹ, tối ưu cho hội thoại giọng nói và ghi chú nhanh.",
    supportsSearch: true,
  },
];

export const DEFAULT_PROFILE: UserProfile = {
  assistantName: "Shinne",
  fullName: "Hà Thái Sơn",
  nickname: "Shin",
  callUserAs: "anh Shin",
  assistantSelfAs: "em",
  birthDate: "13/01/2004",
  hometown: "Hữu Lũng, Lạng Sơn",
  currentCity: "Hà Nội",
  roleSummary:
    "Sinh viên năm cuối Kỹ thuật phần mềm (chuyên ngành Thiết kế giao diện UI/UX), dự kiến đầu năm sau ra trường • Làm thêm Edit Video",
  aboutMeText: `Tôi là Hà Thái Sơn, biệt danh là Shin, sinh ngày 13/01/2004, quê Hữu Lũng (Lạng Sơn) và hiện đang sinh sống, làm việc tại Hà Nội.
Hiện tại tôi là sinh viên năm cuối ngành Kỹ thuật phần mềm, chuyên ngành Thiết kế giao diện (UI/UX), dự kiến đầu năm sau tốt nghiệp. Ngoài ra tôi có làm thêm về lĩnh vực edit video.

Những việc tôi muốn Shinne hỗ trợ: lên kế hoạch, tra cứu kiến thức, viết nội dung, công việc chuyên môn (UI/UX, code web, edit video), học tập, quản lý tài chính và chăm sóc sức khỏe.

Sở thích: sáng tạo nội dung, thiết kế website, tìm các vấn đề thực tế để xây dựng phần mềm/ứng dụng giải pháp và nghe nhạc.
Thói quen & lịch trình: rất thích ngủ; xuất phát đi làm lúc 7h30; giờ làm việc từ 9h00–17h00 (Thứ 2 đến Thứ 6) và sáng Thứ 7 từ 9h00–12h00.

Chủ đề điểm tin hằng ngày mong muốn: các model AI mới ra mắt, các gói AI miễn phí (free tier) hoặc đang sale ưu đãi, model/công cụ AI hỗ trợ tốt nhất cho edit video và các AI skill / workflow mới.

Phong cách mong muốn: ấm áp như một người em (xưng em – gọi anh Shin), nhưng luôn ngắn gọn, súc tích và đi thẳng vào trọng tâm.`,
  schedule: {
    commuteTime: "07:30",
    weekdayStart: "09:00",
    weekdayEnd: "17:00",
    saturdayStart: "09:00",
    saturdayEnd: "12:00",
    sleepNote: "Rất thích ngủ — cần nhắc đi ngủ sớm nhẹ nhàng và sắp xếp lịch sáng gọn gàng trước 7h30.",
  },
  supportAreas: [
    "Lên kế hoạch",
    "Tra cứu kiến thức",
    "Viết nội dung",
    "UI/UX & Dev",
    "Edit Video",
    "Học tập & Tốt nghiệp",
    "Tài chính cá nhân",
    "Sức khỏe & Giấc ngủ",
  ],
  hobbies: [
    "Sáng tạo nội dung",
    "Thiết kế website",
    "Tìm vấn đề để dựng app giải pháp",
    "Âm nhạc",
  ],
  briefingTopics: [
    "Model AI mới ra mắt",
    "Gói Free AI & AI đang Sale ưu đãi",
    "Model & công cụ AI hỗ trợ tốt nhất cho Edit Video",
    "AI Skills, công cụ UI/UX & lập trình mới",
  ],
  toneStyle: "Ấm áp, chân thành như người em gái/em trai hiểu chuyện nhưng luôn ngắn gọn, súc tích, rõ ý.",
  updatedAt: SEED_ISO,
};

export const DEFAULT_MEMORIES: MemoryItem[] = [
  {
    id: "mem-1",
    content: "Anh Shin tên thật là Hà Thái Sơn, sinh 13/01/2004, quê Hữu Lũng (Lạng Sơn), đang sống và làm việc tại Hà Nội.",
    category: "profile",
    source: "seed",
    pinned: true,
    createdAt: SEED_ISO,
  },
  {
    id: "mem-2",
    content: "Sinh viên năm cuối Kỹ thuật phần mềm (chuyên ngành Thiết kế giao diện), dự kiến đầu năm sau tốt nghiệp, có làm thêm nghề Edit Video.",
    category: "study",
    source: "seed",
    pinned: true,
    createdAt: SEED_ISO,
  },
  {
    id: "mem-3",
    content: "Lịch cố định: 7h30 đi làm, làm 9h–17h từ Thứ 2 đến Thứ 6, sáng Thứ 7 làm 9h–12h. Rất thích ngủ nên cần tối ưu lịch nghỉ ngơi.",
    category: "habit",
    source: "seed",
    pinned: true,
    createdAt: SEED_ISO,
  },
  {
    id: "mem-4",
    content: "Đam mê sáng tạo nội dung, thiết kế website, săn các bài toán thực tế để dựng phần mềm giải pháp và nghe nhạc.",
    category: "preference",
    source: "seed",
    pinned: true,
    createdAt: SEED_ISO,
  },
  {
    id: "mem-5",
    content: "Quan tâm hằng ngày: model AI mới, gói free AI / gói sale ưu đãi, AI tốt nhất cho edit video và các AI skill mới.",
    category: "work",
    source: "seed",
    pinned: true,
    createdAt: SEED_ISO,
  },
];

export const DEFAULT_TASKS: TaskItem[] = [
  {
    id: "task-1",
    title: "Nhập Gemini API Key (miễn phí) hoặc OpenAI Key trong Cài đặt để kích hoạt bộ não AI cho Shinne",
    done: false,
    priority: "high",
    category: "ca-nhan",
    dueLabel: "Hôm nay",
    createdAt: SEED_ISO,
  },
  {
    id: "task-2",
    title: "Rà soát tiến độ đồ án tốt nghiệp Thiết kế giao diện & chốt checklist tuần này",
    done: false,
    priority: "high",
    category: "hoc-tap",
    dueLabel: "Tuần này",
    createdAt: SEED_ISO,
  },
  {
    id: "task-3",
    title: "Kiểm tra danh sách clip edit video cần trả khách & sắp xếp khung giờ làm tối hợp lý",
    done: false,
    priority: "medium",
    category: "edit-video",
    dueLabel: "Tối nay",
    createdAt: SEED_ISO,
  },
  {
    id: "task-4",
    title: "Ngủ trước 23h30 để sáng mai dậy tỉnh táo kịp 7h30 đi làm",
    done: false,
    priority: "medium",
    category: "suc-khoe",
    dueLabel: "23:30",
    createdAt: SEED_ISO,
  },
];

export const DEFAULT_NOTES: NoteItem[] = [
  {
    id: "note-1",
    title: "Ý tưởng App giải pháp tiếp theo",
    content:
      "Ghi lại nhanh các vấn đề bất tiện gặp hằng ngày trong lúc học, làm UI/UX hoặc edit video để biến thành side-project ra mắt trước khi tốt nghiệp.",
    tag: "Ý tưởng App",
    pinned: true,
    updatedAt: SEED_ISO,
  },
  {
    id: "note-2",
    title: "Checklist tài chính cá nhân tháng này",
    content:
      "- Thu nhập làm thêm Edit Video + lương part-time/full-time\n- Quỹ ăn uống & sinh hoạt Hà Nội\n- Quỹ nâng cấp công cụ AI / phần mềm\n- Quỹ tiết kiệm dự phòng",
    tag: "Tài chính",
    pinned: false,
    updatedAt: SEED_ISO,
  },
];

export const DEFAULT_SETTINGS: AISettings = {
  provider: "gemini",
  geminiModel: "gemini-2.5-flash",
  openaiModel: "gpt-4.1-mini",
  geminiApiKey: "",
  openaiApiKey: "",
  enableWebSearch: true,
  autoExtractMemory: true,
  voice: {
    ttsEngine: "browser",
    openaiVoice: "nova",
    geminiVoice: "Aoede",
    browserVoiceURI: "",
    speechRate: 1.05,
    autoSpeakInChat: false,
    continuousVoice: true,
    sttMode: "browser",
  },
  theme: "dark",
};

export const INITIAL_BRIEFING: BriefingSnapshot = {
  generatedAt: SEED_ISO,
  greeting:
    "Em đã dựng sẵn khung Điểm tin AI đúng gu anh Shin. Anh chỉ cần bấm 'Cập nhật tin mới nhất' (sau khi gắn API Key) để em quét trực tiếp tin nóng hôm nay trên web nhé!",
  providerUsed: "Khởi tạo mẫu",
  isLive: false,
  items: [
    {
      id: "b-1",
      category: "models",
      title: "Theo dõi các Model AI đa phương thức & lập trình UI mới nhất",
      summary:
        "Tổng hợp nhanh các bản phát hành mới từ Google Gemini, OpenAI, Anthropic, DeepSeek và model open-weight chuyên code frontend.",
      whyItMatters: "Giúp anh Shin nắm công cụ mạnh nhất cho đồ án kỹ thuật phần mềm & thiết kế giao diện.",
      tag: "Model Mới",
      sourceName: "Sẵn sàng quét live",
    },
    {
      id: "b-2",
      category: "deals",
      title: "Săn gói Free AI, Student Pack & khuyến mãi API/Editor",
      summary:
        "Điểm danh free tier từ Google AI Studio, GitHub Student Developer Pack, ưu đãi sinh viên cho Figma/Cursor/Vercel và các đợt sale công cụ sáng tạo.",
      whyItMatters: "Tối ưu chi phí sinh viên năm cuối nhưng vẫn dùng được trọn bộ công cụ xịn.",
      tag: "Free & Sale",
      sourceName: "Sẵn sàng quét live",
    },
    {
      id: "b-3",
      category: "video-ai",
      title: "Model AI hàng đầu hỗ trợ Edit Video & B-roll",
      summary:
        "Cập nhật công cụ tạo B-roll (Veo, Seedance, Kling, Runway), tự động cắt nhịp, tạo phụ đề tiếng Việt chuẩn và xử lý âm thanh nhanh.",
      whyItMatters: "Rút ngắn thời gian dựng clip làm thêm mà vẫn giữ chất lượng mượt và sáng tạo.",
      tag: "AI Edit Video",
      sourceName: "Sẵn sàng quét live",
    },
    {
      id: "b-4",
      category: "skills-dev",
      title: "AI Skills, MCP & Workflow tăng tốc thiết kế Web/App",
      summary:
        "Tổng hợp các AI agent skill, component UI mới và kỹ thuật biến ý tưởng thành MVP chạy thật cực nhanh.",
      whyItMatters: "Hợp gu thích tìm vấn đề thực tế để dựng phần mềm giải pháp của anh.",
      tag: "AI Skills",
      sourceName: "Sẵn sàng quét live",
    },
  ],
};

export function createInitialSession(): ChatSession {
  const now = SEED_ISO;
  return {
    id: "session-welcome",
    title: "Chào anh Shin — Bắt đầu cùng Shinne",
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: "msg-welcome",
        role: "assistant",
        createdAt: now,
        content: `Chào anh Shin! Em là **Shinne** — người em trợ lý riêng của anh đây.

Em đã ghi nhớ sẵn hồ sơ của anh (từ lịch đi làm 7h30, giờ làm 9h–17h, chuyên ngành Thiết kế giao diện & edit video, cho tới gu săn tin model AI mới, gói free/sale).

Hôm nay anh muốn em giúp gì trước nào?
- **Nói chuyện trực tiếp:** bấm nút **Voice Call** góc trên để gọi thoại rảnh tay với em.
- **Lên kế hoạch / tạo việc:** cứ nhắn tự nhiên (ví dụ *"Nhắc anh tối nay 8h dựng xong clip cho khách"*), em tự thêm vào danh sách việc cho anh.
- **Điểm tin sáng:** ghé mục **Điểm tin** để cập nhật tin AI mới, gói free/sale và AI edit video nhé!`,
      },
    ],
  };
}

export function createDefaultState(): ShinneAppState {
  const initialSession = createInitialSession();
  return {
    version: 1,
    profile: DEFAULT_PROFILE,
    memories: DEFAULT_MEMORIES,
    tasks: DEFAULT_TASKS,
    notes: DEFAULT_NOTES,
    sessions: [initialSession],
    activeSessionId: initialSession.id,
    briefing: INITIAL_BRIEFING,
    settings: DEFAULT_SETTINGS,
  };
}

export const QUICK_PROMPTS = [
  {
    label: "Lên lịch hôm nay",
    prompt: "Giúp anh sắp xếp kế hoạch hôm nay hợp lý quanh khung giờ làm việc để tối vẫn kịp ngủ sớm nhé.",
  },
  {
    label: "Săn AI Free & Sale",
    prompt: "Cập nhật nhanh giúp anh những gói AI free hoặc đang sale ngon nhất cho sinh viên dev, UI/UX và edit video hiện tại.",
  },
  {
    label: "AI hỗ trợ Edit Video",
    prompt: "Gợi ý cho anh các model và công cụ AI hỗ trợ edit video (tạo B-roll, phụ đề tiếng Việt, cắt nhịp, âm thanh) tốt nhất hiện nay.",
  },
  {
    label: "Góp ý ý tưởng App",
    prompt: "Anh đang muốn tìm một vấn đề thực tế hằng ngày để làm web app giải pháp bỏ portfolio ra trường. Gợi ý 3 hướng gọn, khả thi và dễ gây ấn tượng về UI/UX nhé.",
  },
];
