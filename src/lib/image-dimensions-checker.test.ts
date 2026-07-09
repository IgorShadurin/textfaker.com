import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildImageDimensionsCopyText,
  calculateMegapixels,
  createImageDimensionsFacts,
  detectImageDimensionsFileSupport,
  formatImageDimensions,
  formatMegapixels,
  getImageDimensionsRepairRecommendations,
  getImageFileExtension,
  getImageOrientationLabel,
  reduceAspectRatio,
} from "./image-dimensions-checker";

function fileLike(name: string, type: string, size = 1024) {
  return { name, size, type } as File;
}

describe("image dimensions checker helpers", () => {
  it("detects supported MIME types", () => {
    const support = detectImageDimensionsFileSupport(
      fileLike("photo.bin", "image/png")
    );

    assert.equal(support.isSupported, true);
    assert.equal(support.matchedBy, "mime");
    assert.equal(support.extension, ".bin");
  });

  it("detects supported extensions when MIME type is missing", () => {
    const support = detectImageDimensionsFileSupport(
      fileLike("cover.JPEG", "")
    );

    assert.equal(support.isSupported, true);
    assert.equal(support.matchedBy, "extension");
    assert.equal(getImageFileExtension("cover.JPEG"), ".jpeg");
  });

  it("rejects unsupported and empty files before success", () => {
    assert.equal(
      detectImageDimensionsFileSupport(fileLike("notes.txt", "text/plain"))
        .isSupported,
      false
    );
    assert.equal(
      detectImageDimensionsFileSupport(fileLike("empty.png", "image/png", 0))
        .isSupported,
      false
    );
    assert.equal(createImageDimensionsFacts({
      fileName: "empty.png",
      fileSize: 0,
      fileType: "image/png",
      height: 0,
      width: 0,
    }), null);
  });

  it("formats dimensions with pixel labels", () => {
    assert.equal(formatImageDimensions(1920, 1080), "1,920 x 1,080 px");
    assert.equal(formatImageDimensions(0, 1080), "Unknown dimensions");
  });

  it("reduces aspect ratios", () => {
    assert.equal(reduceAspectRatio(1920, 1080), "16:9");
    assert.equal(reduceAspectRatio(3000, 2000), "3:2");
    assert.equal(reduceAspectRatio(1024, 1024), "1:1");
  });

  it("calculates and formats megapixels", () => {
    assert.equal(calculateMegapixels(1920, 1080), 2.0736);
    assert.equal(formatMegapixels(1920, 1080), "2.07 MP");
    assert.equal(formatMegapixels(6000, 4000), "24.0 MP");
  });

  it("labels orientation from decoded dimensions", () => {
    assert.equal(getImageOrientationLabel(1920, 1080), "Landscape");
    assert.equal(getImageOrientationLabel(1080, 1920), "Portrait");
    assert.equal(getImageOrientationLabel(1200, 1200), "Square");
    assert.equal(getImageOrientationLabel(0, 1200), "Unknown");
  });

  it("builds copy text with every visible result label", () => {
    const facts = createImageDimensionsFacts({
      fileName: "hero.jpg",
      fileSize: 862208,
      fileType: "image/jpeg",
      height: 1080,
      width: 1920,
    });

    assert.ok(facts);
    assert.equal(
      buildImageDimensionsCopyText(facts),
      [
        "File: hero.jpg",
        "Dimensions: 1,920 x 1,080 px",
        "Width: 1,920 px",
        "Height: 1,080 px",
        "Aspect ratio: 16:9",
        "Decimal ratio: 1.778:1",
        "Megapixels: 2.07 MP",
        "Orientation: Landscape",
        "Total pixels: 2,073,600",
        "MIME type: image/jpeg",
        "Extension: .jpg",
        "File size: 842 KB",
      ].join("\n")
    );
  });

  it("recommends local tools that can change image dimensions", () => {
    const facts = createImageDimensionsFacts({
      fileName: "hero.jpg",
      fileSize: 862208,
      fileType: "image/jpeg",
      height: 1080,
      width: 1920,
    });

    assert.ok(facts);
    assert.deepEqual(
      getImageDimensionsRepairRecommendations(facts).map(
        (recommendation) => recommendation.slug
      ),
      [
        "resize-image-by-pixels",
        "crop-image-by-pixels",
        "add-padding-to-image",
      ]
    );
  });
});
