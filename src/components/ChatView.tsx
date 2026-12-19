"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Headphones,
  History,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { QUICK_PROMPTS } from "@/lib/default-data";
import { RichMessage } from "@/lib/markdown";
import type { ScheduleStatus } from "@/lib/schedule";
import type { AISettings, ChatSession, UserProfile } from "@/lib/types";
import type { UseVoiceEngineResult } from "@/hooks/useVoiceEngine";
import { ShinneAvatar } from "./ShinneAvatar";

interface ChatViewProps {
  profile: UserProfile;
  schedule: ScheduleStatus | null;
  settings: AISettings;
  sessions: ChatSession[];
  activeSession: ChatSession;
  hasAnyApiKey: boolean;
  isStreaming: boolean;
  streamingContent: string;
  voice: UseVoiceEngineResult;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string) => void;
  onSendMessage: (text: string, opts?: { viaVoice?: boolean }) => Promise<string | null>;
  onStopStreaming: () => void;
  onOpenVoiceCall: () => void;
  onOpenSettings: () => void;
  onToggleWebSearch: () => void;
}

export function ChatView({
  profile,
  schedule,
  settings,
  sessions,
  activeSession,
  hasAnyApiKey,
  isStreaming,
  streamingContent,
  voice,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onSendMessage,
  onStopStreaming,
  onOpenVoiceCall,
  onOpenSettings,
  onToggleWebSearch,
}: ChatViewProps) {
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (activeSession.messages.length > 1 || isStreaming) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeSession.messages.length, streamingContent, isStreaming]);

  useEffect(() => {
    if (!voice.isSpeaking) {
      setSpeakingMsgId(null);
    }
  }, [voice.isSpeaking]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    const reply = await onSendMessage(trimmed);
    if (reply && settings.voice.autoSpeakInChat) {
      void voice.speak(reply);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleQuickDictation = () => {
    if (voice.isListening) {
      voice.stopListening();
      return;
    }
    void voice.startListening((spoken) => {
      if (spoken.trim()) {
        setInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
        textareaRef.current?.focus();
      }
    });
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSpeakMessage = (id: string, text: string) => {
    if (speakingMsgId === id && voice.isSpeaking) {
      voice.stopSpeaking();
      setSpeakingMsgId(null);
    } else {
      setSpeakingMsgId(id);
      void voice.speak(text, () => setSpeakingMsgId(null));
    }
  };

  const isFreshSession = activeSession.messages.length <= 1;

  return (
    <div className="relative flex h-full flex-col">
      {/* Top sticky header */}
      <header className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/85 px-4 py-3 backdrop-blur-xl lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <ShinneAvatar size="md" state={isStreaming ? "thinking" : voice.isSpeaking ? "speaking" : "idle"} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {profile.assistantName}
              </h1>
              <span className="hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] sm:inline-block">
                {settings.provider === "gemini" ? settings.geminiModel : settings.openaiModel}
              </span>
            </div>
            <p className="truncate text-[11.5px] text-[var(--text-muted)]">
              {schedule ? `${schedule.timeText} • ${schedule.badge}` : "Trợ lý cá nhân của anh Shin"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenVoiceCall}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-strong)] px-3 py-2 text-xs font-semibold text-[#18110c] shadow-[0_6px_20px_var(--accent-glow)] transition hover:brightness-105 active:scale-95 sm:px-3.5"
          >
            <Headphones className="h-3.5 w-3.5 shrink-0" />
            <span>Voice Call</span>
          </button>

          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            title="Cuộc trò chuyện mới"
          >
            <Plus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              showHistory
                ? "border-[var(--accent)]/50 bg-[var(--accent-tint)] text-[var(--accent)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            title="Lịch sử trò chuyện"
          >
            <History className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Collapsible session history popover */}
      {showHistory ? (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-3 lg:px-6">
          <div className="mx-auto max-w-3xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Lịch sử trò chuyện ({sessions.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  onNewSession();
                  setShowHistory(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Cuộc chat mới
              </button>
            </div>
            <div className="grid max-h-48 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {sessions.map((s) => {
                const active = s.id === activeSession.id;
                return (
                  <div
                    key={s.id}
                    className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                      active
                        ? "border-[var(--accent)]/40 bg-[var(--accent-tint)] text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSession(s.id);
                        setShowHistory(false);
                      }}
                      className="min-w-0 flex-1 truncate text-left font-medium"
                    >
                      {s.title}
                    </button>
                    {sessions.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.id)}
                        className="opacity-60 transition hover:text-rose-400 hover:opacity-100"
                        title="Xóa cuộc trò chuyện"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* API key onboarding banner if no key is set yet */}
      {!hasAnyApiKey ? (
        <div className="border-b border-[var(--accent)]/25 bg-[var(--accent-tint)] px-4 py-2.5 lg:px-6">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-[var(--text-primary)]">
              <strong className="text-[var(--accent-soft)]">Kích hoạt bộ não AI:</strong> Dán Gemini
              API Key (có gói miễn phí) hoặc OpenAI Key trong Cài đặt để Shinne trả lời trực tiếp.
            </p>
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-lg bg-[var(--accent)] px-3 py-1 font-semibold text-[#18110c] transition hover:brightness-105"
            >
              Mở Cài đặt Key
            </button>
          </div>
        </div>
      ) : null}

      {/* Scrollable conversation timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-5 lg:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-5 pb-4">
          {activeSession.messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
              >
                {!isUser ? <ShinneAvatar size="sm" className="mt-1" /> : null}

                <div
                  className={`group max-w-[88%] sm:max-w-[82%] ${
                    isUser
                      ? "rounded-2xl rounded-tr-sm border border-[var(--border-subtle)] bg-[var(--user-bubble)] px-4 py-3"
                      : "min-w-0 flex-1 space-y-2.5"
                  }`}
                >
                  {isUser ? (
                    <div className="space-y-1">
                      {msg.viaVoice ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--accent)]">
                          <Mic className="h-3 w-3" /> Giọng nói
                        </span>
                      ) : null}
                      <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[var(--text-primary)]">
                        {msg.content}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-2xl rounded-tl-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-sm">
                        <RichMessage content={msg.content} />

                        {/* Verified web sources */}
                        {msg.sources && msg.sources.length > 0 ? (
                          <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-2.5">
                            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                              <Globe className="h-3 w-3 text-[var(--accent)]" /> Nguồn tra cứu trực tiếp
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.sources.map((src, idx) => (
                                <a
                                  key={idx}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex max-w-[230px] items-center gap-1 truncate rounded-full border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent)]/50 hover:text-[var(--accent)]"
                                >
                                  <span className="truncate">{src.title}</span>
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                </a>
                              ))}
                            </div>
                          </div>
                        ) : null}

                        {/* Auto-applied companion actions */}
                        {msg.actionsApplied && msg.actionsApplied.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {msg.actionsApplied.map((act, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-tint)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-soft)]"
                              >
                                <Sparkles className="h-3 w-3" /> {act}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      {/* Subtle message action row */}
                      <div className="flex items-center gap-1.5 pl-1 opacity-75 transition group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => handleSpeakMessage(msg.id, msg.content)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
                            speakingMsgId === msg.id && voice.isSpeaking
                              ? "bg-[var(--accent-tint)] text-[var(--accent)]"
                              : "text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {speakingMsgId === msg.id && voice.isSpeaking ? (
                            <>
                              <VolumeX className="h-3.5 w-3.5" /> Dừng đọc
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3.5 w-3.5" /> Nghe
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" /> Đã chép
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Chép
                            </>
                          )}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* Streaming assistant message bubble */}
          {isStreaming ? (
            <div className="flex gap-3">
              <ShinneAvatar size="sm" state="thinking" className="mt-1" />
              <div className="max-w-[88%] flex-1 rounded-2xl rounded-tl-sm border border-[var(--accent)]/30 bg-[var(--bg-surface)] px-4 py-3.5 sm:max-w-[82%]">
                {streamingContent ? (
                  <RichMessage content={streamingContent} />
                ) : (
                  <div className="flex items-center gap-2 py-1 text-xs text-[var(--text-secondary)]">
                    <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-[var(--accent)]" />
                    <span
                      className="inline-block h-2 w-2 animate-bounce rounded-full bg-[var(--accent)]"
                      style={{ animationDelay: "0.15s" }}
                    />
                    <span
                      className="inline-block h-2 w-2 animate-bounce rounded-full bg-[var(--accent)]"
                      style={{ animationDelay: "0.3s" }}
                    />
                    <span className="ml-1">Shinne đang suy nghĩ & tra cứu cho anh...</span>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* Tailored quick-start cards on fresh session */}
          {isFreshSession && !isStreaming ? (
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => void onSendMessage(q.prompt)}
                  className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[var(--accent)]/45 hover:bg-[var(--bg-surface-elevated)]"
                >
                  <p className="text-xs font-semibold text-[var(--accent-soft)] group-hover:text-[var(--accent)]">
                    {q.label}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {q.prompt}
                  </p>
                </button>
              ))}
            </div>
          ) : null}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Tactile sticky composer */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-app)]/90 px-4 py-3 backdrop-blur-xl lg:px-6">
        <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
          {voice.isListening ? (
            <div className="mb-2 flex items-center justify-between rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-tint)] px-3 py-1.5 text-xs text-[var(--accent-soft)]">
              <span className="flex items-center gap-2 truncate">
                <span className="h-2 w-2 animate-ping rounded-full bg-[var(--accent)]" />
                {voice.interimTranscript || "Đang nghe tiếng Việt... cứ nói tự nhiên nhé anh Shin"}
              </span>
              <button
                type="button"
                onClick={voice.stopListening}
                className="ml-2 shrink-0 font-semibold text-[var(--accent)] hover:underline"
              >
                Dừng
              </button>
            </div>
          ) : null}

          {voice.voiceError ? (
            <div className="mb-2 flex items-center justify-between rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
              <span>{voice.voiceError}</span>
              <button
                type="button"
                onClick={voice.clearVoiceError}
                className="ml-2 text-xs underline"
              >
                Đóng
              </button>
            </div>
          ) : null}

          <div className="flex items-end gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-input)] p-2 shadow-sm transition focus-within:border-[var(--accent)]/70 focus-within:shadow-[0_0_0_3px_var(--accent-tint)]">
            <button
              type="button"
              onClick={handleQuickDictation}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                voice.isListening
                  ? "bg-rose-500 text-white shadow-md"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]"
              }`}
              title={voice.isListening ? "Dừng ghi âm" : "Nói để nhập văn bản"}
            >
              {voice.isListening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Nhắn gì đó cho Shinne..."
              className="max-h-40 min-h-[40px] flex-1 resize-none overflow-y-auto bg-transparent py-2 text-[14.5px] leading-snug text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />

            <button
              type="button"
              onClick={onToggleWebSearch}
              className={`hidden h-10 items-center gap-1 rounded-xl border px-2.5 text-[11.5px] font-medium transition sm:inline-flex ${
                settings.enableWebSearch
                  ? "border-[var(--accent)]/35 bg-[var(--accent-tint)] text-[var(--accent-soft)]"
                  : "border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              }`}
              title="Bật/tắt tra cứu Internet thời gian thực"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Web</span>
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/90 text-white transition hover:bg-rose-500"
                title="Dừng trả lời"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[#18110c] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-35"
                title="Gửi tin nhắn"
              >
                <ArrowUp className="h-5 w-5 stroke-[2.4]" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
