"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  DREAM_META,
  PRIORITY_META,
  STATUS_META,
  TIMEFRAME_META,
  type DreamTag,
  type Goal,
  type GoalPriority,
  type GoalScope,
  type GoalStatus,
  type GoalTimeframe,
} from "@/types/lifeos";
import { useLifeOs } from "@/context/LifeOsContext";
import { WebpImageUploader } from "./WebpImageUploader";

interface GoalFormModalProps {
  open: boolean;
  onClose: () => void;
  editingGoal?: Goal | null;
  defaultTimeframe?: GoalTimeframe;
}

const TIMEFRAMES: GoalTimeframe[] = [
  "yearly",
  "semiannual",
  "quarterly",
  "monthly",
  "weekly",
];
const PRIORITIES: GoalPriority[] = ["primer", "sekunder", "tersier"];
const DREAM_TAGS: DreamTag[] = ["D", "R", "E", "A", "M"];
const STATUSES: GoalStatus[] = ["todo", "in_progress", "done"];

export function GoalFormModal({
  open,
  onClose,
  editingGoal = null,
  defaultTimeframe = "yearly",
}: GoalFormModalProps) {
  const { goals, addGoal, updateGoal } = useLifeOs();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState<GoalScope>("couple");
  const [priority, setPriority] = useState<GoalPriority>("primer");
  const [timeframe, setTimeframe] = useState<GoalTimeframe>(defaultTimeframe);
  const [dreamTag, setDreamTag] = useState<DreamTag>("D");
  const [status, setStatus] = useState<GoalStatus>("todo");
  const [progress, setProgress] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [parentGoalId, setParentGoalId] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description);
      setScope(editingGoal.scope);
      setPriority(editingGoal.priority);
      setTimeframe(editingGoal.timeframe);
      setDreamTag(editingGoal.dream_tag);
      setStatus(editingGoal.status);
      setProgress(editingGoal.progress);
      setDueDate(editingGoal.due_date || "");
      setParentGoalId(editingGoal.parent_goal_id || "");
      setImageUrl(editingGoal.image_url);
    } else {
      setTitle("");
      setDescription("");
      setScope("couple");
      setPriority("primer");
      setTimeframe(defaultTimeframe);
      setDreamTag("D");
      setStatus("todo");
      setProgress(0);
      setDueDate("");
      setParentGoalId("");
      setImageUrl(null);
    }
  }, [open, editingGoal, defaultTimeframe]);

  if (!open) return null;

  const candidateParents = goals.filter(
    (g) => g.id !== editingGoal?.id && g.timeframe !== "weekly"
  );

  const handleStatusChange = (next: GoalStatus) => {
    setStatus(next);
    if (next === "done") setProgress(100);
    if (next === "todo") setProgress(0);
    if (next === "in_progress" && (progress === 0 || progress === 100)) {
      setProgress(40);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        scope,
        priority,
        timeframe,
        dream_tag: dreamTag,
        status,
        progress: status === "done" ? 100 : progress,
        due_date: dueDate || null,
        parent_goal_id: parentGoalId || null,
        image_url: imageUrl,
      };
      if (editingGoal) {
        await updateGoal(editingGoal.id, payload);
      } else {
        await addGoal(payload);
      }
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="surface-card flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between border-b px-5 py-4 sm:px-6"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div>
            <h2
              className="text-base font-extrabold sm:text-lg"
              style={{ color: "var(--text-primary)" }}
            >
              {editingGoal ? "Edit Target 2027" : "Tambah Target 2027 Baru"}
            </h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Susun hierarki prioritas dan tag motto DREAM
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl p-2 transition hover:opacity-80"
            style={{
              backgroundColor: "var(--bg-elevated)",
              color: "var(--text-secondary)",
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6"
        >
          {/* Judul */}
          <div>
            <label
              className="mb-1.5 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Judul Target *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Capai Tabungan Dana Rumah Rp100 Juta"
              className="input-field w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Deskripsi */}
          <div>
            <label
              className="mb-1.5 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Catatan / Rencana Aksi
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Langkah konkret, alasan penting, atau indikator keberhasilan..."
              className="input-field w-full resize-none px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Kepemilikan & Skala Prioritas */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                className="mb-1.5 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Kepemilikan
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "me", label: "Milikku" },
                    { id: "partner", label: "Milikmu" },
                    { id: "couple", label: "Kita" },
                  ] as const
                ).map((item) => {
                  const active = scope === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setScope(item.id)}
                      className="cursor-pointer rounded-xl px-2.5 py-2 text-xs font-bold transition"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-color)"
                          : "var(--bg-primary)",
                        color: active
                          ? "var(--accent-contrast)"
                          : "var(--text-secondary)",
                        border: `1px solid ${active ? "var(--accent-color)" : "var(--border-subtle)"}`,
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                className="mb-1.5 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Skala Prioritas
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {PRIORITIES.map((p) => {
                  const meta = PRIORITY_META[p];
                  const active = priority === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className="cursor-pointer rounded-xl px-2 py-2 text-xs font-bold transition"
                      style={{
                        backgroundColor: active ? meta.bg : "var(--bg-primary)",
                        color: active ? meta.color : "var(--text-secondary)",
                        border: `1px solid ${active ? meta.color : "var(--border-subtle)"}`,
                      }}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Timeframe & Due Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                className="mb-1.5 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Kerangka Waktu (Timeframe)
              </label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as GoalTimeframe)}
                className="input-field w-full px-3 py-2.5 text-sm"
              >
                {TIMEFRAMES.map((tf) => (
                  <option key={tf} value={tf}>
                    {TIMEFRAME_META[tf].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="mb-1.5 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Tenggat Waktu (Opsional)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="input-field w-full px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Tagging Motto DREAM */}
          <div>
            <label
              className="mb-1.5 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Motto DREAM
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {DREAM_TAGS.map((tag) => {
                const meta = DREAM_META[tag];
                const active = dreamTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setDreamTag(tag)}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl px-1 py-2 text-center transition"
                    style={{
                      backgroundColor: active
                        ? `${meta.badgeColor}20`
                        : "var(--bg-primary)",
                      border: `1.5px solid ${active ? meta.badgeColor : "var(--border-subtle)"}`,
                    }}
                  >
                    <span
                      className="text-sm font-extrabold"
                      style={{
                        color: active ? meta.badgeColor : "var(--text-primary)",
                      }}
                    >
                      {meta.tag}
                    </span>
                    <span
                      className="hidden text-[10px] font-semibold sm:inline"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Induk Target (Hierarki) */}
          {candidateParents.length > 0 && (
            <div>
              <label
                className="mb-1.5 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Terhubung ke Target Induk (Opsional)
              </label>
              <select
                value={parentGoalId}
                onChange={(e) => setParentGoalId(e.target.value)}
                className="input-field w-full px-3 py-2.5 text-sm"
              >
                <option value="">— Tanpa Target Induk —</option>
                {candidateParents.map((g) => (
                  <option key={g.id} value={g.id}>
                    [{TIMEFRAME_META[g.timeframe].shortLabel}] {g.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Status & Persentase Progres */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                className="mb-1.5 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Status Progres
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {STATUSES.map((s) => {
                  const meta = STATUS_META[s];
                  const active = status === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleStatusChange(s)}
                      className="cursor-pointer rounded-xl px-2 py-2 text-[11px] font-bold transition"
                      style={{
                        backgroundColor: active ? meta.bg : "var(--bg-primary)",
                        color: active ? meta.color : "var(--text-secondary)",
                        border: `1px solid ${active ? meta.color : "var(--border-subtle)"}`,
                      }}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  className="text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Persentase Pencapaian
                </label>
                <span
                  className="text-xs font-extrabold"
                  style={{ color: "var(--accent-color)" }}
                >
                  {progress}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={progress}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setProgress(val);
                  if (val === 100) setStatus("done");
                  else if (val === 0) setStatus("todo");
                  else setStatus("in_progress");
                }}
                className="w-full cursor-pointer accent-[var(--accent-color)]"
              />
            </div>
          </div>

          {/* WebP Image Attachment */}
          <WebpImageUploader value={imageUrl} onChange={setImageUrl} />

          {/* Actions */}
          <div
            className="flex items-center justify-end gap-2.5 border-t pt-4"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold transition"
              style={{
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-secondary)",
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving || !title.trim()}
              className="accent-btn cursor-pointer rounded-xl px-5 py-2.5 text-xs font-bold shadow-sm transition disabled:opacity-50"
            >
              {isSaving
                ? "Menyimpan..."
                : editingGoal
                  ? "Simpan Perubahan"
                  : "Simpan Target 2027"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
