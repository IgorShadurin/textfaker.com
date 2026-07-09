import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPhotoBorderCopyText,
  buildPhotoBorderFileName,
  createPhotoBorderLayout,
  formatPhotoBorderBytes,
} from "./photo-border-maker";

describe("photo border maker helpers", () => {
  it("adds asymmetric pixel borders to the output canvas", () => {
    const layout = createPhotoBorderLayout({
      borderColor: "#f8f8f8",
      borders: { top: 10, right: 20, bottom: 30, left: 40 },
      dpi: 300,
      outputMimeType: "image/png",
      sourceHeight: 80,
      sourceWidth: 100,
      unit: "px",
    });

    assert.equal(layout.outputWidth, 160);
    assert.equal(layout.outputHeight, 120);
    assert.deepEqual(layout.imageRectangle, {
      x: 40,
      y: 10,
      width: 100,
      height: 80,
    });
    assert.deepEqual(layout.borders, {
      top: 10,
      right: 20,
      bottom: 30,
      left: 40,
    });
    assert.equal(layout.status, "ready");
  });

  it("converts percent and print units to pixels", () => {
    const percentLayout = createPhotoBorderLayout({
      borderColor: "#ffffff",
      borders: { top: 10, right: 5, bottom: 2.5, left: 0 },
      dpi: 300,
      outputMimeType: "image/png",
      sourceHeight: 400,
      sourceWidth: 800,
      unit: "percent",
    });

    assert.deepEqual(percentLayout.borders, {
      top: 80,
      right: 40,
      bottom: 20,
      left: 0,
    });

    const inchLayout = createPhotoBorderLayout({
      borderColor: "#ffffff",
      borders: { top: 0.25, right: 0.5, bottom: 0.25, left: 0.5 },
      dpi: 200,
      outputMimeType: "image/jpeg",
      sourceHeight: 600,
      sourceWidth: 800,
      unit: "in",
    });

    assert.deepEqual(inchLayout.borders, {
      top: 50,
      right: 100,
      bottom: 50,
      left: 100,
    });
    assert.equal(inchLayout.outputMimeType, "image/jpeg");
    assert.ok(
      inchLayout.warnings.includes(
        "JPEG exports are flattened over the selected border color."
      )
    );
  });

  it("builds safe output filenames and labeled copy text", () => {
    assert.equal(
      buildPhotoBorderFileName("Family Print 01.JPG", "image/webp"),
      "family-print-01-border.webp"
    );
    assert.equal(formatPhotoBorderBytes(1536), "1.5 KB");

    const copyText = buildPhotoBorderCopyText({
      blobGenerated: true,
      borderColor: "#ffffff",
      borders: { top: 10, right: 20, bottom: 30, left: 40 },
      dpi: 300,
      fileName: "family-print-01-border.webp",
      imageRectangle: { x: 40, y: 10, width: 100, height: 80 },
      outputHeight: 120,
      outputMimeType: "image/webp",
      outputSize: 1536,
      outputWidth: 160,
      sourceHeight: 80,
      sourceWidth: 100,
      toolName: "Photo Border Maker",
      unit: "px",
      warnings: [],
    });

    assert.equal(
      copyText,
      [
        "Photo Border Maker result: ready",
        "File name: family-print-01-border.webp",
        "Output MIME type: image/webp",
        "Output size: 1.5 KB",
        "Source width: 100px",
        "Source height: 80px",
        "Canvas width: 160px",
        "Canvas height: 120px",
        "Border top: 10px",
        "Border right: 20px",
        "Border bottom: 30px",
        "Border left: 40px",
        "Border color: #ffffff",
        "Input unit: px",
        "DPI: 300",
        "Image rectangle: 40,10,100x80",
        "Blob generated: yes",
        "Validation: ready",
      ].join("\n")
    );
  });
});
