"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckSquare,
  Download,
  Headphones,
  MessageCircle,
  Newspaper,
  Settings,
  Sparkles,
  UserRound,
} from "lucide-react";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { useVoiceEngine } from "@/hooks/useVoiceEngine";
import { createDefaultState, createInitialSession } from "@/lib/default-data";
import { getScheduleStatus } from "@/lib/schedule";
import {
  exportAppStateJson,
  importAppStateJson,
  loadAppState,
  saveAppState,
} from "@/lib/storage";
import type {
  ActiveTab,
  AISettings,
  BriefingSnapshot,
  ChatMessage,
  ChatSession,
  MemoryCategory,
  MemoryItem,
  NoteItem,
  ShinneAppState,
  SourceLink,
  TaskCategory,
  TaskItem,
  UserProfile,
} from "@/lib/types";
import { BriefingView } from "./BriefingView";
import { ChatView } from "./ChatView";
import { ProfileMemoryView } from "./ProfileMemoryView";
import { SettingsView } from "./SettingsView";
import { ShinneAvatar } from "./ShinneAvatar";
import { VoiceCallModal } from "./VoiceCallModal";
import { WorkspaceView } from "./WorkspaceView";

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function ShinneApp() {
  const [state, setState] = useState<ShinneAppState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("chat");
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState({
    hasServerGeminiKey: false,
    hasServerOpenaiKey: false,
  });

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [isRefreshingBriefing, setIsRefreshingBriefing] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const voice = useVoiceEngine(state.settings);
  const pwa = usePWAInstall();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3400);
  }, []);

  // Hydrate persisted state & client clock on mount (zero SSR hydration mismatch)
  useEffect(() => {
    const loaded = loadAppState();
    setState(loaded);
    setNow(new Date());
    setHydrated(true);
    document.documentElement.dataset.theme = loaded.settings.theme;

    const clockTimer = setInterval(() => setNow(new Date()), 30000);

    fetch("/api/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setServerStatus({
            hasServerGeminiKey: Boolean(data.hasServerGeminiKey),
            hasServerOpenaiKey: Boolean(data.hasServerOpenaiKey),
          });
        }
      })
      .catch(() => {});

    return () => clearInterval(clockTimer);
  }, []);

  // Persist to localStorage & sync theme attribute
  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
    document.documentElement.dataset.theme = state.settings.theme;
  }, [state, hydrated]);

  const activeSession: ChatSession = useMemo(() => {
    return (
      state.sessions.find((s) => s.id === state.activeSessionId) ?? state.sessions[0]
    );
  }, [state.sessions, state.activeSessionId]);

  const hasAnyApiKey = Boolean(
    state.settings.geminiApiKey ||
      state.settings.openaiApiKey ||
      serverStatus.hasServerGeminiKey ||
      serverStatus.hasServerOpenaiKey
  );

  const schedule = useMemo(
    () => (now ? getScheduleStatus(state.profile.schedule, now) : null),
    [now, state.profile.schedule]
  );
  const openTasksCount = state.tasks.filter((t) => !t.done).length;

  const buildAuthHeaders = useCallback((s: AISettings) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (s.geminiApiKey) headers["x-gemini-key"] = s.geminiApiKey;
    if (s.openaiApiKey) headers["x-openai-key"] = s.openaiApiKey;
    return headers;
  }, []);

  const runBackgroundMemoryExtraction = useCallback(
    async (sessionId: string, assistantMsgId: string, userMessage: string, assistantReply: string) => {
      const current = stateRef.current;
      if (!current.settings.autoExtractMemory) return;

      try {
        const res = await fetch("/api/memory", {
          method: "POST",
          headers: buildAuthHeaders(current.settings),
          body: JSON.stringify({
            userMessage,
            assistantReply,
            existingMemories: current.memories,
            provider: current.settings.provider,
            model:
              current.settings.provider === "gemini"
                ? current.settings.geminiModel
                : current.settings.openaiModel,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          newMemories?: Array<{ content: string; category: MemoryCategory }>;
          newTasks?: Array<{
            title: string;
            priority: "high" | "medium" | "low";
            category: TaskCategory;
            dueLabel?: string;
          }>;
          newNotes?: Array<{ title: string; content: string; tag: string }>;
        };

        const actionsApplied: string[] = [];
        const addedMems: MemoryItem[] = (data.newMemories ?? [])
          .filter((m) => m.content?.trim())
          .map((m) => ({
            id: uid("mem"),
            content: m.content.trim(),
            category: m.category,
            source: "auto",
            pinned: false,
            createdAt: new Date().toISOString(),
          }));

        const addedTasks: TaskItem[] = (data.newTasks ?? [])
          .filter((t) => t.title?.trim())
          .map((t) => ({
            id: uid("task"),
            title: t.title.trim(),
            done: false,
            priority: t.priority || "medium",
            category: t.category || "ca-nhan",
            dueLabel: t.dueLabel,
            createdAt: new Date().toISOString(),
          }));

        const addedNotes: NoteItem[] = (data.newNotes ?? [])
          .filter((n) => n.title?.trim() || n.content?.trim())
          .map((n) => ({
            id: uid("note"),
            title: n.title?.trim() || "Ghi chú từ chat",
            content: n.content?.trim() || "",
            tag: n.tag?.trim() || "Ghi chú",
            pinned: false,
            updatedAt: new Date().toISOString(),
          }));

        if (addedMems.length > 0) {
          actionsApplied.push(`Đã ghi nhớ ${addedMems.length} điều mới`);
        }
        if (addedTasks.length > 0) {
          actionsApplied.push(`Đã thêm ${addedTasks.length} việc cần làm`);
        }
        if (addedNotes.length > 0) {
          actionsApplied.push(`Đã lưu ghi chú "${addedNotes[0].title}"`);
        }

        if (actionsApplied.length === 0) return;

        setState((prev) => ({
          ...prev,
          memories: [...addedMems, ...prev.memories],
          tasks: [...addedTasks, ...prev.tasks],
          notes: [...addedNotes, ...prev.notes],
          sessions: prev.sessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, actionsApplied } : m
                  ),
                }
          ),
        }));

        showToast(`Shinne: ${actionsApplied.join(" • ")}`);
      } catch {
        // Silent background companion extraction
      }
    },
    [buildAuthHeaders, showToast]
  );

  const sendMessage = useCallback(
    async (text: string, opts?: { viaVoice?: boolean }): Promise<string | null> => {
      const trimmed = text.trim();
      if (!trimmed) return null;

      const current = stateRef.current;
      const targetSessionId = current.activeSessionId;
      const targetSession =
        current.sessions.find((s) => s.id === targetSessionId) ?? current.sessions[0];

      const userMsg: ChatMessage = {
        id: uid("msg-u"),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
        viaVoice: opts?.viaVoice,
      };

      const shouldRetitle = targetSession.messages.length <= 1;
      const nextTitle = shouldRetitle
        ? trimmed.length > 42
          ? `${trimmed.slice(0, 42)}…`
          : trimmed
        : targetSession.title;

      const updatedHistory = [...targetSession.messages, userMsg];

      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === targetSession.id
            ? {
                ...s,
                title: nextTitle,
                messages: [...s.messages, userMsg],
                updatedAt: new Date().toISOString(),
              }
            : s
        ),
      }));

      // Helpful in-character guidance when no API key is configured yet
      if (!hasAnyApiKey) {
        const guideReply = `Anh Shin ơi, em đã nhận tin nhắn rồi nhưng hiện chưa có **API Key** để kết nối bộ não AI.

Anh chỉ mất 30 giây để bật em lên nè:
1. Vào mục **Cài đặt** (biểu tượng bánh răng).
2. Lấy **Google Gemini API Key miễn phí** tại [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (hoặc dán **OpenAI Key** nếu anh có).
3. Dán vào ô Key là anh em mình trò chuyện, tra cứu web và gọi **Voice Call** thả ga ngay!`;

        const assistantMsg: ChatMessage = {
          id: uid("msg-a"),
          role: "assistant",
          content: guideReply,
          createdAt: new Date().toISOString(),
        };

        setState((prev) => ({
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === targetSession.id
              ? {
                  ...s,
                  messages: [...s.messages, assistantMsg],
                  updatedAt: new Date().toISOString(),
                }
              : s
          ),
        }));
        return guideReply;
      }

      setIsStreaming(true);
      setStreamingContent("");

      const controller = new AbortController();
      abortRef.current = controller;

      let fullReply = "";
      let sources: SourceLink[] = [];

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          signal: controller.signal,
          headers: buildAuthHeaders(current.settings),
          body: JSON.stringify({
            messages: updatedHistory.map((m) => ({
              role: m.role,
              content: m.content,
            })),
            profile: current.profile,
            memories: current.memories,
            tasks: current.tasks,
            notes: current.notes,
            provider: current.settings.provider,
            model:
              current.settings.provider === "gemini"
                ? current.settings.geminiModel
                : current.settings.openaiModel,
            enableWebSearch: current.settings.enableWebSearch,
            voiceMode: Boolean(opts?.viaVoice),
          }),
        });

        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { message?: string };
          throw new Error(
            errBody.message || `Không thể kết nối AI (mã lỗi ${res.status}). Anh kiểm tra lại API Key nhé.`
          );
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("Không đọc được luồng phản hồi từ server.");

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const ev = JSON.parse(line) as {
                type: string;
                text?: string;
                sources?: SourceLink[];
                message?: string;
              };
              if (ev.type === "delta" && ev.text) {
                fullReply += ev.text;
                setStreamingContent(fullReply);
              } else if (ev.type === "sources" && Array.isArray(ev.sources)) {
                sources = ev.sources;
              } else if (ev.type === "error" && ev.message) {
                throw new Error(ev.message);
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && !parseErr.message.includes("JSON")) {
                throw parseErr;
              }
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          const errText =
            err instanceof Error
              ? err.message
              : "Có chút trục trặc kết nối, anh Shin thử lại giúp em nhé.";
          fullReply = fullReply
            ? `${fullReply}\n\n*(Gián đoạn: ${errText})*`
            : `Ôi, em gặp chút lỗi kết nối rồi anh Shin ơi: **${errText}**\n\nAnh kiểm tra lại API Key hoặc thử chuyển model khác trong mục **Cài đặt** nhé.`;
        }
      } finally {
        setIsStreaming(false);
        setStreamingContent("");
        abortRef.current = null;
      }

      if (!fullReply.trim()) return null;

      const assistantMsg: ChatMessage = {
        id: uid("msg-a"),
        role: "assistant",
        content: fullReply.trim(),
        createdAt: new Date().toISOString(),
        sources: sources.length > 0 ? sources : undefined,
        viaVoice: opts?.viaVoice,
      };

      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === targetSession.id
            ? {
                ...s,
                messages: [...s.messages, assistantMsg],
                updatedAt: new Date().toISOString(),
              }
            : s
        ),
      }));

      // Quietly extract new memories/tasks/notes in background
      void runBackgroundMemoryExtraction(
        targetSession.id,
        assistantMsg.id,
        trimmed,
        fullReply.trim()
      );

      return fullReply.trim();
    },
    [buildAuthHeaders, hasAnyApiKey, runBackgroundMemoryExtraction]
  );

  const handleStopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleRefreshBriefing = useCallback(async () => {
    setIsRefreshingBriefing(true);
    setBriefingError(null);
    const current = stateRef.current;

    try {
      const res = await fetch("/api/briefing", {
        method: "POST",
        headers: buildAuthHeaders(current.settings),
        body: JSON.stringify({
          profile: current.profile,
          provider: current.settings.provider,
          model:
            current.settings.provider === "gemini"
              ? current.settings.geminiModel
              : current.settings.openaiModel,
        }),
      });
      const data = (await res.json()) as BriefingSnapshot & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Không thể làm mới điểm tin lúc này.");
      }
      setState((prev) => ({ ...prev, briefing: data }));
      showToast("Đã cập nhật Điểm tin sáng mới nhất cho anh Shin!");
    } catch (err) {
      setBriefingError(
        err instanceof Error ? err.message : "Lỗi cập nhật điểm tin. Anh thử lại nhé."
      );
    } finally {
      setIsRefreshingBriefing(false);
    }
  }, [buildAuthHeaders, showToast]);

  const handleAskShinneFromElsewhere = useCallback(
    (prompt: string) => {
      setActiveTab("chat");
      void sendMessage(prompt);
    },
    [sendMessage]
  );

  const handleNewSession = useCallback(() => {
    const fresh: ChatSession = {
      id: uid("session"),
      title: "Cuộc trò chuyện mới",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: uid("msg-greet"),
          role: "assistant",
          createdAt: new Date().toISOString(),
          content: `${schedule?.greeting ?? "Chào anh Shin"}! Anh Shin cần em hỗ trợ việc gì bây giờ nào?`,
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      sessions: [fresh, ...prev.sessions],
      activeSessionId: fresh.id,
    }));
  }, [schedule?.greeting]);

  const handleDeleteSession = useCallback((id: string) => {
    setState((prev) => {
      const remaining = prev.sessions.filter((s) => s.id !== id);
      const nextSessions = remaining.length > 0 ? remaining : [createInitialSession()];
      return {
        ...prev,
        sessions: nextSessions,
        activeSessionId:
          prev.activeSessionId === id ? nextSessions[0].id : prev.activeSessionId,
      };
    });
  }, []);

  // Last spoken turn text for VoiceCallModal captions
  const lastUserMsg = useMemo(() => {
    const rev = [...activeSession.messages].reverse();
    return rev.find((m) => m.role === "user")?.content ?? "";
  }, [activeSession.messages]);

  const lastAssistantMsg = useMemo(() => {
    const rev = [...activeSession.messages].reverse();
    return rev.find((m) => m.role === "assistant")?.content ?? "";
  }, [activeSession.messages]);

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "chat", label: "Trò chuyện", shortLabel: "Chat", icon: MessageCircle },
    { id: "briefing", label: "Điểm tin sáng", shortLabel: "Điểm tin", icon: Newspaper },
    {
      id: "workspace",
      label: "Việc & Ghi chú",
      shortLabel: "Việc",
      icon: CheckSquare,
      badge: openTasksCount > 0 ? openTasksCount : undefined,
    },
    { id: "profile", label: "Hồ sơ & Trí nhớ", shortLabel: "Hồ sơ", icon: UserRound },
    { id: "settings", label: "Cài đặt AI", shortLabel: "Cài đặt", icon: Settings },
  ];

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden w-[264px] shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 lg:flex">
        <div className="space-y-5">
          {/* Brand */}
          <div className="flex items-center gap-3 px-1">
            <ShinneAvatar size="md" state={isStreaming ? "thinking" : "idle"} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
                {state.profile.assistantName}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                Người em trợ lý của {state.profile.callUserAs}
              </p>
            </div>
          </div>

          {/* Live Hanoi schedule pulse card */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono font-semibold text-[var(--accent)]">
                {schedule?.timeText ?? "--:--"}
              </span>
              <span className="text-[var(--text-muted)]">{schedule?.dayName ?? "Hà Nội"}</span>
            </div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {schedule?.badge ?? "Sẵn sàng đồng hành"}
            </p>
            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              {openTasksCount > 0
                ? `Còn ${openTasksCount} việc đang mở • ${state.memories.length} trí nhớ`
                : `Sạch việc hôm nay • ${state.memories.length} trí nhớ`}
            </p>
          </div>

          {/* Primary Nav */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${
                    active
                      ? "bg-[var(--accent-tint)] text-[var(--accent-soft)] shadow-[inset_0_0_0_1px_rgba(240,154,100,0.28)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${active ? "text-[var(--accent)]" : ""}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="rounded-full bg-[var(--accent)]/20 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--accent-soft)]">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom quick Voice & PWA install actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => setVoiceCallOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-strong)] px-4 py-3 text-xs font-bold text-[#18110c] shadow-[0_10px_28px_var(--accent-glow)] transition hover:brightness-105 active:scale-[0.99]"
          >
            <Headphones className="h-4 w-4" />
            <span>Gọi thoại với Shinne</span>
          </button>

          {pwa.canInstallPrompt && !pwa.isInstalled ? (
            <button
              type="button"
              onClick={() => void pwa.triggerInstall()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-[11.5px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)]/50 hover:text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Cài App ra màn hình</span>
            </button>
          ) : null}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <main className="min-h-0 flex-1 overflow-hidden">
          {activeTab === "chat" ? (
            <ChatView
              profile={state.profile}
              schedule={schedule}
              settings={state.settings}
              sessions={state.sessions}
              activeSession={activeSession}
              hasAnyApiKey={hasAnyApiKey}
              isStreaming={isStreaming}
              streamingContent={streamingContent}
              voice={voice}
              onSelectSession={(id) =>
                setState((prev) => ({ ...prev, activeSessionId: id }))
              }
              onNewSession={handleNewSession}
              onDeleteSession={handleDeleteSession}
              onSendMessage={sendMessage}
              onStopStreaming={handleStopStreaming}
              onOpenVoiceCall={() => setVoiceCallOpen(true)}
              onOpenSettings={() => setActiveTab("settings")}
              onToggleWebSearch={() =>
                setState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    enableWebSearch: !prev.settings.enableWebSearch,
                  },
                }))
              }
            />
          ) : activeTab === "briefing" ? (
            <BriefingView
              profile={state.profile}
              schedule={schedule}
              briefing={state.briefing}
              isRefreshing={isRefreshingBriefing}
              error={briefingError}
              voice={voice}
              onRefresh={() => void handleRefreshBriefing()}
              onAskShinne={handleAskShinneFromElsewhere}
            />
          ) : activeTab === "workspace" ? (
            <WorkspaceView
              tasks={state.tasks}
              notes={state.notes}
              onAddTask={(task) => {
                setState((prev) => ({
                  ...prev,
                  tasks: [
                    {
                      ...task,
                      id: uid("task"),
                      done: false,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev.tasks,
                  ],
                }));
                showToast("Đã thêm việc mới vào danh sách của anh!");
              }}
              onToggleTask={(id) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === id ? { ...t, done: !t.done } : t
                  ),
                }))
              }
              onDeleteTask={(id) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.filter((t) => t.id !== id),
                }))
              }
              onAddNote={(note) => {
                setState((prev) => ({
                  ...prev,
                  notes: [
                    {
                      ...note,
                      id: uid("note"),
                      updatedAt: new Date().toISOString(),
                    },
                    ...prev.notes,
                  ],
                }));
                showToast("Đã lưu ghi chú mới!");
              }}
              onUpdateNote={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  notes: prev.notes.map((n) =>
                    n.id === id
                      ? { ...n, ...patch, updatedAt: new Date().toISOString() }
                      : n
                  ),
                }))
              }
              onDeleteNote={(id) =>
                setState((prev) => ({
                  ...prev,
                  notes: prev.notes.filter((n) => n.id !== id),
                }))
              }
              onAskShinne={handleAskShinneFromElsewhere}
            />
          ) : activeTab === "profile" ? (
            <ProfileMemoryView
              profile={state.profile}
              memories={state.memories}
              onSaveProfile={(updatedProfile: UserProfile) => {
                setState((prev) => ({ ...prev, profile: updatedProfile }));
                showToast("Shinne đã cập nhật hồ sơ mới của anh Shin!");
              }}
              onAddMemory={(content, category) => {
                const mem: MemoryItem = {
                  id: uid("mem"),
                  content,
                  category,
                  source: "manual",
                  pinned: false,
                  createdAt: new Date().toISOString(),
                };
                setState((prev) => ({
                  ...prev,
                  memories: [mem, ...prev.memories],
                }));
                showToast("Shinne đã ghi nhớ điều này rồi nhé!");
              }}
              onTogglePinMemory={(id) =>
                setState((prev) => ({
                  ...prev,
                  memories: prev.memories.map((m) =>
                    m.id === id ? { ...m, pinned: !m.pinned } : m
                  ),
                }))
              }
              onDeleteMemory={(id) =>
                setState((prev) => ({
                  ...prev,
                  memories: prev.memories.filter((m) => m.id !== id),
                }))
              }
            />
          ) : (
            <SettingsView
              settings={state.settings}
              serverStatus={serverStatus}
              voice={voice}
              pwa={pwa}
              onUpdateSettings={(patch) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, ...patch },
                }))
              }
              onUpdateVoiceSettings={(patch) =>
                setState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    voice: { ...prev.settings.voice, ...patch },
                  },
                }))
              }
              onExportBackup={() => {
                const json = exportAppStateJson(stateRef.current);
                const blob = new Blob([json], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `shinne-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showToast("Đã tải file sao lưu dữ liệu Shinne!");
              }}
              onImportBackup={(raw) => {
                const imported = importAppStateJson(raw, stateRef.current);
                setState(imported);
                showToast("Đã nhập dữ liệu sao lưu thành công!");
              }}
              onResetDefaults={() => {
                const fresh = createDefaultState();
                // Preserve user's entered API keys on reset
                fresh.settings.geminiApiKey = stateRef.current.settings.geminiApiKey;
                fresh.settings.openaiApiKey = stateRef.current.settings.openaiApiKey;
                setState(fresh);
                showToast("Đã khôi phục dữ liệu mẫu ban đầu của anh Shin!");
              }}
            />
          )}
        </main>

        {/* Mobile Bottom App Tab Bar */}
        <nav className="flex shrink-0 items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/95 px-2 pt-2 backdrop-blur-xl pb-safe lg:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex min-w-[58px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 transition ${
                  active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.shortLabel}</span>
                {item.badge ? (
                  <span className="absolute right-2 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-[#18110c]">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Full-Screen Hands-Free Voice Call Modal */}
      <VoiceCallModal
        open={voiceCallOpen}
        onClose={() => setVoiceCallOpen(false)}
        voice={voice}
        settings={state.settings}
        isThinking={isStreaming}
        lastUserText={lastUserMsg}
        lastAssistantText={lastAssistantMsg}
        streamingText={streamingContent}
        onToggleContinuous={() =>
          setState((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              voice: {
                ...prev.settings.voice,
                continuousVoice: !prev.settings.voice.continuousVoice,
              },
            },
          }))
        }
        onSendVoiceMessage={(spoken) => sendMessage(spoken, { viaVoice: true })}
      />

      {/* Warm subtle companion toast */}
      {toast ? (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-40 -translate-x-1/2 lg:bottom-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/40 bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-soft)] backdrop-blur-xl">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{toast}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
