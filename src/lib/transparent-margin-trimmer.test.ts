import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildTransparentMarginOutputName,
  createTransparentMarginJsonReport,
  createTransparentMarginResult,
  detectTransparentMargins,
  getTransparentMarginAcceptValue,
  isSupportedTransparentMarginFile,
} from "./transparent-margin-trimmer";

function fileLike(name: string, type: string, size = 1024) {
  return { name, size, type } as File;
}

function makeImageData(
  width: number,
  height: number,
  alphaForPixel: (x: number, y: number) => number
) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      data[index] = 80;
      data[index + 1] = 120;
      data[index + 2] = 180;
      data[index + 3] = alphaForPixel(x, y);
    }
  }
  return { data, height, width } as ImageData;
}

describe("transparent margin trimmer helpers", () => {
  it("builds accept values and validates supported transparent image files", () => {
    const accept = getTransparentMarginAcceptValue();
    assert.equal(accept.includes("image/png"), true);
    assert.equal(accept.includes(".webp"), true);
    assert.equal(
      isSupportedTransparentMarginFile(fileLike("icon.png", "")),
      true
    );
    assert.equal(
      isSupportedTransparentMarginFile(fileLike("icon.WEBP", "")),
      true
    );
    assert.equal(
      isSupportedTransparentMarginFile(fileLike("photo.jpg", "image/jpeg")),
      false
    );
    assert.equal(
      isSupportedTransparentMarginFile(fileLike("empty.png", "image/png", 0)),
      false
    );
  });

  it("detects transparent margins around visible content", () => {
    const detection = detectTransparentMargins(
      makeImageData(10, 8, (x, y) =>
        x >= 2 && x <= 7 && y >= 1 && y <= 5 ? 255 : 0
      )
    );

    assert.equal(detection.status, "trimmed");
    assert.equal(detection.hasAlphaChannel, true);
    assert.deepEqual(detection.cropBox, {
      height: 5,
      width: 6,
      x: 2,
      y: 1,
    });
    assert.deepEqual(detection.transparentEdges, {
      bottom: 2,
      left: 2,
      right: 2,
      top: 1,
    });
  });

  it("honors alpha threshold and kept padding", () => {
    const detection = detectTransparentMargins(
      makeImageData(12, 10, (x, y) =>
        x >= 4 && x <= 8 && y >= 3 && y <= 6 ? 120 : 8
      ),
      {
        alphaThreshold: 20,
        paddingPx: 1,
      }
    );

    assert.equal(detection.status, "trimmed");
    assert.deepEqual(detection.cropBox, {
      height: 6,
      width: 7,
      x: 3,
      y: 2,
    });
    assert.deepEqual(detection.transparentEdges, {
      bottom: 2,
      left: 3,
      right: 2,
      top: 2,
    });
  });

  it("returns no-alpha-channel when all pixels are opaque", () => {
    const detection = detectTransparentMargins(makeImageData(7, 5, () => 255));

    assert.equal(detection.status, "no-alpha-channel");
    assert.equal(detection.hasAlphaChannel, false);
    assert.deepEqual(detection.cropBox, {
      height: 5,
      width: 7,
      x: 0,
      y: 0,
    });
  });

  it("returns all-transparent when no visible pixel crosses the threshold", () => {
    const detection = detectTransparentMargins(
      makeImageData(7, 5, () => 0),
      {
        alphaThreshold: 1,
        paddingPx: 0,
      }
    );

    assert.equal(detection.status, "all-transparent");
    assert.equal(detection.visiblePixelPercent, 0);
    assert.equal(detection.transparentPixelPercent, 100);
  });

  it("builds a result, copy text, JSON report, and output filename", () => {
    const result = createTransparentMarginResult({
      fileName: "shop sticker.PNG",
      fileSize: 4096,
      fileType: "image/png",
      imageData: makeImageData(10, 8, (x, y) =>
        x >= 2 && x <= 7 && y >= 1 && y <= 5 ? 255 : 0
      ),
    });

    assert.ok(result);
    assert.equal(result.outputFileName, "shop-sticker-trimmed.png");
    assert.equal(result.copyText.includes("Output size: 6 x 5 px"), true);
    const report = JSON.parse(createTransparentMarginJsonReport(result));
    assert.equal(report.status, "trimmed");
    assert.equal(report.cropBoxPx.x, 2);
    assert.equal(
      buildTransparentMarginOutputName("icon.webp"),
      "icon-trimmed.png"
    );
  });
});
