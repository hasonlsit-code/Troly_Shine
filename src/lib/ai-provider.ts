import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { ProviderId } from "./types";

export interface ResolvedProvider {
  provider: ProviderId;
  apiKey: string;
  modelId: string;
}

export function resolveApiKeys(req: Request): {
  geminiKey: string;
  openaiKey: string;
} {
  const headerGemini = req.headers.get("x-gemini-key")?.trim() || "";
  const headerOpenai = req.headers.get("x-openai-key")?.trim() || "";
  const envGemini = process.env.GEMINI_API_KEY?.trim() || "";
  const envOpenai = process.env.OPENAI_API_KEY?.trim() || "";

  return {
    geminiKey: headerGemini || envGemini,
    openaiKey: headerOpenai || envOpenai,
  };
}

export function resolveActiveProvider(
  req: Request,
  preferredProvider: ProviderId,
  preferredModel?: string
): ResolvedProvider | null {
  const { geminiKey, openaiKey } = resolveApiKeys(req);

  if (preferredProvider === "gemini" && geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      modelId: preferredModel || "gemini-2.5-flash",
    };
  }

  if (preferredProvider === "openai" && openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      modelId: preferredModel || "gpt-4.1-mini",
    };
  }

  // Automatic failover to the other configured provider if available
  if (geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      modelId: "gemini-2.5-flash",
    };
  }

  if (openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      modelId: "gpt-4.1-mini",
    };
  }

  return null;
}

export function getGoogleProvider(apiKey: string) {
  return createGoogleGenerativeAI({ apiKey });
}

export function getOpenAIProvider(apiKey: string) {
  return createOpenAI({ apiKey });
}
