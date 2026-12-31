"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignJustify,
  AlignLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  List,
  ListOrdered,
  Pencil,
  Pilcrow,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  User,
  Users,
  Wand2,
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

type ParagraphAlign = "left" | "justify";
type ParagraphSpacing = "compact" | "normal" | "relaxed";

const LAYOUT_STORAGE_KEY = "lifeos_reflect_paragraph_prefs_v1";

function CategoryIcon({ category }: { category: ReflectionCategory }) {
  if (category === "wins") return <Trophy className="h-3.5 w-3.5" />;
  if (category === "lessons") return <BookOpen className="h-3.5 w-3.5" />;
  return <HeartHandshake className="h-3.5 w-3.5" />;
}

/**
 * Mengubah tanda "- " di awal baris menjadi titik poin "• "
 * tanpa merusak tanda strip di tengah kalimat (mis. "kerja-sama").
 */
function convertDashToBullets(raw: string): string {
  return raw.replace(/(^|\n)([ \t]*)-[ \t]+/g, "$1$2• ");
}

type ParsedBlock =
  | { type: "paragraph"; text: string }
  | { type: "bullet"; items: string[] }
  | { type: "numbered"; items: { num: string; text: string }[] };

function parseReflectionBlocks(raw: string): ParsedBlock[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: ParsedBlock[] = [];
  let paragraphLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({
        type: "paragraph",
        text: paragraphLines.join("\n"),
      });
      paragraphLines = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      continue;
    }

    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.*)$/);
    if (bulletMatch) {
      flushParagraph();
      const itemText = bulletMatch[1].trim();
      const last = blocks[blocks.length - 1];
      if (last && last.type === "bullet") {
        last.items.push(itemText);
      } else {
        blocks.push({ type: "bullet", items: [itemText] });
      }
      continue;
    }

    const numberMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
    if (numberMatch) {
      flushParagraph();
      const entry = { num: numberMatch[1], text: numberMatch[2].trim() };
      const last = blocks[blocks.length - 1];
      if (last && last.type === "numbered") {
        last.items.push(entry);
      } else {
        blocks.push({ type: "numbered", items: [entry] });
      }
      continue;
    }

    paragraphLines.push(trimmed);
  }

  flushParagraph();
  return blocks;
}

