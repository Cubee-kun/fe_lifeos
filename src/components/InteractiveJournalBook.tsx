"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Grid2x2,
  Plus,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Type,
} from "lucide-react";
import type { GoalScope } from "@/types/lifeos";

export type JournalFontId =
  | "poppins"
  | "caveat"
  | "playfair"
  | "quicksand"
  | "mono";

export type JournalPaperStyle = "lined" | "dotted" | "blank";
export type JournalFontSize = "sm" | "md" | "lg";

export interface BookSticker {
  id: string;
  content: string; // Emoji or short custom text
  x: number; // Percentage 0..100
  y: number; // Percentage 0..100
  scale: number; // 0.6..2.2
  rotation: number; // Degrees -45..45
  isTextBadge?: boolean;
}

export interface JournalBookData {
  __lifeos_book: 1;
  page1: string;
  page2: string;
  font: JournalFontId;
  fontSize: JournalFontSize;
  inkColor: string;
  paperStyle: JournalPaperStyle;
  stickers: BookSticker[];
}

export const JOURNAL_FONTS: {
  id: JournalFontId;
  label: string;
  family: string;
  sample: string;
}[] = [
  {
    id: "poppins",
    label: "Poppins",
    family: '"Poppins", sans-serif',
    sample: "Modern",
  },
  {
    id: "caveat",
    label: "Handwriting",
    family: '"Caveat", cursive',
    sample: "Tulisan Tangan",
  },
  {
    id: "playfair",
    label: "Editorial",
    family: '"Playfair Display", Georgia, serif',
    sample: "Klasik",
  },
  {
    id: "quicksand",
    label: "Cute Round",
    family: '"Quicksand", sans-serif',
    sample: "Lucu Bulat",
  },
  {
    id: "mono",
    label: "Typewriter",
    family: '"JetBrains Mono", monospace',
    sample: "Mesin Tik",
  },
];

export const INK_COLORS = [
  { id: "charcoal", label: "Hitam Klasik", hex: "#1e293b" },
  { id: "espresso", label: "Cokelat Kopi", hex: "#5c3a21" },
  { id: "emerald", label: "Hijau Emerald", hex: "#165c4b" },
  { id: "maroon", label: "Merah Maroon", hex: "#7f1d35" },
  { id: "ocean", label: "Biru Laut", hex: "#15527d" },
  { id: "plum", label: "Ungu Plum", hex: "#5b3b9e" },
];

export const QUICK_STICKERS = [
  "🌸",
  "💖",
  "🧸",
  "✨",
  "🍓",
  "🎀",
  "🦋",
  "🌷",
  "☕",
  "🌙",
  "💌",
  "📌",
  "🍀",
  "🐱",
  "🎵",
  "🌈",
  "🎂",
  "🫶",
];

const NOTE_CATEGORIES = [
  "Jurnal Harian",
  "Date Plan",
  "Ide & Rencana",
  "Daftar Belanja",
  "Umum",
];

export function createDefaultBookData(): JournalBookData {
  return {
    __lifeos_book: 1,
    page1: "",
    page2: "",
    font: "caveat",
    fontSize: "md",
    inkColor: "#1e293b",
    paperStyle: "lined",
    stickers: [
      {
        id: "welcome-1",
        content: "🌸",
        x: 88,
        y: 14,
        scale: 1.25,
        rotation: 12,
      },
      {
        id: "welcome-2",
        content: "✨",
        x: 11,
        y: 84,
        scale: 1.05,
        rotation: -10,
      },
    ],
  };
}

export function parseJournalContent(raw: string): JournalBookData {
  if (!raw) return createDefaultBookData();
  try {
    const parsed = JSON.parse(raw) as Partial<JournalBookData>;
    if (parsed && parsed.__lifeos_book === 1) {
      return {
        __lifeos_book: 1,
        page1: parsed.page1 ?? "",
        page2: parsed.page2 ?? "",
        font: parsed.font ?? "poppins",
        fontSize: parsed.fontSize ?? "md",
        inkColor: parsed.inkColor ?? "#1e293b",
        paperStyle: parsed.paperStyle ?? "lined",
        stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
      };
    }
  } catch {
    // Plain text legacy note
  }
  return {
    __lifeos_book: 1,
    page1: raw,
    page2: "",
    font: "poppins",
    fontSize: "md",
    inkColor: "#1e293b",
    paperStyle: "lined",
    stickers: [],
  };
}

