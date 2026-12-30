"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, Sparkles, Trash2 } from "lucide-react";
import {
  convertImageToWebp,
  formatFileSize,
  type WebpConversionResult,
} from "@/lib/convertToWebp";
import { useLifeOs } from "@/context/LifeOsContext";

interface WebpImageUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
}

export function WebpImageUploader({
  value,
  onChange,
  label = "Lampiran Gambar / Vision Board (Auto WebP)",
}: WebpImageUploaderProps) {
  const { uploadWebpImage } = useLifeOs();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Pick<
    WebpConversionResult,
    "originalSize" | "convertedSize" | "savedPercent" | "width" | "height"
  > | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setError(null);

    try {
      const converted = await convertImageToWebp(file, {
        maxWidth: 1200,
        quality: 0.8,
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memproses gambar ke format WebP."
      );
    } finally {
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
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
          Max 1200px · .webp 80%
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      {value ? (
        <div
          className="overflow-hidden rounded-2xl border"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-primary)",
          }}
        >
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-black/5">
            <img
              src={value}
              alt="Pratinjau Vision Board WebP"
              className="h-full w-full object-cover"
            />
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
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
                <strong>{formatFileSize(stats.originalSize)}</strong> →{" "}
                <strong style={{ color: "var(--accent-color)" }}>
                  {formatFileSize(stats.convertedSize)}
                </strong>
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                Hemat {stats.savedPercent}%
              </span>
            </div>
          )}
        </div>
      ) : (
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
          {isProcessing ? (
            <>
              <Loader2
                className="h-6 w-6 animate-spin"
                style={{ color: "var(--accent-color)" }}
              />
              <span
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                Mengompresi otomatis ke WebP...
              </span>
            </>
          ) : (
            <>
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
                  Pilih Foto Vision Board / Bukti Progres
                </p>
                <p
                  className="mt-0.5 text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  JPG, PNG, HEIC otomatis dikonversi ke .webp di browser
                </p>
              </div>
            </>
          )}
        </button>
      )}

      {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
}
