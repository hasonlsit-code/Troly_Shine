import { generateText, Output } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getGoogleProvider, getOpenAIProvider, resolveActiveProvider } from "@/lib/ai-provider";
import type { MemoryItem, ProviderId } from "@/lib/types";

const ExtractionSchema = z.object({
  newMemories: z
    .array(
      z.object({
        content: z.string().describe("Một câu ngắn gọn bằng tiếng Việt mô tả thông tin mới bền vững về anh Shin"),
        category: z.enum([
          "profile",
          "work",
          "study",
          "preference",
          "habit",
          "goal",
          "finance",
          "health",
        ]),
      })
    )
    .max(2)
    .describe("Chỉ trích xuất thông tin cá nhân MỚI, hữu ích lâu dài, không trùng lặp với trí nhớ đã có"),
  newTasks: z
    .array(
      z.object({
        title: z.string().describe("Tên việc cần làm rõ ràng, ngắn gọn"),
        priority: z.enum(["high", "medium", "low"]),
        category: z.enum([
          "ui-ux",
          "edit-video",
          "hoc-tap",
          "tai-chinh",
          "suc-khoe",
          "y-tuong",
          "ca-nhan",
        ]),
        dueLabel: z.string().optional().describe("Ví dụ: Tối nay 20:00, Mai, Thứ 6"),
      })
    )
    .max(2)
    .describe("Chỉ thêm khi người dùng yêu cầu nhắc việc / thêm task / đặt deadline rõ ràng"),
  newNotes: z
    .array(
      z.object({
        title: z.string().describe("Tiêu đề ghi chú ngắn gọn"),
        content: z.string().describe("Nội dung ghi chú cô đọng"),
        tag: z.string().describe("Nhãn như: Ý tưởng App, UI/UX, Edit Video, Tài chính, Học tập"),
      })
    )
    .max(1)
    .describe("Chỉ thêm khi người dùng yêu cầu lưu ghi chú hoặc chia sẻ một ý tưởng app/nội dung cụ thể muốn giữ lại"),
});

interface MemoryRequestBody {
  userMessage: string;
  assistantReply: string;
  existingMemories: MemoryItem[];
  provider: ProviderId;
  model: string;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as MemoryRequestBody;
    const resolved = resolveActiveProvider(req, body.provider, body.model);

    if (!resolved || !body.userMessage?.trim()) {
      return NextResponse.json({ newMemories: [], newTasks: [], newNotes: [] });
    }

    const existingList = (body.existingMemories ?? [])
      .slice(0, 30)
      .map((m) => `- ${m.content}`)
      .join("\n");

    const modelInstance =
      resolved.provider === "gemini"
        ? getGoogleProvider(resolved.apiKey)("gemini-3.5-flash-lite")
        : getOpenAIProvider(resolved.apiKey)("gpt-4.1-nano");

    const { output } = await generateText({
      model: modelInstance,
      output: Output.object({ schema: ExtractionSchema }),
      ...(resolved.provider === "gemini"
        ? { providerOptions: { google: { thinkingConfig: { thinkingLevel: "minimal" as const } } } }
        : {}),
      prompt: `Bạn là bộ trích xuất trí nhớ & hành động thông minh cho trợ lý Shinne của anh Shin (Hà Thái Sơn).
Phân tích đoạn trao đổi dưới đây và chỉ trích xuất khi thực sự có giá trị:
1. newMemories: Chỉ lưu sự thật mới bền vững về sở thích, thói quen, công cụ anh đang dùng, mục tiêu, dự án, sức khỏe, tài chính... KHÔNG lặp lại điều đã nằm trong danh sách trí nhớ hiện có. Nếu không có gì mới, trả về mảng rỗng [].
2. newTasks: Chỉ tạo khi anh Shin nhờ nhắc việc, tạo lịch, thêm việc cần làm hoặc nêu rõ một đầu việc có hạn cần theo dõi. Nếu chỉ hỏi đáp bình thường, trả về [].
3. newNotes: Chỉ tạo khi anh Shin nhờ ghi chú hoặc chia sẻ ý tưởng sản phẩm/nội dung rõ ràng muốn lưu lại. Nếu không, trả về [].

Trí nhớ đã có:
${existingList || "(Trống)"}

Tin nhắn của anh Shin:
"""${body.userMessage}"""

Phản hồi của Shinne:
"""${body.assistantReply.slice(0, 1200)}"""`,
    });

    return NextResponse.json(
      output ?? { newMemories: [], newTasks: [], newNotes: [] }
    );
  } catch {
    // Non-critical background companion extractor: fail silently with empty actions
    return NextResponse.json({ newMemories: [], newTasks: [], newNotes: [] });
  }
}
