import { generateText, transcribe } from "ai";
import { NextResponse } from "next/server";
import { getGoogleProvider, getOpenAIProvider, resolveApiKeys } from "@/lib/ai-provider";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("audio");
    const preferred = String(formData.get("provider") || "gemini");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Thiếu dữ liệu âm thanh" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const audioBytes = new Uint8Array(arrayBuffer);
    const mimeType = file.type || "audio/webm";
    const { geminiKey, openaiKey } = resolveApiKeys(req);

    if (preferred === "openai" && openaiKey) {
      const openai = getOpenAIProvider(openaiKey);
      const res = await transcribe({
        model: openai.transcription("whisper-1"),
        audio: audioBytes,
      });
      return NextResponse.json({ text: res.text.trim() });
    }

    if (geminiKey) {
      const google = getGoogleProvider(geminiKey);
      const res = await generateText({
        model: google("gemini-2.5-flash"),
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Hãy chép lại chính xác lời nói trong đoạn âm thanh này bằng tiếng Việt (giữ nguyên từ tiếng Anh chuyên ngành nếu có). Chỉ trả về nội dung lời nói, không thêm giải thích.",
              },
              {
                type: "file",
                data: audioBytes,
                mediaType: mimeType,
              },
            ],
          },
        ],
      });
      return NextResponse.json({ text: res.text.trim() });
    }

    if (openaiKey) {
      const openai = getOpenAIProvider(openaiKey);
      const res = await transcribe({
        model: openai.transcription("whisper-1"),
        audio: audioBytes,
      });
      return NextResponse.json({ text: res.text.trim() });
    }

    return NextResponse.json(
      { error: "Cần API Key Gemini hoặc OpenAI để nhận dạng âm thanh trên trình duyệt không hỗ trợ Web Speech" },
      { status: 401 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể chuyển giọng nói thành văn bản";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