export function serializeJournalContent(data: JournalBookData): string {
  return JSON.stringify(data);
}

export function extractJournalPreviewText(raw: string): {
  text: string;
  stickers: BookSticker[];
  fontFamily: string;
} {
  const parsed = parseJournalContent(raw);
  const fontObj =
    JOURNAL_FONTS.find((f) => f.id === parsed.font) ?? JOURNAL_FONTS[0];
  const combined = [parsed.page1, parsed.page2].filter(Boolean).join("\n");
  return {
    text: combined,
    stickers: parsed.stickers,
    fontFamily: fontObj.family,
  };
}

interface InteractiveJournalBookProps {
  activeNoteId: string | null;
  initialTitle: string;
  initialCategory: string;
  initialScope: GoalScope;
  initialData: JournalBookData;
  onSave: (payload: {
    id: string | null;
    title: string;
    category: string;
    scope: GoalScope;
    data: JournalBookData;
  }) => Promise<void>;
  onResetToNew: () => void;
}

export function InteractiveJournalBook({
  activeNoteId,
  initialTitle,
  initialCategory,
  initialScope,
  initialData,
  onSave,
  onResetToNew,
}: InteractiveJournalBookProps) {
  const [title, setTitle] = useState(initialTitle);
  const [category, setCategory] = useState(initialCategory);
  const [scope, setScope] = useState<GoalScope>(initialScope);
  const [data, setData] = useState<JournalBookData>(initialData);

  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(
    null
  );
  const [resizingStickerId, setResizingStickerId] = useState<string | null>(
    null
  );
  const [customStickerInput, setCustomStickerInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const bookSpreadRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    stickerId: string;
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const resizeStateRef = useRef<{
    stickerId: string;
    pointerId: number;
    centerX: number;
    centerY: number;
    startDist: number;
    startScale: number;
  } | null>(null);

  useEffect(() => {
    setTitle(initialTitle);
    setCategory(initialCategory);
    setScope(initialScope);
    setData(initialData);
    setSelectedStickerId(null);
  }, [activeNoteId, initialTitle, initialCategory, initialScope, initialData]);

  const activeFont =
    JOURNAL_FONTS.find((f) => f.id === data.font) ?? JOURNAL_FONTS[0];

  const fontSizeClass =
    data.font === "caveat"
      ? data.fontSize === "sm"
        ? "text-lg leading-7"
        : data.fontSize === "lg"
          ? "text-2xl leading-9"
          : "text-xl leading-8"
      : data.fontSize === "sm"
        ? "text-xs leading-6"
        : data.fontSize === "lg"
          ? "text-base leading-8"
          : "text-sm leading-7";

  const paperBackgroundStyle: React.CSSProperties =
    data.paperStyle === "lined"
      ? {
          backgroundImage:
            "repeating-linear-gradient(transparent, transparent 27px, rgba(148, 132, 108, 0.22) 28px)",
          backgroundPosition: "0 8px",
        }
      : data.paperStyle === "dotted"
        ? {
            backgroundImage:
              "radial-gradient(rgba(148, 132, 108, 0.34) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }
        : {};

  // --- Drag & Drop Handlers (Pointer Events: Smooth on Mouse & Touch!) ---

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: BookSticker
  ) => {
    e.stopPropagation();
    const container = bookSpreadRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const currentPxX = (sticker.x / 100) * rect.width;
    const currentPxY = (sticker.y / 100) * rect.height;

    dragStateRef.current = {
      stickerId: sticker.id,
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left - currentPxX,
      offsetY: e.clientY - rect.top - currentPxY,
    };

    setSelectedStickerId(sticker.id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const container = bookSpreadRef.current;
    if (!drag || !container || drag.pointerId !== e.pointerId) return;

    const rect = container.getBoundingClientRect();
    const nextPxX = e.clientX - rect.left - drag.offsetX;
    const nextPxY = e.clientY - rect.top - drag.offsetY;

    const clampedX = Math.max(4, Math.min(96, (nextPxX / rect.width) * 100));
    const clampedY = Math.max(5, Math.min(95, (nextPxY / rect.height) * 100));

    setData((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) =>
        s.id === drag.stickerId ? { ...s, x: clampedX, y: clampedY } : s
      ),
    }));
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  // --- Frame & Corner Drag-to-Resize Handlers (Tarik sisi atau sudut frame mana saja!) ---

  const handleResizePointerDown = (
    e: React.PointerEvent<HTMLElement>,
    sticker: BookSticker
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const container = bookSpreadRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const centerX = rect.left + (sticker.x / 100) * rect.width;
    const centerY = rect.top + (sticker.y / 100) * rect.height;
    const startDist = Math.max(
      14,
      Math.hypot(e.clientX - centerX, e.clientY - centerY)
    );

    resizeStateRef.current = {
      stickerId: sticker.id,
      pointerId: e.pointerId,
      centerX,
      centerY,
      startDist,
      startScale: sticker.scale,
    };

    setSelectedStickerId(sticker.id);
    setResizingStickerId(sticker.id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const r = resizeStateRef.current;
    if (!r || r.pointerId !== e.pointerId) return;
    e.stopPropagation();

    const currentDist = Math.hypot(
      e.clientX - r.centerX,
      e.clientY - r.centerY
    );
    const ratio = currentDist / r.startDist;
    const nextScale = Math.max(
      0.45,
      Math.min(4.0, Number((r.startScale * ratio).toFixed(2)))
    );

    setData((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) =>
        s.id === r.stickerId ? { ...s, scale: nextScale } : s
      ),
    }));
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (resizeStateRef.current?.pointerId === e.pointerId) {
      e.stopPropagation();
      resizeStateRef.current = null;
      setResizingStickerId(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const updateStickerById = (
    id: string,
    updater: (s: BookSticker) => BookSticker
  ) => {
    setData((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) => (s.id === id ? updater(s) : s)),
    }));
  };

  const removeStickerById = (id: string) => {
    setData((prev) => ({
      ...prev,
      stickers: prev.stickers.filter((s) => s.id !== id),
    }));
    setSelectedStickerId((curr) => (curr === id ? null : curr));
  };

  const addSticker = (content: string, isTextBadge = false) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const newSticker: BookSticker = {
      id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      content: trimmed,
      x: 56 + Math.round((Math.random() - 0.5) * 28),
      y: 35 + Math.round((Math.random() - 0.5) * 32),
      scale: isTextBadge ? 1 : 1.25,
      rotation: Math.round((Math.random() - 0.5) * 18),
      isTextBadge,
    };
    setData((prev) => ({
      ...prev,
      stickers: [...prev.stickers, newSticker],
    }));
    setSelectedStickerId(newSticker.id);
  };

  const handleSaveBook = async () => {
    setIsSaving(true);
    try {
      const safeTitle =
        title.trim() ||
        `Jurnal ${new Date().toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}`;
      await onSave({
        id: activeNoteId,
        title: safeTitle,
        category,
        scope,
        data,
      });
      setTitle(safeTitle);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2000);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* ================= JOURNAL TOOLBAR (FONT, INK, PAPER, SAVE) ================= */}
      <div className="surface-card space-y-3 rounded-3xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <BookOpen
              className="h-4.5 w-4.5"
              style={{ color: "var(--accent-color)" }}
            />
            <span
              className="text-xs font-bold sm:text-sm"
              style={{ color: "var(--text-primary)" }}
            >
              {activeNoteId ? "Sedang Membuka Catatan" : "Buku Jurnal Terbuka"}
            </span>
            <span className="accent-soft-badge hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-flex">
              Drag &amp; Drop Stiker Aktif ✨
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeNoteId && (
              <button
                type="button"
                onClick={onResetToNew}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition hover:opacity-85"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Halaman Baru</span>
              </button>
            )}
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveBook()}
              className="accent-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold shadow-sm transition disabled:opacity-50"
            >
              {justSaved ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Tersimpan!</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>{isSaving ? "Menyimpan..." : "Simpan ke Notes"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Font Picker + Size + Ink Color + Paper Style */}
        <div
          className="flex flex-wrap items-center gap-2 border-t pt-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {/* Font Family Switcher */}
          <div className="flex flex-wrap items-center gap-1">
            <Type
              className="mr-0.5 h-3.5 w-3.5"
              style={{ color: "var(--text-muted)" }}
            />
            {JOURNAL_FONTS.map((f) => {
              const active = data.font === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setData((p) => ({ ...p, font: f.id }))}
                  className="cursor-pointer rounded-xl px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    fontFamily: f.family,
                    backgroundColor: active
                      ? "var(--accent-color)"
                      : "var(--bg-primary)",
                    color: active
                      ? "var(--accent-contrast)"
                      : "var(--text-secondary)",
                    border: `1px solid ${active ? "var(--accent-color)" : "var(--border-subtle)"}`,
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <span
            className="hidden h-4 w-px sm:inline-block"
            style={{ backgroundColor: "var(--border-subtle)" }}
          />

          {/* Font Size */}
          <div className="flex items-center gap-1">
            {(
              [
                { id: "sm", label: "A-" },
                { id: "md", label: "A" },
                { id: "lg", label: "A+" },
              ] as const
            ).map((sz) => {
              const active = data.fontSize === sz.id;
              return (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => setData((p) => ({ ...p, fontSize: sz.id }))}
                  className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold"
                  style={{
                    backgroundColor: active
                      ? "var(--accent-soft)"
                      : "var(--bg-primary)",
                    color: active
                      ? "var(--accent-color)"
                      : "var(--text-secondary)",
                    border: `1px solid ${active ? "var(--accent-border)" : "var(--border-subtle)"}`,
                  }}
                >
                  {sz.label}
                </button>
              );
            })}
          </div>

          <span
            className="hidden h-4 w-px sm:inline-block"
            style={{ backgroundColor: "var(--border-subtle)" }}
          />

          {/* Paper Style */}
          <div className="flex items-center gap-1">
            <Grid2x2
              className="h-3.5 w-3.5"
              style={{ color: "var(--text-muted)" }}
            />
            {(
              [
                { id: "lined", label: "Garis" },
                { id: "dotted", label: "Titik" },
                { id: "blank", label: "Polos" },
              ] as const
            ).map((ps) => {
              const active = data.paperStyle === ps.id;
              return (
                <button
                  key={ps.id}
                  type="button"
                  onClick={() => setData((p) => ({ ...p, paperStyle: ps.id }))}
                  className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold"
                  style={{
                    backgroundColor: active
                      ? "var(--accent-soft)"
                      : "var(--bg-primary)",
                    color: active
                      ? "var(--accent-color)"
                      : "var(--text-secondary)",
                    border: `1px solid ${active ? "var(--accent-border)" : "var(--border-subtle)"}`,
                  }}
                >
                  {ps.label}
                </button>
              );
            })}
          </div>

          <span
            className="hidden h-4 w-px sm:inline-block"
            style={{ backgroundColor: "var(--border-subtle)" }}
          />

          {/* Ink Colors */}
          <div className="flex items-center gap-1.5">
            {INK_COLORS.map((ink) => {
              const active = data.inkColor === ink.hex;
              return (
                <button
                  key={ink.id}
                  type="button"
                  title={ink.label}
                  onClick={() => setData((p) => ({ ...p, inkColor: ink.hex }))}
                  className={`h-5 w-5 cursor-pointer rounded-full transition ${
                    active ? "scale-115 ring-2 ring-[var(--accent-color)] ring-offset-1" : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: ink.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= OPEN 2-PAGE INTERACTIVE JOURNAL BOOK ================= */}
      <div
        className="rounded-[28px] p-2.5 shadow-xl sm:p-4"
        style={{
          background:
            "linear-gradient(145deg, var(--sidebar-start) 0%, var(--sidebar-end) 100%)",
          boxShadow:
            "0 20px 45px rgba(var(--accent-rgb), 0.25), inset 0 1px 0 rgba(255,255,255,0.22)",
        }}
      >
        {/* Book Spread Container (Relative canvas for draggable stickers!) */}
        <div
          ref={bookSpreadRef}
          onClick={() => setSelectedStickerId(null)}
          className="relative grid min-h-[430px] grid-cols-1 overflow-hidden rounded-[20px] shadow-inner lg:min-h-[480px] lg:grid-cols-2"
          style={{
            backgroundColor: "#fdf9f1",
            color: data.inkColor,
          }}
        >
          {/* Center Realistic Book Spine Shadow (Desktop) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-1/2 z-10 hidden w-12 -translate-x-1/2 lg:block"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(71, 55, 36, 0.08) 38%, rgba(45, 34, 21, 0.22) 50%, rgba(71, 55, 36, 0.07) 62%, transparent 100%)",
            }}
          />

          {/* Decorative Ribbon Bookmark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-10 z-10 hidden h-10 w-5 rounded-b-sm shadow-sm sm:block"
            style={{
              backgroundColor: "var(--accent-color)",
              clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)",
            }}
          />

          {/* ===== LEFT PAGE (Halaman 01) ===== */}
          <div
            className="relative flex flex-col border-b border-amber-900/10 p-5 sm:p-7 lg:border-r lg:border-b-0 lg:pr-9"
            style={paperBackgroundStyle}
          >
            {/* Page Meta Header */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
              <div className="flex items-center gap-1.5">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="cursor-pointer rounded-lg border border-amber-900/15 bg-amber-50/80 px-2 py-0.5 text-[11px] font-bold text-stone-700 focus:outline-none"
                >
                  {NOTE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as GoalScope)}
                  className="cursor-pointer rounded-lg border border-amber-900/15 bg-amber-50/80 px-2 py-0.5 text-[11px] font-bold text-stone-700 focus:outline-none"
                >
                  <option value="me">Aslam</option>
                  <option value="partner">Bela</option>
                  <option value="couple">Kita</option>
                </select>
              </div>
              <span className="font-mono text-[10.5px] opacity-70">
                {new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            {/* Editable Book Title */}
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul Jurnal / Catatanmu..."
              className="w-full border-b border-amber-900/15 bg-transparent pb-2 text-lg font-bold placeholder:text-stone-400 focus:border-[var(--accent-color)] focus:outline-none sm:text-xl"
              style={{
                fontFamily: activeFont.family,
                color: data.inkColor,
              }}
            />

            {/* Editable Page 1 Content */}
            <textarea
              value={data.page1}
              onChange={(e) =>
                setData((prev) => ({ ...prev, page1: e.target.value }))
              }
              placeholder="Mulai tulis cerita, ide, daftar impian, atau perasaanmu di halaman pertama ini..."
              className={`mt-3 min-h-[260px] w-full flex-1 resize-none bg-transparent placeholder:text-stone-400/80 focus:outline-none ${fontSizeClass}`}
              style={{
                fontFamily: activeFont.family,
                color: data.inkColor,
              }}
            />

            <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-stone-400">
              <span>LifeOS Journal</span>
              <span>Hal. 01</span>
            </div>
          </div>

          {/* ===== RIGHT PAGE (Halaman 02) ===== */}
          <div
            className="relative flex flex-col p-5 sm:p-7 lg:pl-9"
            style={paperBackgroundStyle}
          >
            <div className="mb-3 flex items-center justify-between text-[11px] text-stone-400">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Sparkles className="h-3 w-3" />
                <span>Halaman 2 &amp; Area Stiker Bebas</span>
              </span>
              <span className="text-[10px]">
                Geser emoticon ke mana saja di buku
              </span>
            </div>

            <textarea
              value={data.page2}
              onChange={(e) =>
                setData((prev) => ({ ...prev, page2: e.target.value }))
              }
              placeholder="Lanjutkan catatan, kutipan favorit, wishlist kencan, atau biarkan kosong untuk tempel stiker-stiker lucu di sini..."
              className={`min-h-[260px] w-full flex-1 resize-none bg-transparent placeholder:text-stone-400/80 focus:outline-none ${fontSizeClass}`}
              style={{
                fontFamily: activeFont.family,
                color: data.inkColor,
              }}
            />

            <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-stone-400">
              <span>DREAM 2027</span>
              <span>Hal. 02</span>
            </div>
          </div>

          {/* ===== DRAGGABLE STICKERS & CUSTOM EMOTICONS LAYER (DRAG FRAME TO RESIZE) ===== */}
          {data.stickers.map((sticker) => {
            const isSelected = sticker.id === selectedStickerId;
            const isResizing = sticker.id === resizingStickerId;
            const emojiSizePx = Math.round(34 * sticker.scale);
            const badgeFontPx = Math.max(10, Math.round(13 * sticker.scale));
            const placeActionsBelow = sticker.y < 18;

            return (
              <div
                key={sticker.id}
                onPointerDown={(e) => handleStickerPointerDown(e, sticker)}
                onPointerMove={handleStickerPointerMove}
                onPointerUp={handleStickerPointerUp}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedStickerId(sticker.id);
                }}
                className={`absolute cursor-grab select-none active:cursor-grabbing ${
                  isSelected
                    ? "z-30 rounded-xl border-2 bg-white/25 p-2.5 shadow-sm backdrop-blur-[1px]"
                    : "z-20 p-1.5 hover:rounded-xl hover:ring-1 hover:ring-[var(--accent-border)]"
                }`}
                style={{
                  left: `${sticker.x}%`,
                  top: `${sticker.y}%`,
                  transform: "translate(-50%, -50%)",
                  borderColor: isSelected ? "var(--accent-color)" : undefined,
                  touchAction: "none",
                }}
                title="Geser emoticon untuk pindah, tarik garis/sudut frame untuk besar-kecilkan"
              >
                {/* Actual Emoticon or Text Sticker */}
                <div
                  style={{
                    transform: `rotate(${sticker.rotation}deg)`,
                    transition: isResizing ? "none" : "transform 0.12s ease",
                  }}
                >
                  {sticker.isTextBadge ? (
                    <span
                      className="inline-block whitespace-nowrap rounded-full px-3 py-1 font-bold shadow-sm"
                      style={{
                        fontSize: `${badgeFontPx}px`,
                        backgroundColor: "var(--accent-color)",
                        color: "var(--accent-contrast)",
                        fontFamily: activeFont.family,
                      }}
                    >
                      {sticker.content}
                    </span>
                  ) : (
                    <span
                      className="block leading-none drop-shadow-sm"
                      style={{ fontSize: `${emojiSizePx}px` }}
                    >
                      {sticker.content}
                    </span>
                  )}
                </div>

                {/* Interactive Resizable Frame: Drag ANY Edge or ANY of the 4 Corners! */}
                {isSelected && (
                  <>
                    {/* 4 Draggable Frame Edges (Invisible generous hit-zones right on the frame border) */}
                    <div
                      onPointerDown={(e) => handleResizePointerDown(e, sticker)}
                      onPointerMove={handleResizePointerMove}
                      onPointerUp={handleResizePointerUp}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute -top-2 right-3 left-3 h-4 cursor-ns-resize"
                      style={{ touchAction: "none" }}
                      title="Tarik garis frame untuk besar-kecilkan"
                    />
                    <div
                      onPointerDown={(e) => handleResizePointerDown(e, sticker)}
                      onPointerMove={handleResizePointerMove}
                      onPointerUp={handleResizePointerUp}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-3 -bottom-2 left-3 h-4 cursor-ns-resize"
                      style={{ touchAction: "none" }}
                      title="Tarik garis frame untuk besar-kecilkan"
                    />
                    <div
                      onPointerDown={(e) => handleResizePointerDown(e, sticker)}
                      onPointerMove={handleResizePointerMove}
                      onPointerUp={handleResizePointerUp}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-3 bottom-3 -left-2 w-4 cursor-ew-resize"
                      style={{ touchAction: "none" }}
                      title="Tarik garis frame untuk besar-kecilkan"
                    />
                    <div
                      onPointerDown={(e) => handleResizePointerDown(e, sticker)}
                      onPointerMove={handleResizePointerMove}
                      onPointerUp={handleResizePointerUp}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-3 -right-2 bottom-3 w-4 cursor-ew-resize"
                      style={{ touchAction: "none" }}
                      title="Tarik garis frame untuk besar-kecilkan"
                    />

                    {/* 4 Corner Drag-to-Resize Handles (Canva / Figma style!) */}
                    {(
                      [
                        { pos: "-top-3 -left-3", cursor: "cursor-nwse-resize" },
                        {
                          pos: "-top-3 -right-3",
                          cursor: "cursor-nesw-resize",
                        },
                        {
                          pos: "-bottom-3 -left-3",
                          cursor: "cursor-nesw-resize",
                        },
                        {
                          pos: "-bottom-3 -right-3",
                          cursor: "cursor-nwse-resize",
                        },
                      ] as const
                    ).map((corner) => (
                      <div
                        key={corner.pos}
                        onPointerDown={(e) =>
                          handleResizePointerDown(e, sticker)
                        }
                        onPointerMove={handleResizePointerMove}
                        onPointerUp={handleResizePointerUp}
                        onClick={(e) => e.stopPropagation()}
                        className={`absolute ${corner.pos} ${corner.cursor} z-10 flex h-6 w-6 items-center justify-center`}
                        style={{ touchAction: "none" }}
                        title="Tarik sudut frame untuk besar-kecilkan"
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border-2 bg-white shadow-md transition-transform hover:scale-125"
                          style={{ borderColor: "var(--accent-color)" }}
                        />
                      </div>
                    ))}

                    {/* Floating Action Pill Attached to Frame (Rotate + Delete + Live Size Indicator) */}
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 px-1.5 py-1 shadow-lg backdrop-blur-sm ${
                        placeActionsBelow ? "-bottom-11" : "-top-11"
                      }`}
                    >
                      {isResizing ? (
                        <span
                          className="px-2 text-[10.5px] font-bold whitespace-nowrap"
                          style={{ color: "var(--accent-color)" }}
                        >
                          {Math.round(sticker.scale * 100)}%
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              updateStickerById(sticker.id, (s) => ({
                                ...s,
                                rotation:
                                  ((s.rotation + 15 + 180) % 360) - 180,
                              }))
                            }
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100"
                            title="Putar 15°"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                          </button>
                          <span className="h-3.5 w-px bg-slate-200" />
                          <button
                            type="button"
                            onClick={() => removeStickerById(sticker.id)}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-rose-500 text-white transition hover:bg-rose-600"
                            title="Hapus stiker"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= EMOTICON & STICKER TRAY ================= */}
      <div className="surface-card space-y-3 rounded-3xl p-4">

        {/* Quick Emoticon Stickers */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="mr-1 text-[10.5px] font-bold uppercase tracking-wider"
              style={{ color: "var(--text-muted)" }}
            >
              Tempel Stiker:
            </span>
            {QUICK_STICKERS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => addSticker(emoji, false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-base transition hover:scale-115 active:scale-95"
                style={{
                  backgroundColor: "var(--bg-primary)",
                  border: "1px solid var(--border-subtle)",
                }}
                title={`Tambahkan stiker ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Custom Emoji / Label Sticker Input */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={customStickerInput}
              onChange={(e) => setCustomStickerInput(e.target.value)}
              placeholder="Emoticon / teks stiker..."
              maxLength={24}
              className="input-field w-44 px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={!customStickerInput.trim()}
              onClick={() => {
                const raw = customStickerInput.trim();
                if (!raw) return;
                // Jika panjang > 4 karakter / mengandung huruf/angka, jadikan pill label stiker
                const isText = /[a-zA-Z0-9]/.test(raw);
                addSticker(raw, isText);
                setCustomStickerInput("");
              }}
              className="accent-btn shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-45"
            >
              + Tempel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
