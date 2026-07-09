import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeOpenGraphImage,
  detectOpenGraphImageFileSupport,
  formatOpenGraphImageAspectRatio,
  getOpenGraphImageAcceptValue,
  getOpenGraphImageFileSizeStatusLabel,
  getOpenGraphImageFormatLabel,
  getOpenGraphImageMetaSnippet,
  getOpenGraphImageStatusLabel,
  getOpenGraphImageRepairRecommendations,
  openGraphImageTargets,
  openGraphImageToolSlug,
} from "./open-graph-image";

describe("open graph image helpers", () => {
  it("defines the tool slug and Open Graph targets", () => {
    assert.equal(openGraphImageToolSlug, "open-graph-image-checker");
    assert.ok(openGraphImageTargets.length >= 5);
    assert.ok(
      openGraphImageTargets.some((target) => target.id === "universal-og")
    );
    assert.ok(
      openGraphImageTargets.some((target) => target.id === "x-summary-large")
    );
  });

  it("builds an accept value for supported image files", () => {
    const acceptValue = getOpenGraphImageAcceptValue();

    assert.match(acceptValue, /\.jpg/);
    assert.match(acceptValue, /image\/jpeg/);
    assert.match(acceptValue, /\.png/);
    assert.match(acceptValue, /image\/png/);
    assert.match(acceptValue, /\.webp/);
  });

  it("detects format compatibility by extension or MIME type", () => {
    assert.equal(
      detectOpenGraphImageFileSupport({
        name: "preview.JPG",
        type: "",
      })?.compatibility,
      "recommended"
    );
    assert.equal(
      detectOpenGraphImageFileSupport({
        name: "preview",
        type: "image/webp",
      })?.compatibility,
      "mixed"
    );
    assert.equal(
      detectOpenGraphImageFileSupport({
        name: "preview.avif",
        type: "",
      })?.compatibility,
      "not-recommended"
    );
  });

  it("marks a 1200 x 630 image as an exact universal OG match", () => {
    const analysis = analyzeOpenGraphImage({
      fileName: "og-image.jpg",
      fileSize: 240 * 1024,
      fileType: "image/jpeg",
      height: 630,
      width: 1200,
    });

    assert.equal(analysis.bestFit.target.id, "universal-og");
    assert.equal(analysis.bestFit.status, "exact");
    assert.equal(
      getOpenGraphImageStatusLabel(analysis.bestFit.status),
      "Exact"
    );
    assert.equal(analysis.fileSizeStatus, "ideal");
    assert.equal(
      getOpenGraphImageFileSizeStatusLabel(analysis.fileSizeStatus),
      "Ideal"
    );
    assert.deepEqual(getOpenGraphImageRepairRecommendations(analysis), []);
  });

  it("marks a larger same-aspect image as ready", () => {
    const analysis = analyzeOpenGraphImage({
      fileName: "og-image.png",
      fileSize: 900 * 1024,
      fileType: "image/png",
      height: 1260,
      width: 2400,
    });

    assert.equal(analysis.bestFit.target.id, "universal-og");
    assert.equal(analysis.bestFit.status, "ready");
    assert.equal(analysis.fileSizeStatus, "good");
    assert.deepEqual(
      getOpenGraphImageRepairRecommendations(analysis).map(
        (recommendation) => recommendation.slug
      ),
      ["resize-image-by-pixels"]
    );
  });

  it("marks a minimum-size image separately from a full-size export", () => {
    const analysis = analyzeOpenGraphImage({
      fileName: "minimum.jpg",
      fileSize: 120 * 1024,
      fileType: "image/jpeg",
      height: 315,
      width: 600,
    });

    assert.equal(analysis.bestFit.target.id, "universal-og");
    assert.equal(analysis.bestFit.status, "minimum");
  });

  it("flags risky format and file size combinations", () => {
    const analysis = analyzeOpenGraphImage({
      fileName: "huge.avif",
      fileSize: 9 * 1024 * 1024,
      fileType: "image/avif",
      height: 630,
      width: 1200,
    });

    assert.equal(analysis.formatStatus, "not-recommended");
    assert.equal(
      getOpenGraphImageFormatLabel(analysis.formatStatus),
      "Not recommended"
    );
    assert.equal(analysis.fileSizeStatus, "too-large");
    assert.deepEqual(
      getOpenGraphImageRepairRecommendations(analysis).map(
        (recommendation) => recommendation.slug
      ),
      ["avif-to-jpg-converter", "jpeg-quality-slider-compressor"]
    );
  });

  it("recommends crop, padding, and resize tools for wrong Open Graph ratios", () => {
    const analysis = analyzeOpenGraphImage({
      fileName: "portrait.jpg",
      fileSize: 240 * 1024,
      fileType: "image/jpeg",
      height: 1200,
      width: 900,
    });

    assert.equal(analysis.bestFit.status, "wrong-aspect");
    assert.deepEqual(
      getOpenGraphImageRepairRecommendations(analysis).map(
        (recommendation) => recommendation.slug
      ),
      [
        "crop-image-by-pixels",
        "add-padding-to-image",
        "resize-image-by-pixels",
      ]
    );
  });

  it("generates a practical meta tag snippet", () => {
    const analysis = analyzeOpenGraphImage({
      fileName: "og-image.png",
      fileSize: 240 * 1024,
      fileType: "image/png",
      height: 630,
      width: 1200,
    });
    const snippet = getOpenGraphImageMetaSnippet(analysis);

    assert.match(snippet, /og:image/);
    assert.match(snippet, /og:image:width" content="1200/);
    assert.match(snippet, /og:image:height" content="630/);
    assert.match(snippet, /twitter:card/);
  });

  it("formats common link-preview aspect ratios", () => {
    assert.equal(formatOpenGraphImageAspectRatio(1200, 630), "1.9:1");
    assert.equal(formatOpenGraphImageAspectRatio(1200, 600), "2:1");
    assert.equal(formatOpenGraphImageAspectRatio(1200, 627), "1.91:1");
  });
});
