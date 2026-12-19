import { generateText } from "ai";
import { NextResponse } from "next/server";
import { getGoogleProvider, getOpenAIProvider, resolveActiveProvider } from "@/lib/ai-provider";
import { searchWebLive } from "@/lib/web-search";
import type { BriefingCategory, BriefingItem, ProviderId, UserProfile } from "@/lib/types";

export const maxDuration = 60;

interface BriefingRequestBody {
  profile: UserProfile;
  provider: ProviderId;
  model: string;
}

const QUERIES: Array<{ category: BriefingCategory; tag: string; query: string }> = [
  {
    category: "models",
    tag: "Model Mới",
    query: "new AI model release LLM 2026 Gemini OpenAI Anthropic DeepSeek",
  },
  {
    category: "deals",
    tag: "Free & Sale",
    query: "free AI tools API tier student discount sale developer 2026",
  },
  {
    category: "video-ai",
    tag: "AI Edit Video",
    query: "best AI video editing generation model tool 2026 Veo Kling Runway CapCut",
  },
  {
    category: "skills-dev",
    tag: "AI Skills & UI",
    query: "AI coding agent skills UI UX web design tool release 2026",
  },
];

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as BriefingRequestBody;
    const resolved = resolveActiveProvider(req, body.provider, body.model);
    const customTopics = body.profile?.briefingTopics ?? [];

    // Fetch live search results in parallel so we always have fresh real-world signals & links
    const liveSearches = await Promise.all(
      QUERIES.map(async (q) => ({
        ...q,
        results: await searchWebLive(q.query, 4),
      }))
    );

    const flatResults = liveSearches.flatMap((group) =>
      group.results.map((r) => ({
        category: group.category,
        tag: group.tag,
        ...r,
      }))
    );

    // If user hasn't configured an AI key yet, still return live web results cleanly formatted!
    if (!resolved) {
      const items: BriefingItem[] = liveSearches
        .flatMap((group) =>
          group.results.slice(0, 2).map((r, i) => ({
            id: `live-${group.category}-${i}`,
            category: group.category,
            title: r.title,
            summary:
              r.snippet ||
              "Tin công nghệ mới cập nhật trực tiếp từ web. Anh bấm vào nguồn để xem chi tiết hoặc gắn API Key để Shinne tóm tắt tiếng Việt siêu gọn nhé!",
            whyItMatters:
              group.category === "video-ai"
                ? "Liên quan trực tiếp tới workflow edit video & tạo B-roll."
                : group.category === "deals"
                  ? "Cơ hội săn gói free / ưu đãi AI tiết kiệm chi phí."
                  : group.category === "models"
                    ? "Cập nhật model mới cho thiết kế UI & lập trình."
                    : "Công cụ & kỹ năng mới tăng tốc làm web/app giải pháp.",
            tag: group.tag,
            url: r.url,
            sourceName: r.source,
          }))
        )
        .slice(0, 8);

      return NextResponse.json({
        generatedAt: new Date().toISOString(),
        greeting:
          "Em đã quét nhanh tin công nghệ mới nhất từ web cho anh Shin! Gắn thêm API Key Gemini (miễn phí) hoặc OpenAI trong Cài đặt để em tóm tắt mượt bằng tiếng Việt và lọc sâu hơn theo gu của anh nhé.",
        providerUsed: "Web Live (Chưa gắn AI Key)",
        isLive: items.length > 0,
        items,
      });
    }

    const todayStr = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      dateStyle: "full",
    }).format(new Date());

    const contextDigest = flatResults
      .slice(0, 16)
      .map(
        (r, i) =>
          `[${i + 1}] (${r.category} | ${r.source}) ${r.title}\nURL: ${r.url}\nTóm tắt gốc: ${r.snippet}`
      )
      .join("\n\n");

    const prompt = `Hôm nay là ${todayStr}.
Bạn là Shinne — người em trợ lý cá nhân của anh Shin (Hà Thái Sơn, sinh viên năm cuối Thiết kế giao diện UI/UX & làm thêm Edit Video).
Chủ đề anh Shin ưu tiên điểm tin hằng ngày: ${customTopics.join("; ")}.

Hãy tổng hợp một bản **Điểm tin sáng siêu gọn, thực chiến, giá trị cao** gồm **6 đến 8 mục**, phủ đủ 4 nhóm:
- "models": Model AI mới ra mắt / bản cập nhật đáng chú ý
- "deals": Gói AI free, free tier API, student pack hoặc ưu đãi sale đáng săn
- "video-ai": Model & công cụ AI hỗ trợ edit video, B-roll, phụ đề, âm thanh tốt nhất
- "skills-dev": AI skills, MCP, công cụ thiết kế UI/UX & lập trình web/app giải pháp mới

Dữ liệu tìm kiếm thời gian thực vừa quét được:
${contextDigest || "(Dùng công cụ tìm kiếm web của bạn để tra tin mới nhất hôm nay)"}

Yêu cầu ĐẦU RA: CHỈ trả về JSON hợp lệ (không bọc text thừa ngoài JSON) đúng cấu trúc:
{
  "greeting": "1-2 câu chào ấm áp ngắn gọn kiểu em – anh Shin, tóm tắt điểm sáng hôm nay",
  "items": [
    {
      "id": "unique-id",
      "category": "models" | "deals" | "video-ai" | "skills-dev",
      "title": "Tiêu đề tiếng Việt ngắn gọn, rõ ý",
      "summary": "2 câu tóm tắt sắc nét, đi thẳng vào thông tin mới và cụ thể",
      "whyItMatters": "1 câu giải thích vì sao hữu ích cho anh Shin (UI/UX, dev, edit video hoặc tiết kiệm chi phí)",
      "tag": "Nhãn ngắn 2-3 chữ (vd: Model Mới, Free Tier, AI Video, UI Skill)",
      "url": "URL nguồn thật từ kết quả tìm kiếm nếu có",
      "sourceName": "Tên nguồn ngắn (vd: Google AI, OpenAI, Hacker News...)"
    }
  ]
}`;

    const textResult =
      resolved.provider === "gemini"
        ? await generateText({
            model: getGoogleProvider(resolved.apiKey)(resolved.modelId),
            prompt,
            providerOptions: resolved.modelId.startsWith("gemini-2.5")
              ? { google: { thinkingConfig: { thinkingBudget: 0 } } }
              : resolved.modelId.includes("lite")
                ? { google: { thinkingConfig: { thinkingLevel: "minimal" as const } } }
                : { google: { thinkingConfig: { thinkingLevel: "low" as const } } },
          })
        : await generateText({
            model: getOpenAIProvider(resolved.apiKey)(resolved.modelId),
            prompt,
          });

    const parsed = extractJsonObject<{
      greeting?: string;
      items?: BriefingItem[];
    }>(textResult.text);

    if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) {
      throw new Error("Không phân tích được dữ liệu điểm tin từ AI");
    }

    const sanitizedItems: BriefingItem[] = parsed.items.slice(0, 8).map((item, idx) => ({
      id: item.id || `brief-${Date.now()}-${idx}`,
      category: (["models", "deals", "video-ai", "skills-dev"].includes(item.category)
        ? item.category
        : "models") as BriefingCategory,
      title: String(item.title || "Tin công nghệ AI mới"),
      summary: String(item.summary || ""),
      whyItMatters: String(item.whyItMatters || ""),
      tag: String(item.tag || "AI News"),
      url: typeof item.url === "string" && item.url.startsWith("http") ? item.url : undefined,
      sourceName: item.sourceName ? String(item.sourceName) : undefined,
    }));

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      greeting:
        parsed.greeting ||
        "Em đã lọc xong các tin AI nổi bật nhất đúng gu anh Shin hôm nay rồi đây!",
      providerUsed:
        resolved.provider === "gemini"
          ? `Gemini (${resolved.modelId}) + Web Live`
          : `OpenAI (${resolved.modelId}) + Web Live`,
      isLive: true,
      items: sanitizedItems,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể tạo điểm tin lúc này";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function extractJsonObject<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}
