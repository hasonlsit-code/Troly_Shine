"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Cpu,
  ExternalLink,
  Film,
  Loader2,
  Newspaper,
  RefreshCw,
  Sparkles,
  Tag,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { ScheduleStatus } from "@/lib/schedule";
import type { BriefingCategory, BriefingSnapshot, UserProfile } from "@/lib/types";
import type { UseVoiceEngineResult } from "@/hooks/useVoiceEngine";

interface BriefingViewProps {
  profile: UserProfile;
  schedule: ScheduleStatus | null;
  briefing: BriefingSnapshot | null;
  isRefreshing: boolean;
  error: string | null;
  voice: UseVoiceEngineResult;
  onRefresh: () => void;
  onAskShinne: (prompt: string) => void;
}

const CATEGORY_META: Record<
  BriefingCategory,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  models: { label: "Model AI mới", icon: Cpu, color: "text-amber-300 bg-amber-500/12 border-amber-400/25" },
  deals: { label: "Gói Free & Sale", icon: Tag, color: "text-emerald-300 bg-emerald-500/12 border-emerald-400/25" },
  "video-ai": { label: "AI Edit Video", icon: Film, color: "text-rose-300 bg-rose-500/12 border-rose-400/25" },
  "skills-dev": { label: "AI Skills & UI", icon: Sparkles, color: "text-sky-300 bg-sky-500/12 border-sky-400/25" },
};

export function BriefingView({
  schedule,
  briefing,
  isRefreshing,
  error,
  voice,
  onRefresh,
  onAskShinne,
}: BriefingViewProps) {
  const [filter, setFilter] = useState<"all" | BriefingCategory>("all");

  const items = briefing?.items ?? [];
  const filtered = filter === "all" ? items : items.filter((item) => item.category === filter);

  const handleReadAloud = () => {
    if (voice.isSpeaking) {
      voice.stopSpeaking();
      return;
    }
    if (!briefing) return;
    const spokenDigest = [
      briefing.greeting,
      ...filtered.slice(0, 6).map((item, i) => `Tin số ${i + 1}: ${item.title}. ${item.summary}`),
    ].join(". ");
    void voice.speak(spokenDigest);
  };

  const formattedUpdated = briefing?.generatedAt
    ? new Intl.DateTimeFormat("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      }).format(new Date(briefing.generatedAt))
    : "";

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6 pb-10">
        {/* Hero editorial card */}
        <section className="relative overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-gradient-to-br from-[var(--bg-surface-elevated)] via-[var(--bg-surface)] to-[var(--bg-sidebar)] p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[var(--accent-glow)] blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-tint)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-soft)]">
                <Newspaper className="h-3.5 w-3.5" />
                <span>Điểm tin cá nhân • {schedule?.dateText ?? "Hôm nay"}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {schedule?.greeting ?? "Chào anh Shin"}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {briefing?.greeting || schedule?.hint || "Điểm tin công nghệ và AI hằng ngày dành riêng cho anh Shin."}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReadAloud}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                  voice.isSpeaking
                    ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-app)]/70 text-[var(--text-primary)] hover:border-[var(--accent)]/50"
                }`}
              >
                {voice.isSpeaking ? (
                  <>
                    <VolumeX className="h-4 w-4" /> Dừng đọc
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 text-[var(--accent)]" /> Nghe điểm tin
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isRefreshing}
                onClick={onRefresh}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[#18110c] shadow-[0_6px_20px_var(--accent-glow)] transition hover:brightness-105 disabled:opacity-60"
              >
                {isRefreshing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Đang quét tin mới...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" /> Cập nhật tin mới nhất
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
            <span>Nguồn: {briefing?.providerUsed || "Mặc định"}</span>
            {formattedUpdated ? <span>Cập nhật lúc: {formattedUpdated}</span> : null}
            <span>Gu lọc: Model AI mới • Gói Free & Sale • AI Edit Video • AI Skills</span>
          </div>
        </section>

        {error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {error}
          </div>
        ) : null}

        {/* Category filter bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              filter === "all"
                ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-soft)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            Tất cả ({items.length})
          </button>
          {(Object.keys(CATEGORY_META) as BriefingCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            const count = items.filter((i) => i.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  filter === cat
                    ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>
                  {meta.label} ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Briefing cards grid */}
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const meta = CATEGORY_META[item.category] ?? CATEGORY_META.models;
            const Icon = meta.icon;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition hover:border-[var(--border-strong)]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.color}`}
                    >
                      <Icon className="h-3 w-3" />
                      {item.tag || meta.label}
                    </span>
                    {item.sourceName ? (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {item.sourceName}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="text-[15.5px] font-semibold leading-snug text-[var(--text-primary)]">
                    {item.title}
                  </h2>

                  <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    {item.summary}
                  </p>

                  {item.whyItMatters ? (
                    <div className="rounded-xl border border-[var(--accent)]/20 bg-[var(--accent-tint)] px-3 py-2 text-xs leading-relaxed text-[var(--accent-soft)]">
                      <span className="font-semibold">Hợp với anh Shin: </span>
                      {item.whyItMatters}
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      onAskShinne(
                        `Phân tích gọn và thực tế giúp anh tin này: "${item.title}". Nó áp dụng được gì cho công việc UI/UX, dev hoặc edit video của anh?`
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] transition hover:underline"
                  >
                    <span>Hỏi Shinne sâu hơn</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)]/40 hover:text-[var(--text-primary)]"
                    >
                      <span>Xem gốc</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
