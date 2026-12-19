"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  ListTodo,
  Pin,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { NoteItem, TaskCategory, TaskItem } from "@/lib/types";

interface WorkspaceViewProps {
  tasks: TaskItem[];
  notes: NoteItem[];
  onAddTask: (task: Omit<TaskItem, "id" | "createdAt" | "done">) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddNote: (note: Omit<NoteItem, "id" | "updatedAt">) => void;
  onUpdateNote: (id: string, patch: Partial<NoteItem>) => void;
  onDeleteNote: (id: string) => void;
  onAskShinne: (prompt: string) => void;
}

const TASK_CATEGORIES: Record<TaskCategory, { label: string; badge: string }> = {
  "ui-ux": { label: "UI/UX & Web", badge: "bg-sky-500/15 text-sky-300 border-sky-400/25" },
  "edit-video": { label: "Edit Video", badge: "bg-rose-500/15 text-rose-300 border-rose-400/25" },
  "hoc-tap": { label: "Học tập", badge: "bg-violet-500/15 text-violet-300 border-violet-400/25" },
  "tai-chinh": { label: "Tài chính", badge: "bg-emerald-500/15 text-emerald-300 border-emerald-400/25" },
  "suc-khoe": { label: "Sức khỏe", badge: "bg-teal-500/15 text-teal-300 border-teal-400/25" },
  "y-tuong": { label: "Ý tưởng App", badge: "bg-amber-500/15 text-amber-300 border-amber-400/25" },
  "ca-nhan": { label: "Cá nhân", badge: "bg-stone-500/15 text-stone-300 border-stone-400/25" },
};

