import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildImageAspectRatioCopyText,
  createImageAspectRatioResult,
  detectImageAspectRatioFileSupport,
  findCommonAspectRatioMatch,
  formatCommonAspectRatioMatch,
  formatImageAspectDecimalRatio,
  getImageAspectRatioOrientation,
  reduceImageAspectRatio,
  validateManualImageDimensions,
} from "./image-aspect-ratio-calculator";

function fileLike(name: string, type: string, size = 1024) {
  return { name, size, type } as File;
}

describe("image aspect ratio calculator helpers", () => {
  it("reduces width and height pairs to simple ratios", () => {
    assert.equal(reduceImageAspectRatio(1920, 1080), "16:9");
    assert.equal(reduceImageAspectRatio(4032, 3024), "4:3");
    assert.equal(reduceImageAspectRatio(1200, 630), "40:21");
    assert.equal(reduceImageAspectRatio(1080, 1920), "9:16");
    assert.equal(reduceImageAspectRatio(1000, 882), "500:441");
    assert.equal(reduceImageAspectRatio(999, 1000), "999:1000");
  });

  it("formats decimal ratios without noisy trailing zeros", () => {
    assert.equal(formatImageAspectDecimalRatio(1920, 1080), "1.7778:1");
    assert.equal(formatImageAspectDecimalRatio(1200, 800), "1.5:1");
    assert.equal(formatImageAspectDecimalRatio(1000, 1000), "1:1");
  });

  it("labels orientation", () => {
    assert.equal(getImageAspectRatioOrientation(1920, 1080), "Landscape");
    assert.equal(getImageAspectRatioOrientation(1080, 1920), "Portrait");
    assert.equal(getImageAspectRatioOrientation(1200, 1200), "Square");
  });

  it("matches exact and near common ratios", () => {
    assert.deepEqual(findCommonAspectRatioMatch(1920, 1080), {
      differencePercent: 0,
      isExact: true,
      label: "16:9 widescreen",
      ratio: "16:9",
    });

    const nearOpenGraph = findCommonAspectRatioMatch(1200, 630);
    assert.ok(nearOpenGraph);
    assert.equal(nearOpenGraph.isExact, false);
    assert.equal(nearOpenGraph.ratio, "1.91:1");
    assert.equal(nearOpenGraph.label, "1.91:1 Open Graph");

    assert.equal(findCommonAspectRatioMatch(1000, 882), null);
    assert.equal(
      formatCommonAspectRatioMatch(findCommonAspectRatioMatch(999, 1000)),
      "Near 1:1 square (0.10% difference)"
    );
  });

  it("detects supported and unsupported image files", () => {
    assert.equal(
      detectImageAspectRatioFileSupport(fileLike("photo.png", "image/png"))
        .isSupported,
      true
    );
    assert.equal(
      detectImageAspectRatioFileSupport(fileLike("photo.jpeg", "")).matchedBy,
      "extension"
    );
    assert.equal(
      detectImageAspectRatioFileSupport(fileLike("notes.txt", "text/plain"))
        .isSupported,
      false
    );
    assert.equal(
      detectImageAspectRatioFileSupport(fileLike("empty.webp", "image/webp", 0))
        .isSupported,
      false
    );
  });

  it("validates manual dimensions", () => {
    assert.deepEqual(validateManualImageDimensions("1920", "1080"), {
      height: 1080,
      ok: true,
      width: 1920,
    });
    assert.deepEqual(validateManualImageDimensions("", "1080"), {
      error: "Enter both width and height.",
      ok: false,
    });
    assert.deepEqual(validateManualImageDimensions("1920.5", "1080"), {
      error: "Width and height must be whole pixels.",
      ok: false,
    });
    assert.deepEqual(validateManualImageDimensions("0", "1080"), {
      error: "Width and height must be greater than zero.",
      ok: false,
    });
  });

  it("builds result facts and copy text from visible labels", () => {
    const result = createImageAspectRatioResult({
      height: 1080,
      sourceLabel: "hero.jpg",
      width: 1920,
    });

    assert.ok(result);
    assert.equal(result.ratio, "16:9");
    assert.equal(result.decimalRatio, "1.7778:1");
    assert.equal(result.orientation, "Landscape");
    assert.equal(result.commonMatchLabel, "Exact 16:9 widescreen");
    assert.equal(
      buildImageAspectRatioCopyText(result),
      [
        "Aspect ratio: 16:9",
        "Width: 1,920 px",
        "Height: 1,080 px",
        "Decimal ratio: 1.7778:1",
        "Orientation: Landscape",
        "Common ratio match: Exact 16:9 widescreen",
        "Source: hero.jpg",
      ].join("\n")
    );
  });
});