function FormattedReflectionContent({
  content,
  accentColor,
  align,
  spacing,
}: {
  content: string;
  accentColor: string;
  align: ParagraphAlign;
  spacing: ParagraphSpacing;
}) {
  const blocks = useMemo(() => parseReflectionBlocks(content), [content]);

  const blockGapClass =
    spacing === "compact"
      ? "space-y-1.5"
      : spacing === "relaxed"
        ? "space-y-3.5"
        : "space-y-2.5";

  const leadingClass =
    spacing === "compact"
      ? "leading-snug"
      : spacing === "relaxed"
        ? "leading-7"
        : "leading-relaxed";

  const alignClass = align === "justify" ? "text-justify" : "text-left";

  return (
    <div
      className={`mt-2.5 text-sm ${blockGapClass} ${leadingClass} ${alignClass}`}
      style={{ color: "var(--text-primary)" }}
    >
      {blocks.map((block, idx) => {
        if (block.type === "bullet") {
          return (
            <ul key={idx} className="space-y-1.5 pl-0.5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                  <span className="flex-1">{item}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === "numbered") {
          return (
            <ol key={idx} className="space-y-1.5 pl-0.5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-2">
                  <span
                    className="min-w-[1.2rem] shrink-0 text-xs font-extrabold leading-relaxed"
                    style={{ color: accentColor }}
                  >
                    {item.num}.
                  </span>
                  <span className="flex-1">{item.text}</span>
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-line">
            {block.text}
          </p>
        );
      })}
    </div>
  );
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
  const [showGuide, setShowGuide] = useState(true);
  const [paragraphAlign, setParagraphAlign] = useState<ParagraphAlign>("left");
  const [paragraphSpacing, setParagraphSpacing] =
    useState<ParagraphSpacing>("normal");

  const [composerOpen, setComposerOpen] = useState(false);
  const [editing, setEditing] = useState<Reflection2026 | null>(null);

  const [scope, setScope] = useState<ReflectionScope>("personal");
  const [category, setCategory] = useState<ReflectionCategory>("wins");
  const [content, setContent] = useState("");
  const [previewMode, setPreviewMode] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Load saved paragraph reading preferences
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          align?: ParagraphAlign;
          spacing?: ParagraphSpacing;
        };
        if (parsed.align === "left" || parsed.align === "justify") {
          setParagraphAlign(parsed.align);
        }
        if (
          parsed.spacing === "compact" ||
          parsed.spacing === "normal" ||
          parsed.spacing === "relaxed"
        ) {
          setParagraphSpacing(parsed.spacing);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const updateParagraphPrefs = (
    nextAlign: ParagraphAlign,
    nextSpacing: ParagraphSpacing
  ) => {
    setParagraphAlign(nextAlign);
    setParagraphSpacing(nextSpacing);
    try {
      window.localStorage.setItem(
        LAYOUT_STORAGE_KEY,
        JSON.stringify({ align: nextAlign, spacing: nextSpacing })
      );
    } catch {
      // ignore
    }
  };

  const filtered = useMemo(() => {
    if (categoryFilter === "all") return reflections;
    return reflections.filter((r) => r.category === categoryFilter);
  }, [reflections, categoryFilter]);

  const personalPartnerA = useMemo(
    () =>
      filtered.filter(
        (r) => r.scope === "personal" && r.author_role === "partner_a"
      ),
    [filtered]
  );

  const personalPartnerB = useMemo(
    () =>
      filtered.filter(
        (r) => r.scope === "personal" && r.author_role === "partner_b"
      ),
    [filtered]
  );

  const coupleReflections = useMemo(
    () => filtered.filter((r) => r.scope === "couple"),
    [filtered]
  );

  const openNew = (
    defaultScope: ReflectionScope = "personal",
    defaultCategory: ReflectionCategory = "wins"
  ) => {
    setEditing(null);
    setScope(defaultScope);
    setCategory(defaultCategory);
    setContent("");
    setPreviewMode(false);
    setComposerOpen(true);
  };

  const openEdit = (item: Reflection2026) => {
    setEditing(item);
    setScope(item.scope);
    setCategory(item.category);
    setContent(item.content);
    setPreviewMode(false);
    setComposerOpen(true);
  };

  // --- Smart Editor Formatting Helpers (Auto "-" -> "•" + Paragraph / List Controls) ---

  const focusAndSetSelection = (start: number, end: number) => {
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, end);
    });
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const raw = e.target.value;
    const selStart = e.target.selectionStart;
    // Otomatis ubah "- " di awal baris menjadi "• " saat mengetik
    const converted = raw.replace(/(^|\n)- /g, "$1• ");
    setContent(converted);
    if (converted !== raw) {
      focusAndSetSelection(selStart, selStart);
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start !== end) return;

    const lineStart = content.lastIndexOf("\n", start - 1) + 1;
    const currentLineBeforeCursor = content.slice(lineStart, start);

    // 1. Jika baris aktif berupa titik poin "• "
    const bulletMatch = currentLineBeforeCursor.match(/^([ \t]*)• (.*)$/);
    if (bulletMatch) {
      e.preventDefault();
      const indent = bulletMatch[1];
      const textAfterBullet = bulletMatch[2];
      if (!textAfterBullet.trim()) {
        // Enter di poin kosong -> keluar dari mode poin kembali ke paragraf biasa
        const next = content.slice(0, lineStart) + content.slice(end);
        setContent(next);
        focusAndSetSelection(lineStart, lineStart);
      } else {
        const insertion = `\n${indent}• `;
        const next = content.slice(0, start) + insertion + content.slice(end);
        const nextPos = start + insertion.length;
        setContent(next);
        focusAndSetSelection(nextPos, nextPos);
      }
      return;
    }

    // 2. Jika baris aktif berupa daftar bernomor "1. "
    const numMatch = currentLineBeforeCursor.match(/^([ \t]*)(\d+)\. (.*)$/);
    if (numMatch) {
      e.preventDefault();
      const indent = numMatch[1];
      const num = Number(numMatch[2]);
      const textAfterNum = numMatch[3];
      if (!textAfterNum.trim()) {
        const next = content.slice(0, lineStart) + content.slice(end);
        setContent(next);
        focusAndSetSelection(lineStart, lineStart);
      } else {
        const insertion = `\n${indent}${num + 1}. `;
        const next = content.slice(0, start) + insertion + content.slice(end);
        const nextPos = start + insertion.length;
        setContent(next);
        focusAndSetSelection(nextPos, nextPos);
      }
    }
  };

  const applyLineFormat = (mode: "bullet" | "numbered" | "paragraph") => {
    const el = textareaRef.current;
    if (!el) {
      if (mode === "bullet") {
        setContent((prev) => (prev ? `${prev}\n• ` : "• "));
      } else if (mode === "numbered") {
        setContent((prev) => (prev ? `${prev}\n1. ` : "1. "));
      } else {
        setContent((prev) => (prev ? `${prev}\n\n` : ""));
      }
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;

    // Jika tidak ada teks sama sekali
    if (!content.trim()) {
      if (mode === "bullet") {
        setContent("• ");
        focusAndSetSelection(2, 2);
      } else if (mode === "numbered") {
        setContent("1. ");
        focusAndSetSelection(3, 3);
      }
      return;
    }

    const blockStart = content.lastIndexOf("\n", start - 1) + 1;
    const nextNewline = content.indexOf("\n", end);
    const blockEnd = nextNewline === -1 ? content.length : nextNewline;

    const selectedBlock = content.slice(blockStart, blockEnd);
    const lines = selectedBlock.split("\n");

    // Jika klik Paragraf saat baris sudah paragraf polos -> sisipkan jeda paragraf baru
    if (
      mode === "paragraph" &&
      start === end &&
      lines.length === 1 &&
      !/^\s*(?:[-*•]|\d+[.)])\s+/.test(lines[0])
    ) {
      const insertion = "\n\n";
      const next = content.slice(0, start) + insertion + content.slice(end);
      setContent(next);
      focusAndSetSelection(start + insertion.length, start + insertion.length);
      return;
    }

    let numCounter = 1;
    const transformed = lines.map((line) => {
      const stripped = line.replace(/^(\s*)(?:[-*•]|\d+[.)])\s+/, "$1");
      if (mode === "paragraph") return stripped;
      if (mode === "bullet") {
        return stripped.trim() || lines.length === 1 ? `• ${stripped.trimStart()}` : stripped;
      }
      // numbered
      if (stripped.trim() || lines.length === 1) {
        const res = `${numCounter}. ${stripped.trimStart()}`;
        numCounter += 1;
        return res;
      }
      return stripped;
    });

    const replacement = transformed.join("\n");
    const next =
      content.slice(0, blockStart) + replacement + content.slice(blockEnd);
    const newCursorPos = blockStart + replacement.length;
    setContent(next);
    focusAndSetSelection(newCursorPos, newCursorPos);
  };

  const hasUnconvertedDash = useMemo(
    () => /(^|\n)[ \t]*-[ \t]+/.test(content),
    [content]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = convertDashToBullets(content).trim();
    if (!cleaned) return;
    if (editing) {
      await updateReflection(editing.id, {
        scope,
        category,
        content: cleaned,
      });
    } else {
      await addReflection({
        scope,
        category,
        content: cleaned,
      });
    }
    setComposerOpen(false);
    setContent("");
    setPreviewMode(false);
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
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold"
            style={{
              backgroundColor: `${meta.color}1a`,
              color: meta.color,
            }}
          >
            <CategoryIcon category={item.category} />
            <span>{meta.fullTitle}</span>
          </span>

          <div className="flex shrink-0 items-center gap-1">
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

        <FormattedReflectionContent
          content={item.content}
          accentColor={meta.color}
          align={paragraphAlign}
          spacing={paragraphSpacing}
        />

        <div
          className="mt-3 flex items-center justify-between border-t pt-2.5 text-[11px]"
          style={{
            borderColor: "var(--border-subtle)",
            color: "var(--text-muted)",
          }}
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
            Catat Kemenangan &amp; Pencapaian (Wins), Tantangan &amp; Pelajaran
            (Lessons), serta Pola Hubungan secara berdampingan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNew("personal", "wins")}
          className="accent-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Tulis Refleksi 2026</span>
        </button>
      </div>

      {/* Panduan Pertanyaan Refleksi (Wins, Lessons, Pola Hubungan) */}
      <section className="surface-card rounded-3xl p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setShowGuide((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4"
              style={{ color: "var(--accent-color)" }}
            />
            <span
              className="text-xs font-extrabold sm:text-sm"
              style={{ color: "var(--text-primary)" }}
            >
              Panduan Pertanyaan Refleksi 2026
            </span>
          </div>
          <span
            className="inline-flex items-center gap-1 text-[11px] font-bold"
            style={{ color: "var(--text-muted)" }}
          >
            <span>{showGuide ? "Sembunyikan" : "Lihat Panduan"}</span>
            {showGuide ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </span>
        </button>

        {showGuide && (
          <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {CATEGORIES.map((cat) => {
              const meta = REFLECTION_CATEGORY_META[cat];
              return (
                <div
                  key={cat}
                  className="flex flex-col justify-between rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: `1px solid ${meta.color}33`,
                  }}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: `${meta.color}1a`,
                          color: meta.color,
                        }}
                      >
                        <CategoryIcon category={cat} />
                      </span>
                      <h3
                        className="text-xs font-extrabold"
                        style={{ color: meta.color }}
                      >
                        {meta.fullTitle}
                      </h3>
                    </div>
                    <p
                      className="mt-2 text-xs leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {meta.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openNew("personal", cat)}
                    className="mt-3 inline-flex w-fit cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition hover:opacity-85"
                    style={{
                      backgroundColor: `${meta.color}18`,
                      color: meta.color,
                    }}
                  >
                    <Plus className="h-3 w-3" />
                    <span>Jawab Bagian Ini</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Filter Kategori + Pengaturan Paragraf Tampilan */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:flex-wrap sm:items-center">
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

        {/* Pengaturan Paragraf (Perataan & Spasi Baca) */}
        <div
          className="flex flex-wrap items-center gap-1.5 rounded-2xl px-2.5 py-1.5"
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <span
            className="px-1 text-[10.5px] font-bold"
            style={{ color: "var(--text-muted)" }}
          >
            Paragraf:
          </span>
          <button
            type="button"
            onClick={() => updateParagraphPrefs("left", paragraphSpacing)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-bold transition"
            style={{
              backgroundColor:
                paragraphAlign === "left"
                  ? "var(--accent-soft)"
                  : "transparent",
              color:
                paragraphAlign === "left"
                  ? "var(--accent-color)"
                  : "var(--text-secondary)",
            }}
            title="Rata kiri"
          >
            <AlignLeft className="h-3.5 w-3.5" />
            <span>Kiri</span>
          </button>
          <button
            type="button"
            onClick={() => updateParagraphPrefs("justify", paragraphSpacing)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-bold transition"
            style={{
              backgroundColor:
                paragraphAlign === "justify"
                  ? "var(--accent-soft)"
                  : "transparent",
              color:
                paragraphAlign === "justify"
                  ? "var(--accent-color)"
                  : "var(--text-secondary)",
            }}
            title="Rata kanan-kiri (Justify)"
          >
            <AlignJustify className="h-3.5 w-3.5" />
            <span>Rapi</span>
          </button>

          <span
            className="mx-0.5 h-3.5 w-px"
            style={{ backgroundColor: "var(--border-subtle)" }}
          />

          {(
            [
              { id: "compact", label: "Rapat" },
              { id: "normal", label: "Normal" },
              { id: "relaxed", label: "Lega" },
            ] as const
          ).map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => updateParagraphPrefs(paragraphAlign, sp.id)}
              className="cursor-pointer rounded-xl px-2 py-1 text-[11px] font-bold transition"
              style={{
                backgroundColor:
                  paragraphSpacing === sp.id
                    ? "var(--accent-soft)"
                    : "transparent",
                color:
                  paragraphSpacing === sp.id
                    ? "var(--accent-color)"
                    : "var(--text-secondary)",
              }}
            >
              {sp.label}
            </button>
          ))}
        </div>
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
              onClick={() =>
                openNew(
                  "personal",
                  categoryFilter === "all" ? "wins" : categoryFilter
                )
              }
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
              onClick={() =>
                openNew(
                  "personal",
                  categoryFilter === "all" ? "wins" : categoryFilter
                )
              }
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
            onClick={() =>
              openNew(
                "couple",
                categoryFilter === "all" ? "relationship" : categoryFilter
              )
            }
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
            className="surface-card max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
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
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Pertanyaan Panduan Kategori Aktif */}
                <div
                  className="mt-2.5 rounded-2xl p-3"
                  style={{
                    backgroundColor: `${REFLECTION_CATEGORY_META[category].color}12`,
                    border: `1px solid ${REFLECTION_CATEGORY_META[category].color}35`,
                  }}
                >
                  <p
                    className="text-xs font-extrabold"
                    style={{ color: REFLECTION_CATEGORY_META[category].color }}
                  >
                    {REFLECTION_CATEGORY_META[category].fullTitle}
                  </p>
                  <p
                    className="mt-0.5 text-xs leading-relaxed"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {REFLECTION_CATEGORY_META[category].subtitle}
                  </p>
                </div>
              </div>

              {/* Isi Refleksi + Toolbar Paragraf & Poin */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label
                    className="text-xs font-bold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Catatan Refleksi *
                  </label>

                  {/* Mode Tulis / Preview */}
                  <div
                    className="flex items-center gap-1 rounded-xl p-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: "var(--bg-elevated)" }}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewMode(false)}
                      className="cursor-pointer rounded-lg px-2.5 py-0.5 transition"
                      style={{
                        backgroundColor: !previewMode
                          ? "var(--bg-surface)"
                          : "transparent",
                        color: !previewMode
                          ? "var(--text-primary)"
                          : "var(--text-muted)",
                      }}
                    >
                      Tulis
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode(true)}
                      className="cursor-pointer rounded-lg px-2.5 py-0.5 transition"
                      style={{
                        backgroundColor: previewMode
                          ? "var(--bg-surface)"
                          : "transparent",
                        color: previewMode
                          ? "var(--text-primary)"
                          : "var(--text-muted)",
                      }}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {/* Toolbar Format Paragraf & Titik Poin */}
                {!previewMode && (
                  <div
                    className="mb-2 flex flex-wrap items-center gap-1.5 rounded-2xl p-1.5"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => applyLineFormat("bullet")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition hover:opacity-85"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-color)",
                      }}
                      title="Jadikan titik poin (•)"
                    >
                      <List className="h-3.5 w-3.5" />
                      <span>Titik Poin</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => applyLineFormat("numbered")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition hover:opacity-85"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-secondary)",
                      }}
                      title="Jadikan daftar bernomor (1. 2. 3.)"
                    >
                      <ListOrdered className="h-3.5 w-3.5" />
                      <span>Nomor</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => applyLineFormat("paragraph")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition hover:opacity-85"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-secondary)",
                      }}
                      title="Ubah ke paragraf / buat paragraf baru"
                    >
                      <Pilcrow className="h-3.5 w-3.5" />
                      <span>Paragraf</span>
                    </button>

                    {hasUnconvertedDash && (
                      <button
                        type="button"
                        onClick={() =>
                          setContent((prev) => convertDashToBullets(prev))
                        }
                        className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition"
                        style={{
                          backgroundColor: "rgba(16, 185, 129, 0.14)",
                          color: "#059669",
                        }}
                        title="Ubah semua tanda - di awal baris menjadi titik poin •"
                      >
                        <Wand2 className="h-3 w-3" />
                        <span>Ubah - jadi •</span>
                      </button>
                    )}
                  </div>
                )}

                {previewMode ? (
                  <div
                    className="min-h-[150px] rounded-2xl p-3.5"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    {content.trim() ? (
                      <FormattedReflectionContent
                        content={content}
                        accentColor={REFLECTION_CATEGORY_META[category].color}
                        align={paragraphAlign}
                        spacing={paragraphSpacing}
                      />
                    ) : (
                      <p
                        className="text-xs italic"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Belum ada tulisan untuk dipratinjau.
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <textarea
                      ref={textareaRef}
                      rows={6}
                      required
                      value={content}
                      onChange={handleContentChange}
                      onKeyDown={handleTextareaKeyDown}
                      placeholder={
                        REFLECTION_CATEGORY_META[category].placeholder
                      }
                      className="input-field w-full resize-y px-3.5 py-2.5 text-sm leading-relaxed"
                    />
                    <p
                      className="mt-1.5 text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Tip: Ketik <code className="font-bold">- </code> (strip +
                      spasi) di awal baris untuk otomatis berubah jadi titik
                      poin <span className="font-bold">•</span>. Tekan{" "}
                      <span className="font-bold">Enter</span> untuk lanjut poin
                      berikutnya.
                    </p>
                  </>
                )}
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
