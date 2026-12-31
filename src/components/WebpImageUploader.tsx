"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  ImagePlus,
  Loader2,
  Move,
  RotateCcw,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  convertImageToWebp,
  convertImageUrlToWebp,
  formatFileSize,
  getImageObjectPosition,
  stripImagePositionFragment,
  withImagePositionFragment,
  type WebpConversionResult,
} from "@/lib/convertToWebp";
import { useLifeOs } from "@/context/LifeOsContext";

type FrameRatioId = "original" | "portrait_3_4" | "portrait_9_16" | "square" | "landscape_16_9";

const FRAME_RATIO_OPTIONS: {
  id: FrameRatioId;
  label: string;
  ratio: number | null; // null = ikuti rasio asli foto
}[] = [
  { id: "original", label: "Asli", ratio: null },
  { id: "portrait_3_4", label: "3:4", ratio: 3 / 4 },
  { id: "portrait_9_16", label: "9:16", ratio: 9 / 16 },
  { id: "square", label: "1:1", ratio: 1 },
  { id: "landscape_16_9", label: "16:9", ratio: 16 / 9 },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

interface WebpImageUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  maxWidth?: number;
  emptyTitle?: string;
  emptySubtitle?: string;
}

export function WebpImageUploader({
  value,
  onChange,
  label = "Lampiran Gambar / Vision Board (Auto WebP)",
  maxWidth = 1200,
  emptyTitle = "Pilih Foto Vision Board / Bukti Progres",
  emptySubtitle = "Foto potret tetap potret, landscape tetap landscape — bisa geser & zoom di frame (.webp)",
}: WebpImageUploaderProps) {
  const { uploadWebpImage } = useLifeOs();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  // Simpan file asli selama sesi edit agar user bisa atur ulang posisi dari foto utuh
  const lastOriginalFileRef = useRef<File | null>(null);
  const draftBlobUrlRef = useRef<string | null>(null);

  const [isPositioning, setIsPositioning] = useState(false);
  const [draftSrc, setDraftSrc] = useState<string | null>(null);
  const [draftFile, setDraftFile] = useState<File | null>(null);
  const [naturalSize, setNaturalSize] = useState<{
    w: number;
    h: number;
  } | null>(null);
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({
    w: 0,
    h: 0,
  });

  // Default "original" agar foto potret TIDAK pernah dipaksa jadi landscape!
  const [ratioId, setRatioId] = useState<FrameRatioId>("original");
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0); // -1 (kiri) .. 0 (tengah) .. 1 (kanan)
  const [panY, setPanY] = useState(0); // -1 (atas) .. 0 (tengah) .. 1 (bawah)
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Pick<
    WebpConversionResult,
    "originalSize" | "convertedSize" | "savedPercent" | "width" | "height"
  > | null>(null);

  useEffect(() => {
    return () => {
      if (draftBlobUrlRef.current) {
        URL.revokeObjectURL(draftBlobUrlRef.current);
      }
    };
  }, []);

  // Hitung rasio frame aktif berdasarkan pilihan user (atau rasio asli foto)
  const naturalAspect =
    naturalSize && naturalSize.h > 0 ? naturalSize.w / naturalSize.h : 16 / 9;

  const selectedRatioObj = FRAME_RATIO_OPTIONS.find((r) => r.id === ratioId);
  const activeFrameAspect = selectedRatioObj?.ratio ?? naturalAspect;

  // Ukur ukuran piksel nyata frame agar gambar TIDAK PERNAH penyet / terdistorsi!
  useEffect(() => {
    if (!isPositioning) return;
    const el = frameRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ w: rect.width, h: rect.height });
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isPositioning, activeFrameAspect, draftSrc]);

  const clearDraftBlob = () => {
    if (draftBlobUrlRef.current) {
      URL.revokeObjectURL(draftBlobUrlRef.current);
      draftBlobUrlRef.current = null;
    }
  };

  const openPositionerWithFile = (file: File) => {
    clearDraftBlob();
    const objectUrl = URL.createObjectURL(file);
    draftBlobUrlRef.current = objectUrl;
    lastOriginalFileRef.current = file;
    setDraftFile(file);
    setDraftSrc(objectUrl);
    setNaturalSize(null);
    setRatioId("original");
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setError(null);
    setIsPositioning(true);
  };

  const openPositionerFromExisting = () => {
    if (lastOriginalFileRef.current) {
      openPositionerWithFile(lastOriginalFileRef.current);
      return;
    }
    if (!value) return;
    clearDraftBlob();
    setDraftFile(null);
    setDraftSrc(stripImagePositionFragment(value));
    setNaturalSize(null);
    setRatioId("original");
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setError(null);
    setIsPositioning(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (inputRef.current) inputRef.current.value = "";
    openPositionerWithFile(file);
  };

  // Hitung dimensi & posisi piksel eksak dengan mempertahankan rasio asli 100% (ANTI PENYET!)
  const hasMeasurements =
    Boolean(naturalSize) &&
    naturalSize!.w > 0 &&
    naturalSize!.h > 0 &&
    frameSize.w > 0 &&
    frameSize.h > 0;

  const baseScale = hasMeasurements
    ? Math.max(frameSize.w / naturalSize!.w, frameSize.h / naturalSize!.h)
    : 1;

  const drawW = hasMeasurements ? naturalSize!.w * baseScale * zoom : 0;
  const drawH = hasMeasurements ? naturalSize!.h * baseScale * zoom : 0;

  const maxPanPxX = hasMeasurements ? Math.max(0, (drawW - frameSize.w) / 2) : 0;
  const maxPanPxY = hasMeasurements ? Math.max(0, (drawH - frameSize.h) / 2) : 0;

  const leftPx = hasMeasurements
    ? (frameSize.w - drawW) / 2 - panX * maxPanPxX
    : 0;
  const topPx = hasMeasurements
    ? (frameSize.h - drawH) / 2 - panY * maxPanPxY
    : 0;

  const canPanY = maxPanPxY > 2;
  const canPanX = maxPanPxX > 2;

  // --- Pointer Drag Handlers (Mouse & Layar Sentuh HP) ---

  const handleFramePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragStartRef.current = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      startPanX: panX,
      startPanY: panY,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleFramePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.clientX;
    const dy = e.clientY - drag.clientY;

    const nextPanX =
      maxPanPxX > 0.5
        ? clamp(drag.startPanX - dx / maxPanPxX, -1, 1)
        : 0;
    const nextPanY =
      maxPanPxY > 0.5
        ? clamp(drag.startPanY - dy / maxPanPxY, -1, 1)
        : 0;

    setPanX(nextPanX);
    setPanY(nextPanY);
  };

  const handleFramePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current?.pointerId === e.pointerId) {
      dragStartRef.current = null;
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleConfirmPosition = async () => {
    if (!draftSrc) return;
    setIsProcessing(true);
    setError(null);

    const crop = {
      aspectRatio: activeFrameAspect,
      zoom,
      panX,
      panY,
    };

    try {
      const converted = draftFile
        ? await convertImageToWebp(draftFile, {
            maxWidth,
            quality: 0.82,
            crop,
          })
        : await convertImageUrlToWebp(draftSrc, {
            maxWidth,
            quality: 0.82,
            crop,
          });

      const uploadedUrl = await uploadWebpImage(
        converted.file,
        converted.dataUrl
      );

      setStats({
        originalSize: converted.originalSize,
        convertedSize: converted.convertedSize,
        savedPercent: converted.savedPercent,
        width: converted.width,
        height: converted.height,
      });
      onChange(uploadedUrl);
      setIsPositioning(false);
    } catch (err) {
      if (!draftFile && value) {
        onChange(withImagePositionFragment(value, panX, panY));
        setIsPositioning(false);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memproses posisi foto ke format WebP."
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelPositioning = () => {
    setIsPositioning(false);
    setError(null);
  };

  // Hitung style kotak frame agar potret tampil rapi proporsional (tidak kebesaran vertikal)
  const frameBoxStyle: React.CSSProperties =
    activeFrameAspect < 1
      ? {
          height: "280px",
          width: `${Math.round(280 * activeFrameAspect)}px`,
          maxWidth: "100%",
        }
      : {
          width: "100%",
          maxWidth: `${Math.round(280 * activeFrameAspect)}px`,
          aspectRatio: `${activeFrameAspect}`,
        };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label
          className="text-xs font-bold"
          style={{ color: "var(--text-secondary)" }}
        >
          {label}
        </label>
        <span
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
          style={{
            backgroundColor: "var(--accent-soft)",
            color: "var(--accent-color)",
          }}
        >
          <Sparkles className="h-3 w-3" />
          Auto Orientasi · .webp
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* ================= MODE 1: INTERACTIVE FRAME POSITIONER ================= */}
      {isPositioning && draftSrc ? (
        <div
          className="overflow-hidden rounded-2xl border shadow-sm"
          style={{
            borderColor: "var(--accent-border)",
            backgroundColor: "var(--bg-primary)",
          }}
        >
          {/* Studio Stage: Menampilkan frame Portrait / Square / Landscape secara proporsional */}
          <div className="flex items-center justify-center bg-slate-950/90 p-3">
            <div
              ref={frameRef}
              onPointerDown={handleFramePointerDown}
              onPointerMove={handleFramePointerMove}
              onPointerUp={handleFramePointerUp}
              className={`relative overflow-hidden rounded-xl bg-slate-900 shadow-lg ring-1 ring-white/25 select-none ${
                canPanX || canPanY
                  ? "cursor-grab active:cursor-grabbing"
                  : "cursor-default"
              }`}
              style={{ ...frameBoxStyle, touchAction: "none" }}
            >
              <img
                src={draftSrc}
                alt="Atur posisi foto di dalam frame"
                draggable={false}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  setNaturalSize({
                    w: img.naturalWidth || img.width,
                    h: img.naturalHeight || img.height,
                  });
                }}
                className={
                  hasMeasurements
                    ? "pointer-events-none absolute max-w-none select-none"
                    : "pointer-events-none h-full w-full object-cover select-none"
                }
                style={
                  hasMeasurements
                    ? {
                        width: `${drawW}px`,
                        height: `${drawH}px`,
                        left: `${leftPx}px`,
                        top: `${topPx}px`,
                      }
                    : undefined
                }
              />

              {/* Rule-of-Thirds Frame Grid Overlay */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
                  isDragging ? "opacity-100" : "opacity-40"
                }`}
              >
                <div className="absolute top-1/3 right-0 left-0 h-px bg-white/60" />
                <div className="absolute top-2/3 right-0 left-0 h-px bg-white/60" />
                <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/60" />
                <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/60" />

                {/* Corner Framing Brackets */}
                <span className="absolute top-2 left-2 h-3.5 w-3.5 rounded-tl-sm border-t-2 border-l-2 border-white/90" />
                <span className="absolute top-2 right-2 h-3.5 w-3.5 rounded-tr-sm border-t-2 border-r-2 border-white/90" />
                <span className="absolute bottom-2 left-2 h-3.5 w-3.5 rounded-bl-sm border-b-2 border-l-2 border-white/90" />
                <span className="absolute right-2 bottom-2 h-3.5 w-3.5 rounded-br-sm border-r-2 border-b-2 border-white/90" />
              </div>

              {/* Helpful Drag Hint Pill */}
              <div
                className={`pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm transition-opacity ${
                  isDragging ? "opacity-0" : "opacity-95"
                }`}
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Move className="h-3 w-3" />
                  {canPanX || canPanY
                    ? "Geser foto atur posisi"
                    : "Zoom untuk geser posisi"}
                </span>
              </div>
            </div>
          </div>

          {/* Controls: Frame Ratio Selector + Zoom Slider + Quick Position + Save */}
          <div
            className="space-y-3 p-3"
            style={{ backgroundColor: "var(--bg-elevated)" }}
          >
            {/* Frame Aspect Ratio Picker */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="text-[11px] font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Rasio Frame:
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {FRAME_RATIO_OPTIONS.map((opt) => {
                  const active = ratioId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setRatioId(opt.id);
                        setPanX(0);
                        setPanY(0);
                      }}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-color)"
                          : "var(--bg-surface)",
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

            {/* Zoom Row */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => clamp(Number((z - 0.15).toFixed(2)), 1, 3))
                }
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition hover:opacity-80"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-secondary)",
                  border: "1px solid var(--border-subtle)",
                }}
                title="Perkecil zoom"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>

              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[var(--accent-color)]"
                aria-label="Zoom foto"
              />

              <button
                type="button"
                onClick={() =>
                  setZoom((z) => clamp(Number((z + 0.15).toFixed(2)), 1, 3))
                }
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition hover:opacity-80"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-secondary)",
                  border: "1px solid var(--border-subtle)",
                }}
                title="Perbesar zoom"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>

              <span
                className="w-10 text-right text-[11px] font-bold tabular-nums"
                style={{ color: "var(--accent-color)" }}
              >
                {Math.round(zoom * 100)}%
              </span>
            </div>

            {/* Quick Position Presets + Save / Cancel */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {canPanY && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPanY(-1)}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition"
                      style={{
                        backgroundColor:
                          panY <= -0.85
                            ? "var(--accent-soft)"
                            : "var(--bg-surface)",
                        color:
                          panY <= -0.85
                            ? "var(--accent-color)"
                            : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      Atas
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPanX(0);
                        setPanY(0);
                      }}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition"
                      style={{
                        backgroundColor:
                          Math.abs(panX) < 0.1 && Math.abs(panY) < 0.1
                            ? "var(--accent-soft)"
                            : "var(--bg-surface)",
                        color:
                          Math.abs(panX) < 0.1 && Math.abs(panY) < 0.1
                            ? "var(--accent-color)"
                            : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      Tengah
                    </button>
                    <button
                      type="button"
                      onClick={() => setPanY(1)}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition"
                      style={{
                        backgroundColor:
                          panY >= 0.85
                            ? "var(--accent-soft)"
                            : "var(--bg-surface)",
                        color:
                          panY >= 0.85
                            ? "var(--accent-color)"
                            : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      Bawah
                    </button>
                  </>
                )}

                {!canPanY && canPanX && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPanX(-1)}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition"
                      style={{
                        backgroundColor:
                          panX <= -0.85
                            ? "var(--accent-soft)"
                            : "var(--bg-surface)",
                        color:
                          panX <= -0.85
                            ? "var(--accent-color)"
                            : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      Kiri
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPanX(0);
                        setPanY(0);
                      }}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition"
                      style={{
                        backgroundColor:
                          Math.abs(panX) < 0.1
                            ? "var(--accent-soft)"
                            : "var(--bg-surface)",
                        color:
                          Math.abs(panX) < 0.1
                            ? "var(--accent-color)"
                            : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      Tengah
                    </button>
                    <button
                      type="button"
                      onClick={() => setPanX(1)}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition"
                      style={{
                        backgroundColor:
                          panX >= 0.85
                            ? "var(--accent-soft)"
                            : "var(--bg-surface)",
                        color:
                          panX >= 0.85
                            ? "var(--accent-color)"
                            : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      Kanan
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setRatioId("original");
                    setZoom(1);
                    setPanX(0);
                    setPanY(0);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition hover:opacity-80"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--text-muted)",
                    border: "1px solid var(--border-subtle)",
                  }}
                  title="Reset rasio, zoom & posisi"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleCancelPositioning}
                  className="cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--text-secondary)",
                  }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => void handleConfirmPosition()}
                  className="accent-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-bold shadow-sm disabled:opacity-60"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Simpan Posisi</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : value ? (
        /* ================= MODE 2: UPLOADED PREVIEW (NATURAL ASPECT, ANTI PENYET) ================= */
        <div
          className="overflow-hidden rounded-2xl border"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-primary)",
          }}
        >
          <div className="relative flex max-h-72 w-full items-center justify-center overflow-hidden bg-black/5">
            <img
              src={value}
              alt="Pratinjau Vision Board WebP"
              className="max-h-72 w-auto max-w-full object-contain"
              style={{ objectPosition: getImageObjectPosition(value) }}
            />
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={openPositionerFromExisting}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-black/65 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-black/80"
                title="Geser & zoom ulang posisi foto di dalam frame"
              >
                <Move className="h-3 w-3" />
                <span>Atur Posisi</span>
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="cursor-pointer rounded-xl bg-black/65 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-black/80"
              >
                Ganti
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setStats(null);
                  lastOriginalFileRef.current = null;
                }}
                className="cursor-pointer rounded-xl bg-rose-600/85 p-1.5 text-white backdrop-blur-sm transition hover:bg-rose-600"
                title="Hapus gambar"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {stats && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]"
              style={{
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-secondary)",
              }}
            >
              <span>
                WebP ({stats.width}×{stats.height}):{" "}
                {stats.originalSize > 0 ? (
                  <>
                    <strong>{formatFileSize(stats.originalSize)}</strong> →{" "}
                  </>
                ) : null}
                <strong style={{ color: "var(--accent-color)" }}>
                  {formatFileSize(stats.convertedSize)}
                </strong>
              </span>
              {stats.savedPercent > 0 && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                  Hemat {stats.savedPercent}%
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ================= MODE 3: EMPTY DROPZONE ================= */
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => inputRef.current?.click()}
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition hover:opacity-90 disabled:cursor-wait"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--bg-primary)",
          }}
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent-color)",
            }}
          >
            <ImagePlus className="h-5 w-5" />
          </div>
          <div>
            <p
              className="text-xs font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              {emptyTitle}
            </p>
            <p
              className="mt-0.5 text-[11px]"
              style={{ color: "var(--text-muted)" }}
            >
              {emptySubtitle}
            </p>
          </div>
        </button>
      )}

      {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
}
