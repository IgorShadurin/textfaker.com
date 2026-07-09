import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  comparePixelImageDimensions,
  comparePixelImages,
  createPixelDiffDownloadName,
  detectPixelDiffFileSupport,
  formatPixelDiffPercent,
  normalizePixelTolerance,
} from "./pixel-by-pixel-image-diff";

describe("pixel-by-pixel image diff", () => {
  it("reports identical images with no differing pixels", () => {
    const pixels = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]);
    const result = comparePixelImages({
      baselinePixels: pixels,
      changedPixels: new Uint8ClampedArray(pixels),
      height: 1,
      tolerance: 0,
      width: 2,
    });

    assert.equal(result.totalPixels, 2);
    assert.equal(result.exactDifferentPixels, 0);
    assert.equal(result.toleranceDifferentPixels, 0);
    assert.equal(result.exactIdenticalPixels, 2);
    assert.equal(result.toleranceIdenticalPixels, 2);
    assert.equal(result.maxChannelDelta, 0);
    assert.equal(result.rmse, 0);
  });

  it("counts exact and tolerance-filtered pixel differences", () => {
    const result = comparePixelImages({
      baselinePixels: new Uint8ClampedArray([
        10, 10, 10, 255, 20, 20, 20, 255, 30, 30, 30, 255,
      ]),
      changedPixels: new Uint8ClampedArray([
        10, 10, 10, 255, 23, 20, 20, 255, 50, 30, 30, 255,
      ]),
      height: 1,
      tolerance: 5,
      width: 3,
    });

    assert.equal(result.exactDifferentPixels, 2);
    assert.equal(result.toleranceDifferentPixels, 1);
    assert.equal(result.exactDifferencePercent, 66.66666666666666);
    assert.equal(result.toleranceDifferencePercent, 33.33333333333333);
    assert.equal(result.maxChannelDelta, 20);
  });

  it("treats alpha-only differences as pixel changes", () => {
    const result = comparePixelImages({
      baselinePixels: new Uint8ClampedArray([100, 100, 100, 255]),
      changedPixels: new Uint8ClampedArray([100, 100, 100, 128]),
      height: 1,
      tolerance: 0,
      width: 1,
    });

    assert.equal(result.exactDifferentPixels, 1);
    assert.equal(result.toleranceDifferentPixels, 1);
    assert.equal(result.maxChannelDelta, 127);
  });

  it("compares dimensions before positional pixel work", () => {
    const result = comparePixelImageDimensions(
      { height: 100, width: 200 },
      { height: 90, width: 240 }
    );

    assert.equal(result.matches, false);
    assert.equal(result.widthDelta, 40);
    assert.equal(result.heightDelta, -10);
  });

  it("rejects pixel buffers that do not match dimensions", () => {
    assert.throws(
      () =>
        comparePixelImages({
          baselinePixels: new Uint8ClampedArray([1, 2, 3, 4]),
          changedPixels: new Uint8ClampedArray([1, 2, 3, 4]),
          height: 1,
          tolerance: 0,
          width: 2,
        }),
      /Pixel buffers/
    );
  });

  it("normalizes tolerance and formats percentages", () => {
    assert.equal(normalizePixelTolerance(-2), 0);
    assert.equal(normalizePixelTolerance(12.6), 13);
    assert.equal(normalizePixelTolerance(999), 255);
    assert.equal(formatPixelDiffPercent(0), "0%");
    assert.equal(formatPixelDiffPercent(0.004), "<0.01%");
    assert.equal(formatPixelDiffPercent(12.345), "12.35%");
  });

  it("detects supported files by extension or MIME type", () => {
    assert.ok(
      detectPixelDiffFileSupport(
        new File([""], "baseline.png", { type: "image/png" })
      )
    );
    assert.ok(
      detectPixelDiffFileSupport(
        new File([""], "baseline.unknown", { type: "image/webp" })
      )
    );
    assert.equal(
      detectPixelDiffFileSupport(
        new File([""], "baseline.txt", { type: "text/plain" })
      ),
      undefined
    );
  });

  it("builds a stable diff PNG output name", () => {
    assert.equal(
      createPixelDiffDownloadName("Base Image.png", "Changed Image.webp"),
      "base-image-vs-changed-image-pixel-diff.png"
    );
  });
});
