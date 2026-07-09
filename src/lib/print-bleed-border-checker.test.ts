import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPrintBleedCopyText,
  createPrintBleedJsonReport,
  createPrintBleedResult,
  defaultPrintBleedSettings,
  getPrintBleedPreset,
  isSupportedPrintBleedFile,
  measureLightBorderFromImageData,
} from "./print-bleed-border-checker";

function fileLike(name: string, type: string, size = 1024) {
  return { name, size, type } as File;
}

function makeImageData(width: number, height: number, borderPx: number) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const isBorder =
        x < borderPx ||
        y < borderPx ||
        x >= width - borderPx ||
        y >= height - borderPx;
      const value = isBorder ? 255 : 20;
      data[index] = value;
      data[index + 1] = value;
      data[index + 2] = value;
      data[index + 3] = 255;
    }
  }
  return { data, height, width } as ImageData;
}

describe("print bleed border checker helpers", () => {
  it("detects supported image files only", () => {
    assert.equal(
      isSupportedPrintBleedFile(fileLike("card.png", "image/png")),
      true
    );
    assert.equal(isSupportedPrintBleedFile(fileLike("card.JPEG", "")), true);
    assert.equal(
      isSupportedPrintBleedFile(fileLike("card.pdf", "application/pdf")),
      false
    );
    assert.equal(
      isSupportedPrintBleedFile(fileLike("empty.png", "image/png", 0)),
      false
    );
  });

  it("creates a passing business card bleed report", () => {
    const result = createPrintBleedResult({
      fileName: "business-card.png",
      fileSize: 250_000,
      fileType: "image/png",
      imageWidth: 1126,
      imageHeight: 676,
      settings: defaultPrintBleedSettings,
    });

    assert.ok(result);
    assert.equal(result.expectedFullBleedWidthPx, 1126);
    assert.equal(result.expectedFullBleedHeightPx, 676);
    assert.deepEqual(result.trimBox, {
      x: 38,
      y: 38,
      width: 1050,
      height: 600,
    });
    assert.deepEqual(result.safeZoneBox, {
      x: 76,
      y: 76,
      width: 974,
      height: 524,
    });
    assert.equal(result.overallStatus, "pass");
    assert.equal(result.copyText.includes("Status: Pass"), true);
  });

  it("flags missing bleed canvas and aspect mismatches", () => {
    const result = createPrintBleedResult({
      fileName: "too-small.jpg",
      fileSize: 125_000,
      fileType: "image/jpeg",
      imageWidth: 1050,
      imageHeight: 600,
      settings: defaultPrintBleedSettings,
    });

    assert.ok(result);
    assert.equal(result.overallStatus, "fail");
    assert.equal(
      result.issues.some((issue) => issue.code === "missing-bleed-canvas"),
      true
    );
    assert.equal(result.recommendedCanvasChangePx.width, 76);
    assert.equal(result.recommendedCanvasChangePx.height, 76);
  });

  it("supports metric preset conversion", () => {
    const a4 = getPrintBleedPreset("a4-flyer");
    assert.ok(a4);
    const result = createPrintBleedResult({
      fileName: "a4.png",
      fileSize: 300_000,
      fileType: "image/png",
      imageWidth: 2551,
      imageHeight: 3579,
      settings: { ...a4, dpi: 300, borderTolerance: 245 },
    });

    assert.ok(result);
    assert.equal(result.trimWidthPx, 2480);
    assert.equal(result.trimHeightPx, 3508);
    assert.equal(result.bleedPx, 35);
  });

  it("measures light edge border thickness", () => {
    const edge = measureLightBorderFromImageData(makeImageData(20, 16, 3), 245);

    assert.deepEqual(edge, { top: 3, right: 3, bottom: 3, left: 3 });
  });

  it("builds JSON and copy reports with labeled visible values", () => {
    const result = createPrintBleedResult({
      fileName: "proof.webp",
      fileSize: 10_240,
      fileType: "image/webp",
      imageWidth: 1126,
      imageHeight: 676,
      settings: defaultPrintBleedSettings,
    });

    assert.ok(result);
    assert.equal(
      buildPrintBleedCopyText(result).includes(
        "Expected full bleed canvas: 1,126 x 676 px"
      ),
      true
    );
    const report = JSON.parse(createPrintBleedJsonReport(result));
    assert.equal(report.status, "pass");
    assert.equal(report.boxesPx.trim.width, 1050);
  });
});
