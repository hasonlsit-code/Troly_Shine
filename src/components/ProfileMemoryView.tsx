"use client";

import React, { useState } from "react";
import {
  Brain,
  CalendarClock,
  Check,
  Heart,
  Pin,
  Plus,
  Save,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import type { MemoryCategory, MemoryItem, UserProfile } from "@/lib/types";

interface ProfileMemoryViewProps {
  profile: UserProfile;
  memories: MemoryItem[];
  onSaveProfile: (profile: UserProfile) => void;
  onAddMemory: (content: string, category: MemoryCategory) => void;
  onTogglePinMemory: (id: string) => void;
  onDeleteMemory: (id: string) => void;
}

const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
  profile: "Bản thân",
  work: "Công việc",
  study: "Học tập",
  preference: "Sở thích",
  habit: "Thói quen",
  goal: "Mục tiêu",
  finance: "Tài chính",
  health: "Sức khỏe",
};

const QUICK_BIO_SNIPPETS = [
  {
    label: "+ Công cụ UI/Edit đang dùng",
    text: "\nCông cụ hay dùng hằng ngày: Figma, VS Code, Next.js, CapCut / Premiere / DaVinci Resolve.",
  },
  {
    label: "+ Mục tiêu ra trường",
    text: "\nMục tiêu sắp tới: hoàn thành tốt đồ án tốt nghiệp Thiết kế giao diện, xây dựng 1-2 web app giải pháp ấn tượng bỏ portfolio.",
  },
  {
    label: "+ Gu âm nhạc",
    text: "\nÂm nhạc yêu thích khi làm việc/edit: nhạc chill, lo-fi, indie hoặc ballad nhẹ nhàng.",
  },
  {
    label: "+ Nhắc sức khỏe & ngủ",
    text: "\nLưu ý sức khỏe: nhắc anh uống đủ nước, nghỉ mắt khi ngồi màn hình lâu và nhắc đi ngủ sớm trước 23h30.",
  },
];

