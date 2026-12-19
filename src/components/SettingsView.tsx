"use client";

import React, { useRef, useState } from "react";
import {
  Check,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Moon,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
  Upload,
  Volume2,
} from "lucide-react";
import { MODEL_OPTIONS } from "@/lib/default-data";
import type { AISettings, ProviderId } from "@/lib/types";
import type { UseVoiceEngineResult } from "@/hooks/useVoiceEngine";

interface SettingsViewProps {
  settings: AISettings;
  serverStatus: { hasServerGeminiKey: boolean; hasServerOpenaiKey: boolean };
  voice: UseVoiceEngineResult;
  pwa: {
    canInstallPrompt: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    triggerInstall: () => Promise<boolean>;
  };
  onUpdateSettings: (patch: Partial<AISettings>) => void;
  onUpdateVoiceSettings: (patch: Partial<AISettings["voice"]>) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onResetDefaults: () => void;
}

export function SettingsView({
  settings,
  serverStatus,
  voice,
  pwa,
  onUpdateSettings,
  onUpdateVoiceSettings,
  onExportBackup,
  onImportBackup,
  onResetDefaults,
}: SettingsViewProps) {
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importOk, setImportOk] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const modelsForProvider = MODEL_OPTIONS.filter((m) => m.provider === settings.provider);
  const viVoices = voice.availableVoices.filter((v) =>
    v.lang.toLowerCase().startsWith("vi")
  );
  const voiceChoices = viVoices.length > 0 ? viVoices : voice.availableVoices.slice(0, 12);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportBackup(String(reader.result || ""));
        setImportError(null);
        setImportOk(true);
        setTimeout(() => setImportOk(false), 2500);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : "File sao lưu không hợp lệ");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Cài đặt AI, Giọng nói & Ứng dụng
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Chuyển đổi linh hoạt giữa Google Gemini & OpenAI, tùy chỉnh giọng đọc và cài Shinne thành app riêng trên PC & điện thoại.
          </p>
        </div>

        {/* AI Provider & API Keys */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)]">
              <Cpu className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Bộ não AI & API Key
              </h2>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                API Key được lưu cục bộ trên trình duyệt của anh và gửi trực tiếp qua kết nối mã hóa — không lưu lên server thứ ba.
              </p>
            </div>
          </div>

          {/* Provider selector cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                {
                  id: "gemini" as ProviderId,
                  title: "Google Gemini",
                  subtitle: "Có gói Free API Key • Google Search gốc • Tiếng Việt cực mượt",
                  hasKey: Boolean(settings.geminiApiKey || serverStatus.hasServerGeminiKey),
                },
                {
                  id: "openai" as ProviderId,
                  title: "OpenAI (GPT)",
                  subtitle: "GPT-4.1 / GPT-4o • Giọng đọc AI tự nhiên • Kèm tìm kiếm Web",
                  hasKey: Boolean(settings.openaiApiKey || serverStatus.hasServerOpenaiKey),
                },
              ] as const
            ).map((p) => {
              const active = settings.provider === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onUpdateSettings({ provider: p.id })}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-tint)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-app)]/60 hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {p.title}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        p.hasKey
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-stone-500/20 text-[var(--text-muted)]"
                      }`}
                    >
                      {p.hasKey ? "Đã sẵn sàng" : "Chưa có Key"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                    {p.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Model picker for active provider */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Chọn Model cho {settings.provider === "gemini" ? "Google Gemini" : "OpenAI"}
            </p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {modelsForProvider.map((m) => {
                const selectedModel =
                  settings.provider === "gemini" ? settings.geminiModel : settings.openaiModel;
                const active = selectedModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings(
                        settings.provider === "gemini"
                          ? { geminiModel: m.id }
                          : { openaiModel: m.id }
                      )
                    }
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-tint)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-app)]/50 hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{m.label}</p>
                    <span className="mt-1 inline-block rounded-md bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--accent-soft)]">
                      {m.badge}
                    </span>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      {m.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* API Key inputs */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                  <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Google Gemini API Key</span>
                </label>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                >
                  Lấy key free <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="relative">
                <input
                  type={showGeminiKey ? "text" : "password"}
                  value={settings.geminiApiKey}
                  onChange={(e) => onUpdateSettings({ geminiApiKey: e.target.value.trim() })}
                  placeholder={
                    serverStatus.hasServerGeminiKey
                      ? "Đang có sẵn từ server (.env.local)"
                      : "AIzaSy..."
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2.5 pl-3.5 pr-10 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showGeminiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                  <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>OpenAI API Key</span>
                </label>
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                >
                  Lấy OpenAI key <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="relative">
                <input
                  type={showOpenaiKey ? "text" : "password"}
                  value={settings.openaiApiKey}
                  onChange={(e) => onUpdateSettings({ openaiApiKey: e.target.value.trim() })}
                  placeholder={
                    serverStatus.hasServerOpenaiKey
                      ? "Đang có sẵn từ server (.env.local)"
                      : "sk-..."
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2.5 pl-3.5 pr-10 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowOpenaiKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showOpenaiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Intelligence toggles */}
          <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/50 p-3.5">
              <div className="space-y-0.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Globe className="h-3.5 w-3.5 text-[var(--accent)]" /> Tra cứu Web thời gian thực
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Tự tìm tin tức, model AI mới, gói free/sale trực tiếp trên mạng.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.enableWebSearch}
                onChange={(e) => onUpdateSettings({ enableWebSearch: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/50 p-3.5">
              <div className="space-y-0.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" /> Tự động học Trí nhớ & Việc
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Tự lưu thông tin mới về anh và tự tạo task/ghi chú khi anh nhắc.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoExtractMemory}
                onChange={(e) => onUpdateSettings({ autoExtractMemory: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>
          </div>
        </section>

        {/* Voice Chat Settings */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)]">
                <Volume2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Giọng nói & Voice Chat 2 chiều
                </h2>
                <p className="text-[11.5px] text-[var(--text-muted)]">
                  Tùy chọn giọng đọc miễn phí phản hồi tức thì hoặc giọng AI tự nhiên cao cấp.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void voice.speak(
                  "Chào anh Shin! Em là Shinne đây, hôm nay anh có muốn em giúp lên lịch hay điểm tin công nghệ mới không?"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-tint)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-soft)] transition hover:bg-[var(--accent)]/20"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Thử giọng Shinne</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                {
                  id: "browser" as const,
                  title: "Giọng Trình Duyệt",
                  desc: "Miễn phí 100%, phản hồi tức thì (Microsoft Hoài My / Google vi-VN).",
                },
                {
                  id: "openai" as const,
                  title: "OpenAI AI Voice",
                  desc: "Giọng truyền cảm tự nhiên (gpt-4o-mini-tts), cần OpenAI Key.",
                },
                {
                  id: "gemini" as const,
                  title: "Gemini AI Voice",
                  desc: "Giọng Gemini TTS thế hệ mới, cần Gemini API Key.",
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateVoiceSettings({ ttsEngine: opt.id })}
                className={`rounded-xl border p-3 text-left transition ${
                  settings.voice.ttsEngine === opt.id
                    ? "border-[var(--accent)] bg-[var(--accent-tint)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-app)]/50 hover:border-[var(--border-strong)]"
                }`}
              >
                <p className="text-xs font-semibold text-[var(--text-primary)]">{opt.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {opt.desc}
                </p>
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {settings.voice.ttsEngine === "browser" ? (
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Chọn giọng đọc trên máy ({viVoices.length} giọng tiếng Việt)
                </span>
                <select
                  value={settings.voice.browserVoiceURI}
                  onChange={(e) => onUpdateVoiceSettings({ browserVoiceURI: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="">Tự chọn giọng tiếng Việt tự nhiên nhất</option>
                  {voiceChoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </label>
            ) : settings.voice.ttsEngine === "openai" ? (
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Giọng OpenAI
                </span>
                <select
                  value={settings.voice.openaiVoice}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      openaiVoice: e.target.value as AISettings["voice"]["openaiVoice"],
                    })
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="nova">Nova (Ấm áp, thân thiện — khuyên dùng)</option>
                  <option value="shimmer">Shimmer (Nhẹ nhàng, sáng)</option>
                  <option value="alloy">Alloy (Cân bằng, rõ ràng)</option>
                  <option value="echo">Echo (Trầm ấm)</option>
                </select>
              </label>
            ) : (
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Giọng Gemini
                </span>
                <select
                  value={settings.voice.geminiVoice}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      geminiVoice: e.target.value as AISettings["voice"]["geminiVoice"],
                    })
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="Aoede">Aoede (Nhẹ nhàng, tự nhiên)</option>
                  <option value="Kore">Kore (Sắc nét, trẻ trung)</option>
                  <option value="Zephyr">Zephyr (Ấm áp, dễ nghe)</option>
                  <option value="Puck">Puck (Năng động)</option>
                </select>
              </label>
            )}

            <label className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>Tốc độ đọc</span>
                <span className="font-mono text-[var(--accent)]">
                  {settings.voice.speechRate.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.4}
                step={0.05}
                value={settings.voice.speechRate}
                onChange={(e) => onUpdateVoiceSettings({ speechRate: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/50 p-3">
              <span className="text-xs text-[var(--text-primary)]">
                Tự đọc câu trả lời trong mục Chat
              </span>
              <input
                type="checkbox"
                checked={settings.voice.autoSpeakInChat}
                onChange={(e) => onUpdateVoiceSettings({ autoSpeakInChat: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/50 p-3">
              <span className="text-xs text-[var(--text-primary)]">
                Nghe lại liên tục trong Voice Call (rảnh tay)
              </span>
              <input
                type="checkbox"
                checked={settings.voice.continuousVoice}
                onChange={(e) => onUpdateVoiceSettings({ continuousVoice: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>
          </div>
        </section>

        {/* PWA Install & Multi-device Guide */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)]">
                <Smartphone className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Cài thành ứng dụng riêng trên Máy tính & Điện thoại (PWA)
                </h2>
                <p className="text-[11.5px] text-[var(--text-muted)]">
                  Mở bằng icon riêng toàn màn hình như ứng dụng thật, không vướng thanh địa chỉ trình duyệt.
                </p>
              </div>
            </div>

            {pwa.isInstalled ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Check className="h-3.5 w-3.5" /> Đang chạy dạng App
              </span>
            ) : pwa.canInstallPrompt ? (
              <button
                type="button"
                onClick={() => void pwa.triggerInstall()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#18110c] shadow-[0_6px_20px_var(--accent-glow)] transition hover:brightness-105"
              >
                <Download className="h-4 w-4" /> Cài ứng dụng Shinne ngay
              </button>
            ) : null}
          </div>

          <div className="grid gap-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/60 p-3.5">
              <p className="font-semibold text-[var(--text-primary)]">Trên Windows / Mac</p>
              <p className="mt-1">
                Mở bằng Chrome hoặc Edge → bấm biểu tượng <strong>Cài đặt (màn hình có mũi tên)</strong> bên phải thanh địa chỉ → ghim icon Shinne ra Desktop/Taskbar.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/60 p-3.5">
              <p className="font-semibold text-[var(--text-primary)]">Trên iPhone (Safari)</p>
              <p className="mt-1">
                Mở link Shinne bằng Safari → bấm nút <strong>Chia sẻ (Share)</strong> ở giữa dưới → chọn <strong>Thêm vào MH chính (Add to Home Screen)</strong>.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/60 p-3.5">
              <p className="font-semibold text-[var(--text-primary)]">Trên Android (Chrome)</p>
              <p className="mt-1">
                Mở bằng Chrome → bấm dấu <strong>3 chấm ⋮</strong> góc trên phải → chọn <strong>Cài đặt ứng dụng</strong> để có icon Shinne trên màn hình chính.
              </p>
            </div>
          </div>
        </section>

        {/* Appearance & Backup Sync */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Giao diện & Sao lưu đồng bộ giữa PC – Điện thoại
              </h2>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                Xuất file sao lưu toàn bộ hồ sơ, trí nhớ, ghi chú & lịch sử chat để chuyển qua lại giữa các thiết bị bất cứ lúc nào.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-1">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: "dark" })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  settings.theme === "dark"
                    ? "bg-[var(--accent-tint)] text-[var(--accent-soft)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Tối ấm
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: "light" })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  settings.theme === "light"
                    ? "bg-[var(--accent-tint)] text-[var(--accent-soft)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Sáng giấy
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-app)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" /> Xuất file sao lưu (.json)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-app)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--accent)]" /> Nhập file sao lưu
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileImport}
              className="hidden"
            />

            <button
              type="button"
              onClick={onResetDefaults}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Khôi phục dữ liệu mẫu
            </button>
          </div>

          {importOk ? (
            <p className="text-xs font-medium text-emerald-400">
              Đã khôi phục dữ liệu từ file sao lưu thành công!
            </p>
          ) : null}
          {importError ? <p className="text-xs text-rose-400">{importError}</p> : null}
        </section>
      </div>
    </div>
  );
}