export function WorkspaceView({
  tasks,
  notes,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAskShinne,
}: WorkspaceViewProps) {
  const [subTab, setSubTab] = useState<"tasks" | "notes">("tasks");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState<TaskCategory>("ui-ux");
  const [taskPriority, setTaskPriority] = useState<"high" | "medium" | "low">("medium");
  const [taskDue, setTaskDue] = useState("");
  const [taskFilter, setTaskFilter] = useState<"open" | "all" | "done">("open");

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteTag, setNoteTag] = useState("Ý tưởng App");
  const [showNoteComposer, setShowNoteComposer] = useState(false);

  const openCount = tasks.filter((t) => !t.done).length;
  const visibleTasks = tasks.filter((t) => {
    if (taskFilter === "open") return !t.done;
    if (taskFilter === "done") return t.done;
    return true;
  });

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onAddTask({
      title: taskTitle.trim(),
      category: taskCategory,
      priority: taskPriority,
      dueLabel: taskDue.trim() || undefined,
    });
    setTaskTitle("");
    setTaskDue("");
  };

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteContent.trim()) return;
    onAddNote({
      title: noteTitle.trim() || "Ghi chú nhanh",
      content: noteContent.trim(),
      tag: noteTag.trim() || "Chung",
      pinned: false,
    });
    setNoteTitle("");
    setNoteContent("");
    setShowNoteComposer(false);
  };

  const sortedNotes = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        {/* Top bar */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Việc cần làm & Ghi chú
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Shinne tự động theo dõi danh sách này để nhắc đúng lúc và lên lịch hợp khung giờ 9h–17h của anh.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onAskShinne(
                "Dựa trên danh sách việc cần làm đang mở và lịch đi làm 7h30 / làm 9h-17h của anh, hãy sắp xếp giúp anh thứ tự ưu tiên gọn gàng cho hôm nay nhé."
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[#18110c] shadow-[0_6px_20px_var(--accent-glow)] transition hover:brightness-105"
          >
            <Sparkles className="h-4 w-4" />
            <span>Nhờ Shinne xếp lịch hôm nay</span>
          </button>
        </div>

        {/* Segmented mobile/desktop switcher */}
        <div className="inline-flex rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setSubTab("tasks")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              subTab === "tasks"
                ? "bg-[var(--accent-tint)] text-[var(--accent-soft)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <ListTodo className="h-4 w-4" />
            <span>Việc cần làm ({openCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("notes")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              subTab === "notes"
                ? "bg-[var(--accent-tint)] text-[var(--accent-soft)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Ghi chú ({notes.length})</span>
          </button>
        </div>

        {subTab === "tasks" ? (
          <div className="space-y-4">
            {/* Add task form */}
            <form
              onSubmit={handleCreateTask}
              className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 space-y-3"
            >
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Thêm việc mới... (vd: Sửa layout portfolio, trả clip edit cho khách...)"
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!taskTitle.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[#18110c] transition hover:brightness-105 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  <span>Thêm việc</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value as TaskCategory)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {(Object.keys(TASK_CATEGORIES) as TaskCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {TASK_CATEGORIES[cat].label}
                    </option>
                  ))}
                </select>

                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as "high" | "medium" | "low")}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="high">Ưu tiên cao</option>
                  <option value="medium">Ưu tiên vừa</option>
                  <option value="low">Làm thong thả</option>
                </select>

                <input
                  type="text"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  placeholder="Hạn (vd: Tối nay 21h)"
                  className="w-36 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </form>

            {/* Filter tabs */}
            <div className="flex items-center gap-2 text-xs">
              {(
                [
                  { id: "open", label: `Đang mở (${openCount})` },
                  { id: "done", label: `Đã xong (${tasks.length - openCount})` },
                  { id: "all", label: `Tất cả (${tasks.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTaskFilter(f.id)}
                  className={`rounded-full border px-3 py-1 font-medium transition ${
                    taskFilter === f.id
                      ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Task rows */}
            <div className="space-y-2.5">
              {visibleTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-8 text-center text-xs text-[var(--text-muted)]">
                  Không có việc nào trong mục này — anh Shin rảnh tay rồi!
                </div>
              ) : (
                visibleTasks.map((task) => {
                  const cat = TASK_CATEGORIES[task.category] ?? TASK_CATEGORIES["ca-nhan"];
                  return (
                    <div
                      key={task.id}
                      className={`group flex items-start gap-3 rounded-2xl border p-4 transition ${
                        task.done
                          ? "border-[var(--border-subtle)] bg-[var(--bg-sidebar)] opacity-65"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className="mt-0.5 shrink-0 text-[var(--accent)] transition hover:scale-110"
                        aria-label={task.done ? "Đánh dấu chưa xong" : "Đánh dấu hoàn thành"}
                      >
                        {task.done ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                        ) : (
                          <Circle className="h-5 w-5 text-[var(--text-muted)] hover:text-[var(--accent)]" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p
                          className={`text-sm leading-snug ${
                            task.done
                              ? "text-[var(--text-muted)] line-through"
                              : "font-medium text-[var(--text-primary)]"
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${cat.badge}`}
                          >
                            {cat.label}
                          </span>
                          {task.priority === "high" ? (
                            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10.5px] font-medium text-rose-300">
                              Gấp / Quan trọng
                            </span>
                          ) : null}
                          {task.dueLabel ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                              <Clock className="h-3 w-3" /> {task.dueLabel}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] opacity-60 transition hover:bg-rose-500/10 hover:text-rose-400 hover:opacity-100"
                        title="Xóa việc"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowNoteComposer((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-tint)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-soft)] transition hover:bg-[var(--accent)]/20"
              >
                <Plus className="h-4 w-4" />
                <span>{showNoteComposer ? "Đóng khung tạo" : "Tạo ghi chú mới"}</span>
              </button>
            </div>

            {showNoteComposer ? (
              <form
                onSubmit={handleCreateNote}
                className="space-y-3 rounded-2xl border border-[var(--accent)]/35 bg-[var(--bg-surface)] p-4"
              >
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Tiêu đề ghi chú / ý tưởng app..."
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={noteTag}
                    onChange={(e) => setNoteTag(e.target.value)}
                    placeholder="Nhãn (vd: Ý tưởng App)"
                    className="sm:w-44 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <textarea
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Viết nhanh ý tưởng, kịch bản video, chi tiêu hoặc kiến thức anh muốn giữ lại..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#18110c] transition hover:brightness-105"
                  >
                    Lưu ghi chú
                  </button>
                </div>
              </form>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              {sortedNotes.map((note) => (
                <article
                  key={note.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--border-strong)]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full bg-[var(--accent-tint)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--accent-soft)]">
                          {note.tag}
                        </span>
                        <h3 className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                          {note.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                          className={`rounded-lg p-1.5 transition ${
                            note.pinned
                              ? "bg-[var(--accent-tint)] text-[var(--accent)]"
                              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                          title={note.pinned ? "Bỏ ghim" : "Ghim lên đầu"}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(note.id)}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-rose-500/10 hover:text-rose-400"
                          title="Xóa ghi chú"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {note.content}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        onAskShinne(
                          `Từ ghi chú "${note.title}" của anh:\n${note.content}\n\nHãy giúp anh triển khai bước tiếp theo gọn và thực chiến nhất nhé.`
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Nhờ Shinne phát triển</span>
                    </button>
                    <span className="text-[10.5px] text-[var(--text-muted)]">
                      {new Intl.DateTimeFormat("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                      }).format(new Date(note.updatedAt))}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
