/**
 * Client-side Image Optimization & Frame Cropping Pipeline (DESIGN.md Section 4):
 * - Merender gambar (.jpg, .jpeg, .png, .webp, dll.) ke elemen <canvas> off-screen
 * - Mendukung crop & positioning presisi berdasarkan frame (zoom + panX/panY)
 * - Resize proporsional (max width 1200px)
 * - Ekspor ke format image/webp (kualitas 80%) guna menekan ukuran file 60-80%
 */

export interface ImageFrameCrop {
  aspectRatio: number; // mis. 16 / 9
  zoom: number; // 1..3
  panX: number; // -1 (kiri) .. 0 (tengah) .. 1 (kanan)
  panY: number; // -1 (atas) .. 0 (tengah) .. 1 (bawah)
}

export interface WebpConversionResult {
  file: File;
  dataUrl: string;
  originalSize: number;
  convertedSize: number;
  savedPercent: number;
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function renderToWebpFromImage(
  img: HTMLImageElement,
  fileNameBase: string,
  originalSize: number,
  options?: { maxWidth?: number; quality?: number; crop?: ImageFrameCrop }
): Promise<WebpConversionResult> {
  const maxWidth = options?.maxWidth ?? 1200;
  const quality = options?.quality ?? 0.82;
  const crop = options?.crop;

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  let targetWidth = iw;
  let targetHeight = ih;

  if (crop && iw > 0 && ih > 0) {
    const frameAspect = crop.aspectRatio;
    const imgAspect = iw / ih;
    const zoom = clamp(crop.zoom, 1, 3.5);
    const panX = clamp(crop.panX, -1, 1);
    const panY = clamp(crop.panY, -1, 1);

    let baseVisW = iw;
    let baseVisH = ih;

    if (imgAspect > frameAspect) {
      baseVisH = ih;
      baseVisW = ih * frameAspect;
    } else {
      baseVisW = iw;
      baseVisH = iw / frameAspect;
    }

    sw = baseVisW / zoom;
    sh = baseVisH / zoom;

    const maxSrcPanX = Math.max(0, (iw - sw) / 2);
    const maxSrcPanY = Math.max(0, (ih - sh) / 2);

    sx = (iw - sw) / 2 + panX * maxSrcPanX;
    sy = (ih - sh) / 2 + panY * maxSrcPanY;

    const longestSide = Math.min(maxWidth, Math.max(sw, sh));
    if (frameAspect >= 1) {
      targetWidth = Math.max(1, Math.round(longestSide));
      targetHeight = Math.max(1, Math.round(targetWidth / frameAspect));
    } else {
      targetHeight = Math.max(1, Math.round(longestSide));
      targetWidth = Math.max(1, Math.round(targetHeight * frameAspect));
    }
  } else if (Math.max(targetWidth, targetHeight) > maxWidth) {
    const ratio = maxWidth / Math.max(targetWidth, targetHeight);
    targetWidth = Math.max(1, Math.round(targetWidth * ratio));
    targetHeight = Math.max(1, Math.round(targetHeight * ratio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return Promise.reject(
      new Error("Canvas 2D context tidak tersedia di browser ini.")
    );
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

  return new Promise<WebpConversionResult>((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error("Gagal mengonversi gambar ke format WebP."));
          return;
        }
        try {
          const webpFile = new File([blob], `${fileNameBase}.webp`, {
            type: "image/webp",
            lastModified: Date.now(),
          });
          const dataUrl = await blobToDataUrl(blob);
          const convertedSize = blob.size;
          const savedPercent =
            originalSize > 0
              ? Math.max(
                  0,
                  Math.round(((originalSize - convertedSize) / originalSize) * 100)
                )
              : 0;

          resolve({
            file: webpFile,
            dataUrl,
            originalSize,
            convertedSize,
            savedPercent,
            width: targetWidth,
            height: targetHeight,
          });
        } catch (err) {
          reject(err);
        }
      },
      "image/webp",
      quality
    );
  });
}

export async function convertImageToWebp(
  inputFile: File,
  options?: { maxWidth?: number; quality?: number; crop?: ImageFrameCrop }
): Promise<WebpConversionResult> {
  const objectUrl = URL.createObjectURL(inputFile);

  try {
    const img = await loadImage(objectUrl, false);
    const baseName = inputFile.name.replace(/\.[^.]+$/, "") || "vision";
    return await renderToWebpFromImage(img, baseName, inputFile.size, options);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function convertImageUrlToWebp(
  imageUrl: string,
  options?: { maxWidth?: number; quality?: number; crop?: ImageFrameCrop }
): Promise<WebpConversionResult> {
  const cleanUrl = stripImagePositionFragment(imageUrl);
  const isDataOrBlob =
    cleanUrl.startsWith("data:") || cleanUrl.startsWith("blob:");
  const img = await loadImage(cleanUrl, !isDataOrBlob);
  return renderToWebpFromImage(img, "vision-framed", 0, options);
}

function loadImage(src: string, useCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("Format gambar tidak didukung atau gagal dimuat."));
    img.src = src;
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal membaca data gambar WebP."));
      }
    };
    reader.onerror = () => reject(new Error("Gagal membaca blob WebP."));
    reader.readAsDataURL(blob);
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Fallback posisi object-position jika URL eksternal tidak mendukung CORS canvas crop.
 */
export function stripImagePositionFragment(url: string): string {
  return url.replace(/#pos=\d+,\d+$/, "");
}

export function withImagePositionFragment(
  url: string,
  panX: number,
  panY: number
): string {
  const base = stripImagePositionFragment(url);
  const xPct = Math.round(((clamp(panX, -1, 1) + 1) / 2) * 100);
  const yPct = Math.round(((clamp(panY, -1, 1) + 1) / 2) * 100);
  return `${base}#pos=${xPct},${yPct}`;
}

export function getImageObjectPosition(url?: string | null): string {
  if (!url) return "50% 50%";
  const match = url.match(/#pos=(\d+),(\d+)$/);
  if (!match) return "50% 50%";
  const x = clamp(Number(match[1]), 0, 100);
  const y = clamp(Number(match[2]), 0, 100);
  return `${x}% ${y}%`;
}
