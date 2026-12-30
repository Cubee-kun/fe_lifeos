"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  HeartHandshake,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useLifeOs } from "@/context/LifeOsContext";
import {
  REFLECTION_CATEGORY_META,
  type Reflection2026,
  type ReflectionCategory,
  type ReflectionScope,
} from "@/types/lifeos";

const CATEGORIES: ReflectionCategory[] = ["wins", "lessons", "relationship"];

function CategoryIcon({ category }: { category: ReflectionCategory }) {
  if (category === "wins") return <Trophy className="h-3.5 w-3.5" />;
  if (category === "lessons") return <BookOpen className="h-3.5 w-3.5" />;
  return <HeartHandshake className="h-3.5 w-3.5" />;
}

function Reflect2026Content() {
  const {
    currentUser,
    reflections,
    addReflection,
    updateReflection,
    deleteReflection,
  } = useLifeOs();

  const [categoryFilter, setCategoryFilter] = useState<
    "all" | ReflectionCategory
  >("all");
  const [composerOpen, setComposerOpen] = useState(false);
  const [editing, setEditing] = useState<Reflection2026 | null>(null);

  const [scope, setScope] = useState<ReflectionScope>("personal");
  const [category, setCategory] = useState<ReflectionCategory>("wins");
  const [content, setContent] = useState("");

  const filtered = useMemo(() => {
    if (categoryFilter === "all") return reflections;
    return reflections.filter((r) => r.category === categoryFilter);
  }, [reflections, categoryFilter]);

  const personalPartnerA = useMemo(
    () =>
      filtered.filter(
        (r) =>
          r.scope === "personal" &&
          (r.author_role === "partner_a" || r.user_id === "partner-a-uuid")
      ),
    [filtered]
  );

  const personalPartnerB = useMemo(
    () =>
      filtered.filter(
        (r) =>
          r.scope === "personal" &&
          (r.author_role === "partner_b" || r.user_id === "partner-b-uuid")
      ),
    [filtered]
  );

  const coupleReflections = useMemo(
    () => filtered.filter((r) => r.scope === "couple"),
    [filtered]
  );

  const openNew = (defaultScope: ReflectionScope = "personal") => {
    setEditing(null);
    setScope(defaultScope);
    setCategory("wins");
    setContent("");
    setComposerOpen(true);
  };

  const openEdit = (item: Reflection2026) => {
    setEditing(item);
    setScope(item.scope);
    setCategory(item.category);
    setContent(item.content);
    setComposerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (editing) {
      await updateReflection(editing.id, {
        scope,
        category,
        content: content.trim(),
      });
    } else {
      await addReflection({
        scope,
        category,
        content: content.trim(),
      });
    }
    setComposerOpen(false);
    setContent("");
  };

  const renderReflectionCard = (item: Reflection2026) => {
    const meta = REFLECTION_CATEGORY_META[item.category];
    const isMine = currentUser?.id === item.user_id;

    return (
      <div
        key={item.id}
        className="rounded-2xl p-4 transition"
        style={{
          backgroundColor: "var(--bg-primary)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-extrabold"
            style={{
              backgroundColor: `${meta.color}1a`,
              color: meta.color,
            }}
          >
            <CategoryIcon category={item.category} />
            <span>{meta.label}</span>
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => openEdit(item)}
              className="cursor-pointer rounded-lg p-1.5 transition hover:opacity-80"
              style={{
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-secondary)",
              }}
              title="Edit refleksi"
            >
              <Pencil className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => void deleteReflection(item.id)}
              className="cursor-pointer rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-500/10"
              title="Hapus refleksi"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        <p
          className="mt-2.5 text-sm leading-relaxed"
          style={{ color: "var(--text-primary)" }}
        >
          {item.content}
        </p>

        <div
          className="mt-3 flex items-center justify-between text-[11px]"
          style={{ color: "var(--text-muted)" }}
        >
          <span className="font-semibold">
            {item.author_name || (isMine ? "Aku" : "Pasangan")}
          </span>
          <span>
            {new Date(item.updated_at).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="accent-soft-badge mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
            <Sparkles className="h-3 w-3" />
            <span>Fondasi Sebelum Menyusun Target 2027</span>
          </div>
          <h1
            className="text-2xl font-extrabold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Evaluasi Tahun 2026
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Catat pencapaian (Wins), pelajaran (Lessons), dan refleksi hubungan
            (Relationship) secara berdampingan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNew("personal")}
          className="accent-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Tulis Refleksi 2026</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className="cursor-pointer rounded-2xl px-3.5 py-2 text-xs font-bold transition"
          style={{
            backgroundColor:
              categoryFilter === "all"
                ? "var(--accent-color)"
                : "var(--bg-surface)",
            color:
              categoryFilter === "all"
                ? "var(--accent-contrast)"
                : "var(--text-secondary)",
            border: `1px solid ${categoryFilter === "all" ? "var(--accent-color)" : "var(--border-subtle)"}`,
          }}
        >
          Semua ({reflections.length})
        </button>
        {CATEGORIES.map((cat) => {
          const meta = REFLECTION_CATEGORY_META[cat];
          const active = categoryFilter === cat;
          const count = reflections.filter((r) => r.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition"
              style={{
                backgroundColor: active
                  ? `${meta.color}20`
                  : "var(--bg-surface)",
                color: active ? meta.color : "var(--text-secondary)",
                border: `1px solid ${active ? meta.color : "var(--border-subtle)"}`,
              }}
            >
              <CategoryIcon category={cat} />
              <span>
                {meta.label} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Split View: Refleksi Pribadi Berdampingan (Partner A vs Partner B) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Partner A Column */}
        <section className="surface-card rounded-3xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                <User className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2
                  className="text-sm font-extrabold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Refleksi Partner A (Aku)
                </h2>
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Catatan pribadi perjalanan 2026
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openNew("personal")}
              className="accent-soft-badge cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-bold"
            >
              + Catatan
            </button>
          </div>

          <div className="space-y-3">
            {personalPartnerA.length === 0 ? (
              <p
                className="rounded-2xl border border-dashed p-5 text-center text-xs"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--text-muted)",
                }}
              >
                Belum ada refleksi pada kategori ini.
              </p>
            ) : (
              personalPartnerA.map(renderReflectionCard)
            )}
          </div>
        </section>

        {/* Partner B Column */}
        <section className="surface-card rounded-3xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
                <User className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2
                  className="text-sm font-extrabold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Refleksi Partner B (Kamu)
                </h2>
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Perspektif &amp; pembelajaran pasangan
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openNew("personal")}
              className="accent-soft-badge cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-bold"
            >
              + Catatan
            </button>
          </div>

          <div className="space-y-3">
            {personalPartnerB.length === 0 ? (
              <p
                className="rounded-2xl border border-dashed p-5 text-center text-xs"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--text-muted)",
                }}
              >
                Belum ada refleksi pada kategori ini.
              </p>
            ) : (
              personalPartnerB.map(renderReflectionCard)
            )}
          </div>
        </section>
      </div>

      {/* Couple Shared Reflection ("Kita") */}
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent-color)",
              }}
            >
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                className="text-base font-extrabold"
                style={{ color: "var(--text-primary)" }}
              >
                Refleksi Bersama (Kita)
              </h2>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Momen terbaik, komunikasi, dan komitmen yang ingin kita bawa ke
                2027
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openNew("couple")}
            className="accent-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Refleksi Kita</span>
          </button>
        </div>

        {coupleReflections.length === 0 ? (
          <p
            className="rounded-2xl border border-dashed p-6 text-center text-xs"
            style={{
              borderColor: "var(--border-strong)",
              color: "var(--text-muted)",
            }}
          >
            Belum ada refleksi bersama pada kategori ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {coupleReflections.map(renderReflectionCard)}
          </div>
        )}
      </section>

      {/* Modal Form Tambah / Edit Refleksi */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setComposerOpen(false)}
        >
          <div
            className="surface-card w-full max-w-lg rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3
                className="text-base font-extrabold"
                style={{ color: "var(--text-primary)" }}
              >
                {editing ? "Edit Refleksi 2026" : "Tulis Refleksi 2026"}
              </h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="cursor-pointer rounded-xl p-2"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              {/* Ruang Lingkup */}
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Ruang Lingkup
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "personal", label: "Pribadi (Aku / Kamu)" },
                      { id: "couple", label: "Kita Bersama (Couple)" },
                    ] as const
                  ).map((opt) => {
                    const active = scope === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScope(opt.id)}
                        className="cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition"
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
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kategori */}
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Kategori Evaluasi
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => {
                    const meta = REFLECTION_CATEGORY_META[cat];
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition"
                        style={{
                          backgroundColor: active
                            ? `${meta.color}20`
                            : "var(--bg-primary)",
                          color: active ? meta.color : "var(--text-secondary)",
                          border: `1px solid ${active ? meta.color : "var(--border-subtle)"}`,
                        }}
                      >
                        <CategoryIcon category={cat} />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p
                  className="mt-1.5 text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {REFLECTION_CATEGORY_META[category].subtitle}
                </p>
              </div>

              {/* Isi Refleksi */}
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Catatan Refleksi *
                </label>
                <textarea
                  rows={4}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Tuliskan hal yang kamu syukuri, pelajari, atau harapkan untuk 2027..."
                  className="input-field w-full resize-none px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="cursor-pointer rounded-xl px-4 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--text-secondary)",
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="accent-btn cursor-pointer rounded-xl px-5 py-2 text-xs font-bold"
                >
                  Simpan Refleksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReflectPage() {
  return (
    <AppShell>
      <Reflect2026Content />
    </AppShell>
  );
}
