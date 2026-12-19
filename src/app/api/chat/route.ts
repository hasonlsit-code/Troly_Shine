import { streamText, tool, isStepCount } from "ai";
import { z } from "zod";
import { getGoogleProvider, getOpenAIProvider, resolveActiveProvider } from "@/lib/ai-provider";
import { buildShinneSystemPrompt } from "@/lib/prompt-builder";
import { searchWebLive } from "@/lib/web-search";
import type { MemoryItem, NoteItem, ProviderId, TaskItem, UserProfile } from "@/lib/types";

export const maxDuration = 60;

interface IncomingChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  messages: IncomingChatMessage[];
  profile: UserProfile;
  memories: MemoryItem[];
  tasks: TaskItem[];
  notes: NoteItem[];
  provider: ProviderId;
  model: string;
  enableWebSearch?: boolean;
  voiceMode?: boolean;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const resolved = resolveActiveProvider(req, body.provider, body.model);

    if (!resolved) {
      return new Response(
        JSON.stringify({
          error: "MISSING_API_KEY",
          message:
            "Chưa có API Key cho Gemini hoặc OpenAI. Anh Shin vào Cài đặt để dán khóa miễn phí từ Google AI Studio hoặc OpenAI nhé!",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = buildShinneSystemPrompt({
      profile: body.profile,
      memories: body.memories ?? [],
      tasks: body.tasks ?? [],
      notes: body.notes ?? [],
      voiceMode: Boolean(body.voiceMode),
      webSearchEnabled: body.enableWebSearch !== false,
    });

    const trimmedMessages = (body.messages ?? [])
      .slice(-20)
      .filter((m) => m.content && m.content.trim().length > 0)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    const collectedSources: Array<{ title: string; url: string }> = [];
    const seenUrls = new Set<string>();
    const addSource = (title: string, url: string) => {
      if (!url || seenUrls.has(url)) return;
      seenUrls.add(url);
      collectedSources.push({ title: title || url, url });
    };

    const webSearchEnabled = body.enableWebSearch !== false;

    const searchTool = tool({
      description:
        "Tìm kiếm thông tin thời gian thực trên Internet (model AI mới, gói free/sale AI, công cụ edit video, tin tức công nghệ, thời tiết, kiến thức mới). Gọi khi cần dữ liệu mới nhất.",
      inputSchema: z.object({
        query: z.string().describe("Từ khóa tìm kiếm ngắn gọn và chính xác"),
      }),
      execute: async ({ query }) => {
        const results = await searchWebLive(query, 5);
        for (const item of results) {
          addSource(item.title, item.url);
        }
        return results;
      },
    });

    const modelInstance =
      resolved.provider === "gemini"
        ? getGoogleProvider(resolved.apiKey)(resolved.modelId)
        : getOpenAIProvider(resolved.apiKey)(resolved.modelId);

    const googleProviderOptions =
      resolved.provider === "gemini"
        ? resolved.modelId.startsWith("gemini-2.5")
          ? { google: { thinkingConfig: { thinkingBudget: 0 } } }
          : resolved.modelId.includes("lite")
            ? { google: { thinkingConfig: { thinkingLevel: "minimal" as const } } }
            : { google: { thinkingConfig: { thinkingLevel: "low" as const } } }
        : undefined;

    const result = streamText({
      model: modelInstance,
      system: systemPrompt,
      messages: trimmedMessages,
      ...(googleProviderOptions ? { providerOptions: googleProviderOptions } : {}),
      ...(webSearchEnabled
        ? {
            tools: { search_web: searchTool },
            stopWhen: isStepCount(3),
          }
        : {}),
    });

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(JSON.stringify(payload) + "\n"));
        };

        try {
          for await (const part of result.fullStream) {
            if (part.type === "text-delta") {
              send({ type: "delta", text: part.text });
            } else if (part.type === "source") {
              if ("url" in part && typeof part.url === "string") {
                const title =
                  "title" in part && typeof part.title === "string" ? part.title : part.url;
                addSource(title, part.url);
              }
            } else if (part.type === "error") {
              const errMsg =
                part.error instanceof Error
                  ? part.error.message
                  : typeof part.error === "string"
                    ? part.error
                    : "Lỗi kết nối AI";
              send({ type: "error", message: errMsg });
            }
          }

          // Also inspect final resolved sources from Google Search grounding metadata if available
          try {
            const finalSources = await result.sources;
            if (Array.isArray(finalSources)) {
              for (const src of finalSources) {
                if ("url" in src && typeof src.url === "string") {
                  const title =
                    "title" in src && typeof src.title === "string" ? src.title : src.url;
                  addSource(title, src.url);
                }
              }
            }
          } catch {
            // Optional sources lookup
          }

          if (collectedSources.length > 0) {
            send({ type: "sources", sources: collectedSources.slice(0, 6) });
          }

          send({
            type: "done",
            provider: resolved.provider,
            model: resolved.modelId,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Đã có lỗi khi gọi AI";
          send({ type: "error", message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi xử lý yêu cầu chat";
    return new Response(JSON.stringify({ error: "CHAT_FAILED", message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
