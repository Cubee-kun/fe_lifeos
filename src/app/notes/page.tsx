"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  createDefaultBookData,
  extractJournalPreviewText,
  InteractiveJournalBook,
  parseJournalContent,
  serializeJournalContent,
  type JournalBookData,
} from "@/components/InteractiveJournalBook";
import { useLifeOs } from "@/context/LifeOsContext";
import { useModuleCollection } from "@/hooks/useModuleCollection";
import type { GoalScope, NoteItem } from "@/types/lifeos";

const NOTE_CATEGORIES = [
  "Jurnal Harian",
  "Date Plan",
  "Ide & Rencana",
  "Daftar Belanja",
  "Umum",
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

  // Active note currently open in the 2-page interactive book (null = fresh spread)
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [draftSeed, setDraftSeed] = useState(0);

  const visibleNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (scopeFilter !== "all" && n.scope !== scopeFilter) return false;
        if (categoryFilter !== "Semua" && n.category !== categoryFilter)
          return false;
        if (q) {
          const preview = extractJournalPreviewText(n.content).text;
          if (
            !n.title.toLowerCase().includes(q) &&
            !preview.toLowerCase().includes(q)
          ) {
            return false;
          }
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

  const activeNote = useMemo(
    () => (activeNoteId ? notes.find((n) => n.id === activeNoteId) ?? null : null),
    [activeNoteId, notes]
  );

  const activeBookData = useMemo(
    () =>
      activeNote
        ? parseJournalContent(activeNote.content)
        : createDefaultBookData(),
    // draftSeed forces fresh default data when user clicks "Halaman Baru"
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeNote, draftSeed]
  );

  const handleResetToNew = () => {
    setActiveNoteId(null);
    setDraftSeed((s) => s + 1);
  };

  const handleSaveBook = async (payload: {
    id: string | null;
    title: string;
    category: string;
    scope: GoalScope;
    data: JournalBookData;
  }) => {
    const now = new Date().toISOString();
    const serialized = serializeJournalContent(payload.data);

    if (payload.id) {
      await updateItem(payload.id, {
        title: payload.title,
        category: payload.category,
        scope: payload.scope,
        content: serialized,
        updated_at: now,
      });
    } else {
      const created = await addItem({
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `note-${Date.now()}`,
        user_id: currentUser?.id ?? null,
        scope: payload.scope,
        category: payload.category,
        title: payload.title,
        content: serialized,
        is_pinned: false,
        updated_at: now,
      });
      setActiveNoteId(created.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Notes &amp; Buku Jurnal
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Tulis langsung di buku terbuka, pilih font favoritmu, dan tempel
            stiker emoticon yang bisa digeser bebas.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetToNew}
          className="accent-btn inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Halaman Baru</span>
        </button>
      </div>

      {/* Interactive 2-Page Open Book (Replaces empty state & always ready to write/decorate!) */}
      <InteractiveJournalBook
        key={activeNoteId ?? `fresh-${draftSeed}`}
        activeNoteId={activeNoteId}
        initialTitle={activeNote?.title ?? ""}
        initialCategory={activeNote?.category ?? "Jurnal Harian"}
        initialScope={
          activeNote?.scope ?? (scopeFilter === "all" ? "couple" : scopeFilter)
        }
        initialData={activeBookData}
        onSave={handleSaveBook}
        onResetToNew={handleResetToNew}
      />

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

      {/* Saved Notes Shelf (muncul begitu ada catatan tersimpan) */}
      {notes.length > 0 && (
        <section className="space-y-4">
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
                placeholder="Cari di rak catatan..."
                className="input-field w-full py-1.5 pr-3 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleNotes.map((note) => {
              const preview = extractJournalPreviewText(note.content);
              const isOpened = note.id === activeNoteId;

              return (
                <article
                  key={note.id}
                  onClick={() => {
                    setActiveNoteId(note.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="surface-card flex cursor-pointer flex-col justify-between rounded-3xl p-4 transition hover:-translate-y-0.5 sm:p-5"
                  style={{
                    borderColor: isOpened
                      ? "var(--accent-color)"
                      : note.is_pinned
                        ? "var(--accent-border)"
                        : "var(--border-subtle)",
                    borderWidth: isOpened ? "2px" : "1px",
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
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
                              ? "Aslam"
                              : "Bela"}
                        </span>
                        {isOpened && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            <BookOpen className="h-2.5 w-2.5" /> Dibuka
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void updateItem(note.id, {
                            is_pinned: !note.is_pinned,
                          });
                        }}
                        className="cursor-pointer rounded-lg p-1.5 transition"
                        style={{
                          color: note.is_pinned
                            ? "var(--accent-color)"
                            : "var(--text-muted)",
                          backgroundColor: note.is_pinned
                            ? "var(--accent-soft)"
                            : "transparent",
                        }}
                        title={note.is_pinned ? "Lepas pin" : "Sematkan"}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <h3
                      className="mt-2.5 text-sm font-bold"
                      style={{
                        color: "var(--text-primary)",
                        fontFamily: preview.fontFamily,
                      }}
                    >
                      {note.title}
                    </h3>

                    {preview.text && (
                      <p
                        className="mt-1.5 line-clamp-3 text-xs leading-relaxed whitespace-pre-wrap"
                        style={{
                          color: "var(--text-secondary)",
                          fontFamily: preview.fontFamily,
                        }}
                      >
                        {preview.text}
                      </p>
                    )}

                    {preview.stickers.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1">
                        {preview.stickers.slice(0, 6).map((s) => (
                          <span
                            key={s.id}
                            className="rounded-md px-1.5 py-0.5 text-xs"
                            style={{ backgroundColor: "var(--bg-elevated)" }}
                          >
                            {s.content}
                          </span>
                        ))}
                      </div>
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
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await deleteItem(note.id);
                        if (activeNoteId === note.id) {
                          handleResetToNew();
                        }
                      }}
                      className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                      title="Hapus catatan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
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
