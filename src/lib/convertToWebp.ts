/**
 * Client-side Image Optimization Pipeline (DESIGN.md Section 4):
 * - Merender gambar (.jpg, .jpeg, .png, .webp, dll.) ke elemen <canvas> off-screen
 * - Resize proporsional jika width > 1200px
 * - Ekspor ke format image/webp (kualitas 80%) guna menekan ukuran file 60-80%
 */

export interface WebpConversionResult {
  file: File;
  dataUrl: string;
  originalSize: number;
  convertedSize: number;
  savedPercent: number;
  width: number;
  height: number;
}

export async function convertImageToWebp(
  inputFile: File,
  options?: { maxWidth?: number; quality?: number }
): Promise<WebpConversionResult> {
  const maxWidth = options?.maxWidth ?? 1200;
  const quality = options?.quality ?? 0.8;

  const objectUrl = URL.createObjectURL(inputFile);

  try {
    const img = await loadImage(objectUrl);

    let targetWidth = img.naturalWidth || img.width;
    let targetHeight = img.naturalHeight || img.height;

    if (targetWidth > maxWidth) {
      const ratio = maxWidth / targetWidth;
      targetWidth = maxWidth;
      targetHeight = Math.round(targetHeight * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context tidak tersedia di browser ini.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error("Gagal mengonversi gambar ke format WebP."));
          }
        },
        "image/webp",
        quality
      );
    });

    const baseName = inputFile.name.replace(/\.[^.]+$/, "");
    const webpFile = new File([blob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });

    const dataUrl = await blobToDataUrl(blob);
    const originalSize = inputFile.size;
    const convertedSize = blob.size;
    const savedPercent =
      originalSize > 0
        ? Math.max(0, Math.round(((originalSize - convertedSize) / originalSize) * 100))
        : 0;

    return {
      file: webpFile,
      dataUrl,
      originalSize,
      convertedSize,
      savedPercent,
      width: targetWidth,
      height: targetHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("Format gambar tidak didukung oleh browser."));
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
