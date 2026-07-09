import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildScanBorderOutputName,
  createScanBorderJsonReport,
  createScanBorderResult,
  detectScanBorder,
  getScanBorderAcceptValue,
  isSupportedScanBorderFile,
} from "./scan-border-cropper";

function fileLike(name: string, type: string, size = 1024) {
  return { name, size, type } as File;
}

function makeBorderImageData(
  width: number,
  height: number,
  borderPx: number,
  border: [number, number, number],
  content: [number, number, number]
) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const isBorder =
        x < borderPx ||
        y < borderPx ||
        x >= width - borderPx ||
        y >= height - borderPx;
      const color = isBorder ? border : content;
      data[index] = color[0];
      data[index + 1] = color[1];
      data[index + 2] = color[2];
      data[index + 3] = 255;
    }
  }
  return { data, height, width } as ImageData;
}

function makeSolidImageData(
  width: number,
  height: number,
  color: [number, number, number]
) {
  return makeBorderImageData(width, height, width + height, color, color);
}

describe("scan border cropper helpers", () => {
  it("builds accept values and detects supported image files", () => {
    const accept = getScanBorderAcceptValue();
    assert.equal(accept.includes("image/png"), true);
    assert.equal(accept.includes(".avif"), true);
    assert.equal(isSupportedScanBorderFile(fileLike("scan.png", "")), true);
    assert.equal(isSupportedScanBorderFile(fileLike("scan.JPEG", "")), true);
    assert.equal(
      isSupportedScanBorderFile(fileLike("scan.pdf", "application/pdf")),
      false
    );
    assert.equal(
      isSupportedScanBorderFile(fileLike("empty.png", "image/png", 0)),
      false
    );
  });

  it("detects and crops a light scanner border", () => {
    const detection = detectScanBorder(
      makeBorderImageData(20, 16, 3, [255, 255, 255], [40, 60, 80]),
      {
        minimumContentPercent: 1,
        mode: "light",
        outputFormat: "png",
        paddingPx: 0,
        tolerance: 20,
      }
    );

    assert.equal(detection.status, "cropped");
    assert.equal(detection.detectedMode, "light");
    assert.deepEqual(detection.cropBox, {
      height: 10,
      width: 14,
      x: 3,
      y: 3,
    });
    assert.deepEqual(detection.borderEdges, {
      bottom: 3,
      left: 3,
      right: 3,
      top: 3,
    });
  });

  it("detects a dark scanner edge in auto mode", () => {
    const detection = detectScanBorder(
      makeBorderImageData(18, 14, 2, [0, 0, 0], [210, 180, 120]),
      {
        minimumContentPercent: 1,
        mode: "auto",
        outputFormat: "png",
        paddingPx: 0,
        tolerance: 18,
      }
    );

    assert.equal(detection.detectedMode, "dark");
    assert.deepEqual(detection.cropBox, {
      height: 10,
      width: 14,
      x: 2,
      y: 2,
    });
  });

  it("detects a sampled gray scanner bed border and honors padding", () => {
    const detection = detectScanBorder(
      makeBorderImageData(24, 20, 4, [170, 170, 168], [20, 90, 140]),
      {
        minimumContentPercent: 1,
        mode: "sampled",
        outputFormat: "jpeg",
        paddingPx: 2,
        tolerance: 10,
      }
    );

    assert.equal(detection.detectedMode, "sampled");
    assert.equal(detection.backgroundColor, "#AAAAA8");
    assert.deepEqual(detection.cropBox, {
      height: 16,
      width: 20,
      x: 2,
      y: 2,
    });
  });

  it("returns no-border-found when content fills the image", () => {
    const detection = detectScanBorder(
      makeSolidImageData(12, 10, [120, 80, 60]),
      {
        minimumContentPercent: 1,
        mode: "light",
        outputFormat: "png",
        paddingPx: 0,
        tolerance: 1,
      }
    );

    assert.equal(detection.status, "no-border-found");
    assert.deepEqual(detection.cropBox, {
      height: 10,
      width: 12,
      x: 0,
      y: 0,
    });
  });

  it("builds a full result, copy text, JSON report, and output name", () => {
    const result = createScanBorderResult({
      fileName: "old family scan.JPG",
      fileSize: 2_048,
      fileType: "image/jpeg",
      imageData: makeBorderImageData(20, 16, 3, [255, 255, 255], [40, 60, 80]),
      settings: {
        mode: "light",
        outputFormat: "jpeg",
        tolerance: 20,
      },
    });

    assert.ok(result);
    assert.equal(result.outputFileName, "old-family-scan-cropped.jpg");
    assert.equal(result.copyText.includes("Crop box: x 3, y 3"), true);
    const report = JSON.parse(createScanBorderJsonReport(result));
    assert.equal(report.status, "cropped");
    assert.equal(report.cropBoxPx.width, 14);
    assert.equal(
      buildScanBorderOutputName("scan.png", "png"),
      "scan-cropped.png"
    );
  });
});
