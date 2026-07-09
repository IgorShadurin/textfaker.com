import assert from "node:assert/strict";
import test from "node:test";
import {
  buildHistogramCopyText,
  buildHistogramCsv,
  calculateImageHistogram,
  detectImageHistogramFileSupport,
  formatHistogramDownloadName,
  getImageHistogramAcceptValue,
} from "./image-histogram-generator";

test("Image Histogram Generator accepts browser-decodable image inputs", () => {
  const acceptValue = getImageHistogramAcceptValue();

  assert.match(acceptValue, /\.jpg/);
  assert.match(acceptValue, /image\/png/);
  assert.equal(
    detectImageHistogramFileSupport({ name: "sample.AVIF", type: "" })
      ?.extension,
    ".avif"
  );
  assert.equal(
    detectImageHistogramFileSupport({
      name: "notes.txt",
      type: "text/plain",
    }),
    undefined
  );
});

test("calculates RGB and luminance histogram bins", () => {
  const result = calculateImageHistogram(
    new Uint8ClampedArray([
      255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255,
    ])
  );

  assert.equal(result?.totalPixels, 4);
  assert.equal(result?.bins.red[255], 2);
  assert.equal(result?.bins.green[255], 2);
  assert.equal(result?.bins.blue[255], 2);
  assert.equal(result?.bins.luminance[255], 1);
  assert.equal(result?.stats.red.clippingHigh, 2);
  assert.equal(result?.stats.red.clippingLow, 2);
});

test("exports deterministic CSV and copy text", () => {
  const result = calculateImageHistogram(
    new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255])
  );

  assert.ok(result);
  const csv = buildHistogramCsv(result);
  assert.match(csv, /^bin,red_count,green_count,blue_count,luminance_count/);
  assert.match(csv, /0,1,1,1,1,50\.000000,50\.000000,50\.000000,50\.000000/);
  assert.match(csv, /255,1,1,1,1,50\.000000,50\.000000,50\.000000,50\.000000/);

  const copyText = buildHistogramCopyText(result, {
    fileName: "sample.png",
    height: 1,
    width: 2,
  });
  assert.match(copyText, /File: sample\.png/);
  assert.match(copyText, /Red: mean 127\.50/);
});

test("formats CSV download names from original filenames", () => {
  assert.equal(
    formatHistogramDownloadName("product.photo.webp"),
    "product.photo-histogram.csv"
  );
  assert.equal(formatHistogramDownloadName(".png"), "image-histogram.csv");
});
