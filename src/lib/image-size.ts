export const RECEIPT_MAX_WIDTH = 1200;
export const RECEIPT_QUALITY = 0.8;
// iOS Safari refuses canvases above ~16.7 MP; Chromium caps each side at 32767 px.
export const MAX_CANVAS_PIXELS = 16_000_000;
export const MAX_CANVAS_SIDE = 32_000;

export interface TargetSize {
  width: number;
  height: number;
  /** True when a very long screenshot had to shrink further to fit browser canvas limits. */
  limitedByCanvas: boolean;
}

/**
 * Width-only resize: only the width is capped, the height follows the aspect ratio, so a
 * 1080×7000 GoFood screenshot keeps every line of text. Images are never upscaled.
 */
export function widthOnlyTargetSize(
  width: number,
  height: number,
  maxWidth: number = RECEIPT_MAX_WIDTH
): TargetSize {
  const scale = Math.min(1, maxWidth / width);
  let targetWidth = Math.round(width * scale);
  let targetHeight = Math.round(height * scale);
  let limitedByCanvas = false;

  const canvasScale = Math.min(
    1,
    Math.sqrt(MAX_CANVAS_PIXELS / (targetWidth * targetHeight)),
    MAX_CANVAS_SIDE / targetHeight
  );
  if (canvasScale < 1) {
    targetWidth = Math.floor(targetWidth * canvasScale);
    targetHeight = Math.floor(targetHeight * canvasScale);
    limitedByCanvas = true;
  }

  return { width: targetWidth, height: targetHeight, limitedByCanvas };
}
