import { generateSpeech } from "ai";
import { NextResponse } from "next/server";
import { getGoogleProvider, getOpenAIProvider, resolveApiKeys } from "@/lib/ai-provider";
import { cleanTextForSpeech } from "@/lib/voice-utils";

interface TTSRequestBody {
  text: string;
  engine: "openai" | "gemini";
  voice?: string;
  speed?: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as TTSRequestBody;
    const cleaned = cleanTextForSpeech(body.text || "").slice(0, 1200);

    if (!cleaned) {
      return NextResponse.json({ error: "Nội dung trống" }, { status: 400 });
    }

    const { geminiKey, openaiKey } = resolveApiKeys(req);

    if (body.engine === "openai") {
      if (!openaiKey) {
        return NextResponse.json(
          { error: "Chưa có OpenAI API Key cho giọng đọc OpenAI TTS" },
          { status: 401 }
        );
      }
      const openai = getOpenAIProvider(openaiKey);
      const result = await generateSpeech({
        model: openai.speech("gpt-4o-mini-tts"),
        text: cleaned,
        voice: body.voice || "nova",
        outputFormat: "mp3",
        speed: body.speed ? Math.min(1.5, Math.max(0.7, body.speed)) : 1.05,
        instructions:
          "Đọc bằng giọng tiếng Việt tự nhiên, ấm áp, thân thiện như một người em đang trò chuyện nhẹ nhàng và rõ ràng.",
      });

      const buffer = Buffer.from(result.audio.uint8Array);
      return new Response(buffer, {
        headers: {
          "Content-Type": result.audio.mediaType || "audio/mpeg",
          "Cache-Control": "no-store",
        },
      });
    }

    if (body.engine === "gemini") {
      if (!geminiKey) {
        return NextResponse.json(
          { error: "Chưa có Gemini API Key cho giọng đọc Gemini TTS" },
          { status: 401 }
        );
      }
      const google = getGoogleProvider(geminiKey);
      const result = await generateSpeech({
        model: google.speech("gemini-3.8-flash-tts"),
        text: cleaned,
        voice: body.voice || "Aoede",
      });

      const buffer = Buffer.from(result.audio.uint8Array);
      return new Response(buffer, {
        headers: {
          "Content-Type": result.audio.mediaType || "audio/wav",
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json({ error: "Engine TTS không hỗ trợ" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi tạo giọng nói AI";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
