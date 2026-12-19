"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { Mic, MicOff, PhoneOff, RefreshCw, Sparkles, Volume2, VolumeX } from "lucide-react";
import { cleanTextForSpeech } from "@/lib/voice-utils";
import type { UseVoiceEngineResult } from "@/hooks/useVoiceEngine";
import type { AISettings } from "@/lib/types";

interface VoiceCallModalProps {
  open: boolean;
  onClose: () => void;
  voice: UseVoiceEngineResult;
  settings: AISettings;
  isThinking: boolean;
  lastUserText: string;
  lastAssistantText: string;
  streamingText: string;
  onToggleContinuous: () => void;
  onSendVoiceMessage: (transcript: string) => Promise<string | null>;
}

export function VoiceCallModal({
  open,
  onClose,
  voice,
  settings,
  isThinking,
  lastUserText,
  lastAssistantText,
  streamingText,
  onToggleContinuous,
  onSendVoiceMessage,
}: VoiceCallModalProps) {
  const openRef = useRef(open);
  openRef.current = open;
  const continuousRef = useRef(settings.voice.continuousVoice);
  continuousRef.current = settings.voice.continuousVoice;
  const autoStartedRef = useRef(false);

  const handleVoiceTurn = useCallback(
    async (transcript: string) => {
      if (!transcript.trim() || !openRef.current) return;
      const reply = await onSendVoiceMessage(transcript);
      if (reply && openRef.current) {
        await voice.speak(reply, () => {
          // Seamless hands-free loop: after Shinne finishes speaking, listen again!
          if (openRef.current && continuousRef.current) {
            setTimeout(() => {
              if (openRef.current) {
                void voice.startListening(handleVoiceTurn);
              }
            }, 350);
          }
        });
      }
    },
    [onSendVoiceMessage, voice]
  );

  // Start listening automatically when modal opens
  useEffect(() => {
    if (open && !autoStartedRef.current) {
      autoStartedRef.current = true;
      const timer = setTimeout(() => {
        if (openRef.current) {
          void voice.startListening(handleVoiceTurn);
        }
      }, 280);
      return () => clearTimeout(timer);
    }
    if (!open) {
      autoStartedRef.current = false;
      voice.stopListening();
      voice.stopSpeaking();
    }
  }, [open, handleVoiceTurn, voice]);

  if (!open) return null;

  const status = voice.isListening
    ? "listening"
    : voice.isTranscribing || isThinking
      ? "thinking"
      : voice.isSpeaking
        ? "speaking"
        : "idle";

  const statusLabel =
    status === "listening"
      ? "Em đang lắng nghe anh Shin..."
      : status === "thinking"
        ? voice.isTranscribing
          ? "Đang chuyển giọng nói..."
          : "Shinne đang suy nghĩ..."
        : status === "speaking"
          ? "Shinne đang trả lời — chạm vòng sáng để ngắt lời"
          : "Chạm vào vòng sáng để bắt đầu nói";

  const orbScale =
    status === "listening"
      ? 1 + Math.min(0.28, voice.micLevel * 0.45)
      : status === "speaking"
        ? 1.09
        : 1;

  const handleOrbClick = () => {
    if (status === "speaking") {
      voice.stopSpeaking();
      void voice.startListening(handleVoiceTurn);
    } else if (status === "listening") {
      voice.stopListening();
    } else if (status === "idle") {
      void voice.startListening(handleVoiceTurn);
    }
  };

  const displayReply = cleanTextForSpeech(streamingText || lastAssistantText);

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0c0a09]/95 px-6 py-8 text-[#f6f1ea] backdrop-blur-2xl pt-safe pb-safe">
      {/* Top header */}
      <div className="mx-auto flex w-full max-w-xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.75)]" />
          <div>
            <p className="text-sm font-semibold tracking-tight">Voice Call cùng Shinne</p>
            <p className="text-[11px] text-[#9b8f82]">
              {settings.voice.ttsEngine === "browser"
                ? "Giọng tiếng Việt tức thì"
                : settings.voice.ttsEngine === "openai"
                  ? `OpenAI Voice (${settings.voice.openaiVoice})`
                  : `Gemini Voice (${settings.voice.geminiVoice})`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleContinuous}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
            settings.voice.continuousVoice
              ? "border-[#f09a64]/45 bg-[#f09a64]/15 text-[#f9c79b]"
              : "border-white/10 bg-white/5 text-[#a89c90]"
          }`}
          title="Tự động nghe tiếp sau khi Shinne trả lời xong"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{settings.voice.continuousVoice ? "Rảnh tay: Bật" : "Rảnh tay: Tắt"}</span>
        </button>
      </div>

      {/* Center reactive orb + live captions */}
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-8 py-4">
        <div className="relative flex items-center justify-center">
          {(status === "listening" || status === "speaking") && (
            <>
              <span className="pointer-events-none absolute h-52 w-52 rounded-full border border-[#f09a64]/30 animate-shinne-ripple" />
              <span
                className="pointer-events-none absolute h-52 w-52 rounded-full border border-[#f8ba87]/20 animate-shinne-ripple"
                style={{ animationDelay: "0.7s" }}
              />
            </>
          )}

          <button
            type="button"
            onClick={handleOrbClick}
            aria-label="Chạm để nói hoặc tạm dừng"
            style={{ transform: `scale(${orbScale})` }}
            className="group relative flex h-44 w-44 items-center justify-center rounded-full border border-[#f8c194]/30 bg-gradient-to-br from-[#2d2219] via-[#1c1612] to-[#110e0c] shadow-[0_0_90px_rgba(240,154,100,0.28)] transition-transform duration-150 focus:outline-none"
          >
            <div
              className={`absolute inset-3 rounded-full bg-[radial-gradient(circle_at_40%_35%,#ffe5cd_0%,#f09a64_42%,#a84a22_80%,transparent_100%)] blur-md transition-opacity duration-300 ${
                status === "listening"
                  ? "opacity-90"
                  : status === "speaking"
                    ? "opacity-95 animate-shinne-breathe"
                    : status === "thinking"
                      ? "opacity-65 animate-pulse"
                      : "opacity-45 group-hover:opacity-70"
              }`}
            />
            <div className="relative z-10 flex flex-col items-center justify-center text-[#1a130e]">
              {status === "listening" ? (
                <Mic className="h-9 w-9 drop-shadow" />
              ) : status === "speaking" ? (
                <Volume2 className="h-9 w-9 drop-shadow" />
              ) : status === "thinking" ? (
                <Sparkles className="h-9 w-9 animate-pulse drop-shadow" />
              ) : (
                <Mic className="h-8 w-8 opacity-80" />
              )}
            </div>
          </button>
        </div>

        <div className="w-full space-y-4 text-center">
          <p className="text-sm font-medium text-[#f5c79e]">{statusLabel}</p>

          {voice.voiceError ? (
            <div className="mx-auto max-w-md rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {voice.voiceError}
            </div>
          ) : null}

          <div className="mx-auto max-h-44 max-w-lg space-y-2.5 overflow-y-auto rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-left">
            {voice.interimTranscript || lastUserText ? (
              <p className="text-xs leading-relaxed text-[#a89c90]">
                <span className="font-semibold text-[#f5c79e]">Anh Shin: </span>
                {voice.interimTranscript || lastUserText}
              </p>
            ) : null}

            {displayReply ? (
              <p className="text-sm leading-relaxed text-[#f6f1ea]">
                <span className="font-semibold text-[#f09a64]">Shinne: </span>
                {displayReply}
              </p>
            ) : (
              <p className="text-center text-xs text-[#84796d]">
                Thử nói: &ldquo;Shinne ơi, hôm nay anh có việc gì cần ưu tiên không?&rdquo; hoặc
                &ldquo;Điểm tin model AI mới hôm nay đi em&rdquo;
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom call controls */}
      <div className="mx-auto flex w-full max-w-sm items-center justify-center gap-5">
        <button
          type="button"
          onClick={() => {
            if (voice.isListening) voice.stopListening();
            else void voice.startListening(handleVoiceTurn);
          }}
          className={`flex h-14 w-14 items-center justify-center rounded-full border transition ${
            voice.isListening
              ? "border-[#f09a64] bg-[#f09a64]/20 text-[#f9c79b]"
              : "border-white/15 bg-white/8 text-white hover:bg-white/15"
          }`}
          title={voice.isListening ? "Dừng nghe" : "Bật mic nói"}
        >
          {voice.isListening ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
        </button>

        <button
          type="button"
          onClick={() => {
            voice.stopListening();
            voice.stopSpeaking();
            voice.clearVoiceError();
            onClose();
          }}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-[0_8px_28px_rgba(244,63,94,0.45)] transition hover:bg-rose-400 active:scale-95"
          title="Kết thúc cuộc gọi thoại"
        >
          <PhoneOff className="h-6 w-6" />
        </button>

        <button
          type="button"
          onClick={() => {
            if (voice.isSpeaking) {
              voice.stopSpeaking();
            } else if (lastAssistantText) {
              void voice.speak(lastAssistantText);
            }
          }}
          className={`flex h-14 w-14 items-center justify-center rounded-full border transition ${
            voice.isSpeaking
              ? "border-amber-300/60 bg-amber-400/20 text-amber-200"
              : "border-white/15 bg-white/8 text-white hover:bg-white/15"
          }`}
          title={voice.isSpeaking ? "Tắt tiếng Shinne" : "Đọc lại câu vừa rồi"}
        >
          {voice.isSpeaking ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
        </button>
      </div>
    </div>
  );
}
