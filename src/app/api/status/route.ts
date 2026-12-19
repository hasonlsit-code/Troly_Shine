import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    hasServerOpenaiKey: Boolean(process.env.OPENAI_API_KEY?.trim()),
  });
}
