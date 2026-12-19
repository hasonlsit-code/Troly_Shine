"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AISettings } from "@/lib/types";
import {
  createBrowserSpeechRecognition,
  pickBestVietnameseVoice,
  splitIntoSpeechChunks,
  type BrowserSpeechRecognition,
} from "@/lib/voice-utils";

export interface UseVoiceEngineResult {
  isListening: boolean;
  isTranscribing: boolean;
  isSpeaking: boolean;
  interimTranscript: string;
  micLevel: number;
  browserSTTSupported: boolean;
  availableVoices: SpeechSynthesisVoice[];
  voiceError: string | null;
  startListening: (onFinalText: (text: string) => void) => Promise<void>;
  stopListening: () => void;
  speak: (text: string, onEnd?: () => void) => Promise<void>;
  stopSpeaking: () => void;
  clearVoiceError: () => void;
}

export function useVoiceEngine(settings: AISettings): UseVoiceEngineResult {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [browserSTTSupported, setBrowserSTTSupported] = useState(true);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const activeStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeAudioElRef = useRef<HTMLAudioElement | null>(null);
  const activeAudioUrlRef = useRef<string | null>(null);
  const speakSessionIdRef = useRef(0);
  const onFinalCallbackRef = useRef<((text: string) => void) | null>(null);
  const finalBufferRef = useRef("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    setBrowserSTTSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));

    if ("speechSynthesis" in window) {
      const loadVoices = () => {
        const list = window.speechSynthesis.getVoices();
        if (list.length > 0) setAvailableVoices(list);
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
      return () => {
        window.speechSynthesis.onvoiceschanged = null;
      };
    }
  }, []);

  const stopMicMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (activeStreamRef.current) {
      activeStreamRef.current.getTracks().forEach((t) => t.stop());
      activeStreamRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const startMicMeter = useCallback(async (existingStream?: MediaStream) => {
    try {
      const stream =
        existingStream ??
        (await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        }));
      activeStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 255;
        setMicLevel(Math.min(1, avg * 2.4));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
      return stream;
    } catch {
      return null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    speakSessionIdRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (activeAudioElRef.current) {
      activeAudioElRef.current.pause();
      activeAudioElRef.current.src = "";
      activeAudioElRef.current = null;
    }
    if (activeAudioUrlRef.current) {
      URL.revokeObjectURL(activeAudioUrlRef.current);
      activeAudioUrlRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    stopMicMeter();
    setIsListening(false);
  }, [stopMicMeter]);

  const startListening = useCallback(
    async (onFinalText: (text: string) => void) => {
      setVoiceError(null);
      stopSpeaking();
      onFinalCallbackRef.current = onFinalText;
      finalBufferRef.current = "";
      setInterimTranscript("");

      const currentSettings = settingsRef.current;
      const useBrowserSTT =
        currentSettings.voice.sttMode === "browser" &&
        typeof window !== "undefined" &&
        Boolean(
          (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
            .SpeechRecognition ||
            (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
              .webkitSpeechRecognition
        );

      if (useBrowserSTT) {
        const rec = createBrowserSpeechRecognition();
        if (!rec) {
          setVoiceError("Trình duyệt không hỗ trợ nhận dạng giọng nói trực tiếp.");
          return;
        }
        recognitionRef.current = rec;
        // Start gentle level meter if mic permission allows (non-blocking)
        void startMicMeter();

        rec.onstart = () => {
          setIsListening(true);
        };

        rec.onresult = (event) => {
          let finalStr = "";
          let interimStr = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              finalStr += res[0].transcript;
            } else {
              interimStr += res[0].transcript;
            }
          }
          if (finalStr) {
            finalBufferRef.current = `${finalBufferRef.current} ${finalStr}`.trim();
          }
          setInterimTranscript(
            `${finalBufferRef.current} ${interimStr}`.trim()
          );
        };

        rec.onerror = (ev) => {
          if (ev.error === "not-allowed") {
            setVoiceError("Vui lòng cho phép quyền Microphone trên trình duyệt để nói chuyện với Shinne.");
          } else if (ev.error !== "no-speech" && ev.error !== "aborted") {
            setVoiceError(`Lỗi microphone (${ev.error}). Anh thử bấm lại nhé.`);
          }
          stopMicMeter();
          setIsListening(false);
        };

        rec.onend = () => {
          stopMicMeter();
          setIsListening(false);
          recognitionRef.current = null;
          const captured = finalBufferRef.current.trim();
          setInterimTranscript("");
          if (captured && onFinalCallbackRef.current) {
            onFinalCallbackRef.current(captured);
          }
        };

        try {
          rec.start();
        } catch {
          setVoiceError("Không thể khởi động microphone lúc này.");
          stopMicMeter();
          setIsListening(false);
        }
        return;
      }

      // Fallback / AI STT mode using MediaRecorder + /api/transcribe
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        await startMicMeter(stream);
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };

        recorder.onstop = async () => {
          stopMicMeter();
          setIsListening(false);
          const blob = new Blob(audioChunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          audioChunksRef.current = [];
          if (blob.size < 800) return;

          setIsTranscribing(true);
          try {
            const fd = new FormData();
            fd.append("audio", blob, "voice.webm");
            fd.append("provider", settingsRef.current.provider);
            const res = await fetch("/api/transcribe", {
              method: "POST",
              headers: {
                ...(settingsRef.current.geminiApiKey
                  ? { "x-gemini-key": settingsRef.current.geminiApiKey }
                  : {}),
                ...(settingsRef.current.openaiApiKey
                  ? { "x-openai-key": settingsRef.current.openaiApiKey }
                  : {}),
              },
              body: fd,
            });
            const data = (await res.json()) as { text?: string; error?: string };
            if (!res.ok) {
              setVoiceError(data.error || "Không thể nhận dạng giọng nói.");
            } else if (data.text && onFinalCallbackRef.current) {
              onFinalCallbackRef.current(data.text);
            }
          } catch {
            setVoiceError("Lỗi gửi âm thanh tới bộ nhận dạng.");
          } finally {
            setIsTranscribing(false);
          }
        };

        recorder.start();
        setIsListening(true);
      } catch {
        setVoiceError("Không thể truy cập Microphone. Hãy cấp quyền mic trên thiết bị của anh nhé.");
        stopMicMeter();
        setIsListening(false);
      }
    },
    [startMicMeter, stopMicMeter, stopSpeaking]
  );

  const speakWithBrowser = useCallback(
    (text: string, sessionId: number, onEnd?: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setIsSpeaking(false);
        onEnd?.();
        return;
      }

      const chunks = splitIntoSpeechChunks(text, 185);
      if (chunks.length === 0) {
        setIsSpeaking(false);
        onEnd?.();
        return;
      }

      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const chosenVoice = pickBestVietnameseVoice(
        voices,
        settingsRef.current.voice.browserVoiceURI
      );
      const rate = settingsRef.current.voice.speechRate || 1.05;

      setIsSpeaking(true);
      let index = 0;

      const speakNext = () => {
        if (sessionId !== speakSessionIdRef.current) return;
        if (index >= chunks.length) {
          setIsSpeaking(false);
          onEnd?.();
          return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        if (chosenVoice) utterance.voice = chosenVoice;
        utterance.lang = chosenVoice?.lang || "vi-VN";
        utterance.rate = rate;
        utterance.pitch = 1.02;

        utterance.onend = () => {
          index += 1;
          speakNext();
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          onEnd?.();
        };

        window.speechSynthesis.speak(utterance);
      };

      speakNext();
    },
    []
  );

  const speak = useCallback(
    async (text: string, onEnd?: () => void) => {
      stopSpeaking();
      const sessionId = speakSessionIdRef.current;
      const current = settingsRef.current;

      const wantsAiTTS =
        current.voice.ttsEngine === "openai" ||
        current.voice.ttsEngine === "gemini";

      if (wantsAiTTS && (current.voice.ttsEngine === "openai" || current.voice.ttsEngine === "gemini")) {
        try {
          setIsSpeaking(true);
          const res = await fetch("/api/tts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(current.geminiApiKey ? { "x-gemini-key": current.geminiApiKey } : {}),
              ...(current.openaiApiKey ? { "x-openai-key": current.openaiApiKey } : {}),
            },
            body: JSON.stringify({
              text,
              engine: current.voice.ttsEngine,
              voice:
                current.voice.ttsEngine === "openai"
                  ? current.voice.openaiVoice
                  : current.voice.geminiVoice,
              speed: current.voice.speechRate,
            }),
          });

          if (sessionId !== speakSessionIdRef.current) return;

          if (res.ok) {
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            activeAudioUrlRef.current = url;
            const audio = new Audio(url);
            activeAudioElRef.current = audio;

            audio.onended = () => {
              if (sessionId !== speakSessionIdRef.current) return;
              setIsSpeaking(false);
              if (activeAudioUrlRef.current === url) {
                URL.revokeObjectURL(url);
                activeAudioUrlRef.current = null;
              }
              onEnd?.();
            };

            audio.onerror = () => {
              if (sessionId !== speakSessionIdRef.current) return;
              speakWithBrowser(text, sessionId, onEnd);
            };

            await audio.play();
            return;
          }
        } catch {
          // Graceful fallback to instant browser Vietnamese speech
        }
      }

      if (sessionId !== speakSessionIdRef.current) return;
      speakWithBrowser(text, sessionId, onEnd);
    },
    [speakWithBrowser, stopSpeaking]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    isListening,
    isTranscribing,
    isSpeaking,
    interimTranscript,
    micLevel,
    browserSTTSupported,
    availableVoices,
    voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    clearVoiceError: () => setVoiceError(null),
  };
}
