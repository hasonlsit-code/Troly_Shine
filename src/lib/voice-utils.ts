export function cleanTextForSpeech(markdown: string): string {
  return markdown
    // Replace code blocks with short spoken note
    .replace(/```[\s\S]*?```/g, " (đoạn mã mình đã hiển thị trên màn hình) ")
    // Replace markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1")
    // Remove raw URLs
    .replace(/https?:\/\/\S+/g, "")
    // Remove inline code ticks, bold/italic markers, heading hashes, blockquote markers
    .replace(/[`*_~#>]/g, "")
    // Convert bullet markers at line start to pause
    .replace(/^\s*[-•+]\s+/gm, "")
    // Collapse multiple newlines into sentence pause
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, ", ")
    // Collapse spaces
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function splitIntoSpeechChunks(text: string, maxLen = 190): string[] {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?…])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (!sentence) continue;
    if ((current + " " + sentence).trim().length <= maxLen) {
      current = (current + " " + sentence).trim();
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxLen) {
        current = sentence;
      } else {
        // Hard wrap very long sentence on commas/spaces
        const parts = sentence.split(/,\s*/);
        let sub = "";
        for (const p of parts) {
          if ((sub + ", " + p).length <= maxLen) {
            sub = sub ? `${sub}, ${p}` : p;
          } else {
            if (sub) chunks.push(sub);
            sub = p;
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function pickBestVietnameseVoice(
  voices: SpeechSynthesisVoice[],
  preferredURI?: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }

  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("vi"));
  if (viVoices.length > 0) {
    // Prefer natural neural voices on Edge/Windows, Chrome, and Apple devices
    const preferredOrder = ["hoaimy", "natural", "google", "linh", "namminh", "an"];
    for (const kw of preferredOrder) {
      const match = viVoices.find((v) => v.name.toLowerCase().includes(kw));
      if (match) return match;
    }
    return viVoices[0];
  }

  return voices[0] ?? null;
}

export interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string; message?: string }) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function createBrowserSpeechRecognition(): BrowserSpeechRecognition | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = "vi-VN";
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  return recognition;
}
