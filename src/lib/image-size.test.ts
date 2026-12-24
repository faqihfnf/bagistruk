import { describe, expect, it } from "vitest";
import { widthOnlyTargetSize } from "./image-size";

describe("widthOnlyTargetSize", () => {
  it("keeps a long GoFood screenshot at full height when it is already narrow", () => {
    expect(widthOnlyTargetSize(1080, 7000)).toEqual({ width: 1080, height: 7000, limitedByCanvas: false });
  });

  it("caps only the width and scales the height proportionally", () => {
    expect(widthOnlyTargetSize(1440, 9000)).toEqual({ width: 1200, height: 7500, limitedByCanvas: false });
    expect(widthOnlyTargetSize(4000, 3000)).toEqual({ width: 1200, height: 900, limitedByCanvas: false });
  });

  it("never upscales small photos", () => {
    expect(widthOnlyTargetSize(640, 480)).toEqual({ width: 640, height: 480, limitedByCanvas: false });
  });

  it("shrinks extreme screenshots just enough to fit the iOS canvas limit", () => {
    const size = widthOnlyTargetSize(1200, 20_000);
    expect(size).toEqual({ width: 979, height: 16_329, limitedByCanvas: true });
    expect(size.width * size.height).toBeLessThanOrEqual(16_000_000);
  });
});