export function ProfileMemoryView({
  profile,
  memories,
  onSaveProfile,
  onAddMemory,
  onTogglePinMemory,
  onDeleteMemory,
}: ProfileMemoryViewProps) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);

  const [newMemText, setNewMemText] = useState("");
  const [newMemCat, setNewMemCat] = useState<MemoryCategory>("preference");
  const [topicsInput, setTopicsInput] = useState(profile.briefingTopics.join("\n"));

  const handleSaveAll = () => {
    const cleanedTopics = topicsInput
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const updated: UserProfile = {
      ...draft,
      briefingTopics: cleanedTopics.length > 0 ? cleanedTopics : draft.briefingTopics,
      updatedAt: new Date().toISOString(),
    };
    onSaveProfile(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleInsertSnippet = (snippet: string) => {
    setDraft((prev) => ({
      ...prev,
      aboutMeText: `${prev.aboutMeText.trimEnd()}${snippet}`,
    }));
  };

  const handleAddMemorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemText.trim()) return;
    onAddMemory(newMemText.trim(), newMemCat);
    setNewMemText("");
  };

  const sortedMemories = [...memories].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        {/* Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Hồ sơ bản thân & Trí nhớ của Shinne
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Mọi mô tả anh viết tại đây được đưa trực tiếp vào bộ nhớ ngữ cảnh để Shinne luôn hiểu anh từ câu đầu tiên.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[#18110c] shadow-[0_6px_20px_var(--accent-glow)] transition hover:brightness-105"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" /> Đã lưu cho Shinne!
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Lưu hồ sơ bản thân
              </>
            )}
          </button>
        </div>

        {/* Dedicated Free-Text Personal Description Box ("Thanh ghi văn bản") */}
        <section className="rounded-3xl border border-[var(--accent)]/35 bg-gradient-to-b from-[var(--bg-surface-elevated)] to-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)]">
                <UserRound className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Thanh ghi văn bản — Mô tả về bản thân anh Shin
                </h2>
                <p className="text-[11.5px] text-[var(--text-muted)]">
                  Viết tự do như kể chuyện để Shinne hiểu tính cách, hoàn cảnh, mục tiêu và cách anh muốn được đồng hành.
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {draft.aboutMeText.length} ký tự
            </span>
          </div>

          <textarea
            rows={9}
            value={draft.aboutMeText}
            onChange={(e) => setDraft((prev) => ({ ...prev, aboutMeText: e.target.value }))}
            placeholder="Mô tả về bản thân, công việc, thói quen, sở thích, mục tiêu và cách xưng hô bạn mong muốn..."
            className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-input)] p-4 text-[14px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-tint)]"
          />

          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Gợi ý chèn nhanh để Shinne hiểu sâu hơn:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_BIO_SNIPPETS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => handleInsertSnippet(s.text)}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)]/50 hover:text-[var(--accent-soft)]"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Structured Persona & Daily Schedule Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Heart className="h-4 w-4 text-[var(--accent)]" />
              <span>Xưng hô & Phong cách của Shinne</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Tên trợ lý</span>
                <input
                  type="text"
                  value={draft.assistantName}
                  onChange={(e) => setDraft((p) => ({ ...p, assistantName: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Gọi bạn là</span>
                <input
                  type="text"
                  value={draft.callUserAs}
                  onChange={(e) => setDraft((p) => ({ ...p, callUserAs: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--text-muted)]">Phong cách trả lời</span>
              <input
                type="text"
                value={draft.toneStyle}
                onChange={(e) => setDraft((p) => ({ ...p, toneStyle: e.target.value }))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--text-muted)]">
                Chủ đề Điểm tin sáng (mỗi dòng 1 chủ đề)
              </span>
              <textarea
                rows={4}
                value={topicsInput}
                onChange={(e) => setTopicsInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </section>

          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <CalendarClock className="h-4 w-4 text-[var(--accent)]" />
              <span>Nhịp sinh hoạt & Lịch làm việc</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Giờ đi làm</span>
                <input
                  type="time"
                  value={draft.schedule.commuteTime}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, commuteTime: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Nơi sinh sống</span>
                <input
                  type="text"
                  value={draft.currentCity}
                  onChange={(e) => setDraft((p) => ({ ...p, currentCity: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Bắt đầu T2–T6</span>
                <input
                  type="time"
                  value={draft.schedule.weekdayStart}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, weekdayStart: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Tan làm T2–T6</span>
                <input
                  type="time"
                  value={draft.schedule.weekdayEnd}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, weekdayEnd: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Thứ 7 từ</span>
                <input
                  type="time"
                  value={draft.schedule.saturdayStart}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, saturdayStart: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Thứ 7 đến</span>
                <input
                  type="time"
                  value={draft.schedule.saturdayEnd}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schedule: { ...p.schedule, saturdayEnd: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--text-muted)]">Ghi chú giấc ngủ / thói quen</span>
              <input
                type="text"
                value={draft.schedule.sleepNote}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    schedule: { ...p.schedule, sleepNote: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </section>
        </div>

        {/* Long-term Memory Bank */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)]">
                <Brain className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Bộ nhớ dài hạn ({memories.length} mục)
                </h2>
                <p className="text-[11.5px] text-[var(--text-muted)]">
                  Shinne tự động rút trích và bổ sung trí nhớ mới qua mỗi cuộc trò chuyện. Anh có thể ghim, thêm hoặc xóa bất kỳ mục nào.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleAddMemorySubmit} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newMemText}
              onChange={(e) => setNewMemText(e.target.value)}
              placeholder="Dạy thêm cho Shinne một điều mới về anh (vd: Anh không uống cà phê sau 16h)..."
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <select
              value={newMemCat}
              onChange={(e) => setNewMemCat(e.target.value as MemoryCategory)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            >
              {(Object.keys(MEMORY_CATEGORY_LABELS) as MemoryCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {MEMORY_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newMemText.trim()}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#18110c] transition hover:brightness-105 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Thêm nhớ
            </button>
          </form>

          <div className="space-y-2">
            {sortedMemories.map((mem) => (
              <div
                key={mem.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/70 p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[var(--accent-tint)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-soft)]">
                      {MEMORY_CATEGORY_LABELS[mem.category] ?? mem.category}
                    </span>
                    {mem.source === "auto" ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        <Sparkles className="h-2.5 w-2.5" /> Tự học từ chat
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
                    {mem.content}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onTogglePinMemory(mem.id)}
                    className={`rounded-lg p-1.5 transition ${
                      mem.pinned
                        ? "bg-[var(--accent-tint)] text-[var(--accent)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                    title={mem.pinned ? "Bỏ ghim" : "Ghim trí nhớ quan trọng"}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMemory(mem.id)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-rose-500/10 hover:text-rose-400"
                    title="Xóa trí nhớ"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
