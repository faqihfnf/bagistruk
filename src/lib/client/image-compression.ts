import { RECEIPT_MAX_WIDTH, RECEIPT_QUALITY, widthOnlyTargetSize } from "@/lib/image-size";

export class ImageProcessingError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ImageProcessingError";
  }
}

export interface CompressedImage {
  blob: Blob;
  contentType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
  limitedByCanvas: boolean;
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function decodeImage(file: Blob): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch (cause) {
      console.warn("createImageBitmap gagal, mencoba <img>.", cause);
    }
  }

  const url = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  try {
    await image.decode();
  } catch (cause) {
    URL.revokeObjectURL(url);
    throw new ImageProcessingError(
      "Gambar tidak bisa dibuka di browser ini. Coba simpan ulang sebagai JPG atau PNG.",
      { cause }
    );
  }
  return {
    source: image,
    width: image.naturalWidth,
    height: image.naturalHeight,
    release: () => URL.revokeObjectURL(url),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Caps only the width (default 1200 px) so long food-delivery screenshots stay legible.
 * Encodes WebP at 0.8, falling back to JPEG on browsers without WebP encoding (older Safari).
 */
export async function compressImageWidthOnly(
  file: Blob,
  { maxWidth = RECEIPT_MAX_WIDTH, quality = RECEIPT_QUALITY } = {}
): Promise<CompressedImage> {
  if (!file.type.startsWith("image/")) {
    throw new ImageProcessingError("File harus berupa gambar (JPG, PNG, atau WebP).");
  }

  const decoded = await decodeImage(file);
  try {
    const size = widthOnlyTargetSize(decoded.width, decoded.height, maxWidth);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new ImageProcessingError("Browser ini tidak bisa memproses gambar.");

    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(decoded.source, 0, 0, size.width, size.height);

    let blob = await canvasToBlob(canvas, "image/webp", quality);
    if (!blob || blob.type !== "image/webp") blob = await canvasToBlob(canvas, "image/jpeg", quality);
    if (!blob) {
      throw new ImageProcessingError("Gambar terlalu besar untuk diproses di HP ini. Coba potong screenshot-nya.");
    }

    return {
      blob,
      contentType: blob.type === "image/webp" ? "image/webp" : "image/jpeg",
      width: size.width,
      height: size.height,
      limitedByCanvas: size.limitedByCanvas,
    };
  } finally {
    decoded.release();
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () =>
      reject(new ImageProcessingError("Gagal membaca gambar hasil kompresi.", { cause: reader.error }));
    reader.readAsDataURL(blob);
  });
}
