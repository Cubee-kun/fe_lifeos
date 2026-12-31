"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Pencil,
  Pin,
  Plus,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useLifeOs } from "@/context/LifeOsContext";
import { useModuleCollection } from "@/hooks/useModuleCollection";
import type { GoalScope, NoteItem } from "@/types/lifeos";

const NOTE_CATEGORIES = [
  "Umum",
  "Date Plan",
  "Ide & Rencana",
  "Daftar Belanja",
  "Jurnal Harian",
];

function NotesContent() {
  const { currentUser, scopeFilter } = useLifeOs();
  const { items: notes, addItem, updateItem, deleteItem } =
    useModuleCollection<NoteItem>({
      table: "notes",
      cacheKey: "lifeos_notes_v1",
      orderBy: "updated_at",
      ascending: false,
    });

  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NoteItem | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Umum");
  const [scope, setScope] = useState<GoalScope>("couple");

  const visibleNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (scopeFilter !== "all" && n.scope !== scopeFilter) return false;
        if (categoryFilter !== "Semua" && n.category !== categoryFilter)
          return false;
        if (
          q &&
          !n.title.toLowerCase().includes(q) &&
          !n.content.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) {
          return Number(b.is_pinned) - Number(a.is_pinned);
        }
        return b.updated_at.localeCompare(a.updated_at);
      });
  }, [notes, scopeFilter, categoryFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setContent("");
    setCategory("Umum");
    setScope(scopeFilter === "all" ? "couple" : scopeFilter);
    setModalOpen(true);
  };

  const openEdit = (note: NoteItem) => {
    setEditing(note);
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category);
    setScope(note.scope);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();

    if (editing) {
      await updateItem(editing.id, {
        title: title.trim(),
        content: content.trim(),
        category,
        scope,
        updated_at: now,
      });
    } else {
      await addItem({
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `note-${Date.now()}`,
        user_id: currentUser?.id ?? null,
        scope,
        category,
        title: title.trim(),
        content: content.trim(),
        is_pinned: false,
        updated_at: now,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Notes &amp; Jurnal
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Simpan ide, daftar belanja, rencana kencan, dan catatan penting
            berdua.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="accent-btn inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Buat Catatan Baru</span>
        </button>
      </div>

      {/* Shortcut ke Evaluasi 2026 */}
      <Link
        href="/reflect"
        className="flex items-center justify-between rounded-2xl p-4 transition hover:opacity-90"
        style={{
          backgroundColor: "var(--accent-soft)",
          border: "1px solid var(--accent-border)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <Sparkles
            className="h-4.5 w-4.5 shrink-0"
            style={{ color: "var(--accent-color)" }}
          />
          <div>
            <p
              className="text-xs font-bold"
              style={{ color: "var(--accent-color)" }}
            >
              Evaluasi &amp; Refleksi Tahun 2026
            </p>
            <p
              className="text-[11px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Buka halaman khusus Wins, Lessons &amp; Relationship 2026
            </p>
          </div>
        </div>
        <ArrowRight
          className="h-4 w-4 shrink-0"
          style={{ color: "var(--accent-color)" }}
        />
      </Link>

      {/* Filter & Search Bar */}
      <div className="surface-card flex flex-col justify-between gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {["Semua", ...NOTE_CATEGORIES].map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className="cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition"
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
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-56">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari catatan..."
            className="input-field w-full py-1.5 pr-3 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Notes Grid */}
      {visibleNotes.length === 0 ? (
        <div
          className="surface-card flex flex-col items-center justify-center rounded-3xl border-dashed p-10 text-center"
          style={{ borderColor: "var(--border-strong)" }}
        >
          <StickyNote
            className="mb-2 h-8 w-8"
            style={{ color: "var(--text-muted)" }}
          />
          <p
            className="text-sm font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Belum ada catatan
          </p>
          <p
            className="mt-1 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Klik tombol &ldquo;Buat Catatan Baru&rdquo; untuk menulis ide atau
            jurnal pertamamu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleNotes.map((note) => (
            <article
              key={note.id}
              className="surface-card flex flex-col justify-between rounded-3xl p-4 sm:p-5"
              style={{
                borderColor: note.is_pinned
                  ? "var(--accent-color)"
                  : "var(--border-subtle)",
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="accent-soft-badge rounded-md px-2 py-0.5 text-[10px] font-bold">
                      {note.category}
                    </span>
                    <span
                      className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {note.scope === "couple"
                        ? "Kita"
                        : note.scope === "me"
                          ? "Aku"
                          : "Kamu"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void updateItem(note.id, { is_pinned: !note.is_pinned })
                    }
                    className="cursor-pointer rounded-lg p-1.5 transition"
                    style={{
                      color: note.is_pinned
                        ? "var(--accent-color)"
                        : "var(--text-muted)",
                      backgroundColor: note.is_pinned
                        ? "var(--accent-soft)"
                        : "transparent",
                    }}
                    title={note.is_pinned ? "Lepas pin" : "Sematkan catatan"}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h3
                  className="mt-2.5 text-sm font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {note.title}
                </h3>

                {note.content && (
                  <p
                    className="mt-1.5 line-clamp-5 text-xs leading-relaxed whitespace-pre-wrap"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {note.content}
                  </p>
                )}
              </div>

              <div
                className="mt-4 flex items-center justify-between border-t pt-2.5 text-[10.5px]"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <span style={{ color: "var(--text-muted)" }}>
                  {new Date(note.updated_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(note)}
                    className="cursor-pointer rounded-lg p-1.5"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteItem(note.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Tambah / Edit Catatan */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="surface-card w-full max-w-lg rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3
                className="text-base font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                {editing ? "Edit Catatan" : "Catatan Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
              <div>
                <label
                  className="mb-1 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Judul Catatan *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Misal: Wishlist Kafe & Date Ideas 2027"
                  className="input-field w-full px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    className="mb-1 block text-xs font-bold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Kategori
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="input-field w-full px-3 py-2 text-xs font-semibold"
                  >
                    {NOTE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    className="mb-1 block text-xs font-bold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Kepemilikan
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: "me", label: "Aku" },
                        { id: "partner", label: "Kamu" },
                        { id: "couple", label: "Kita" },
                      ] as const
                    ).map((s) => {
                      const active = scope === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setScope(s.id)}
                          className="cursor-pointer rounded-xl py-2 text-[11px] font-bold"
                          style={{
                            backgroundColor: active
                              ? "var(--accent-color)"
                              : "var(--bg-primary)",
                            color: active
                              ? "var(--accent-contrast)"
                              : "var(--text-secondary)",
                            border: "1px solid var(--border-subtle)",
                          }}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label
                  className="mb-1 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Isi Catatan
                </label>
                <textarea
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Tulis catatan lengkap di sini..."
                  className="input-field w-full resize-none px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
                  Simpan Catatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NotesPage() {
  return (
    <AppShell>
      <NotesContent />
    </AppShell>
  );
}
