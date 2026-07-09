import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createAlphaMaskImageData,
  extractAlphaChannel,
  extractAlphaChannelWithContainerInfo,
  formatAlphaChannelPercent,
} from "./alpha-channel-extractor";

describe("alpha channel extractor", () => {
  it("counts alpha categories and creates a grayscale opaque mask", () => {
    const pixels = new Uint8ClampedArray([
      20, 30, 40, 0, 50, 60, 70, 128, 80, 90, 100, 255,
    ]);

    const result = extractAlphaChannel(pixels);

    assert.equal(result.analysis.totalPixels, 3);
    assert.equal(result.analysis.fullyTransparentPixels, 1);
    assert.equal(result.analysis.semiTransparentPixels, 1);
    assert.equal(result.analysis.opaquePixels, 1);
    assert.equal(result.mask.hasUsefulAlpha, true);
    assert.deepEqual(
      Array.from(result.mask.data),
      [0, 0, 0, 255, 128, 128, 128, 255, 255, 255, 255, 255]
    );
  });

  it("marks all-opaque image data as informational rather than useful alpha", () => {
    const result = createAlphaMaskImageData(
      new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 255])
    );

    assert.equal(result.hasUsefulAlpha, false);
    assert.deepEqual(
      Array.from(result.data),
      [255, 255, 255, 255, 255, 255, 255, 255]
    );
  });

  it("keeps all-transparent images downloadable as a useful mask", () => {
    const result = extractAlphaChannel(
      new Uint8ClampedArray([1, 2, 3, 0, 4, 5, 6, 0])
    );

    assert.equal(result.analysis.fullyTransparentPixels, 2);
    assert.equal(result.analysis.opaquePixels, 0);
    assert.equal(result.mask.hasUsefulAlpha, true);
  });

  it("throws for non-RGBA pixel buffers", () => {
    assert.throws(
      () => createAlphaMaskImageData(new Uint8ClampedArray([1, 2, 3])),
      /RGBA/
    );
  });

  it("combines alpha extraction with container evidence", () => {
    const extraction = extractAlphaChannelWithContainerInfo({
      buffer: createPngLikeBuffer(6),
      fileName: "icon.png",
      fileType: "image/png",
      pixels: new Uint8ClampedArray([0, 0, 0, 127]),
    });

    assert.equal(extraction.containerInfo.hasAlphaChannel, true);
    assert.equal(extraction.analysis.semiTransparentPixels, 1);
  });

  it("formats copy-report percentages consistently", () => {
    assert.equal(formatAlphaChannelPercent(0), "0%");
    assert.equal(formatAlphaChannelPercent(0.004), "<0.01%");
    assert.equal(formatAlphaChannelPercent(33.333), "33.33%");
  });
});

function createPngLikeBuffer(colorType: number) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const ihdrData = new Uint8Array(13);
  ihdrData[8] = 8;
  ihdrData[9] = colorType;
  const ihdr = createPngChunk("IHDR", ihdrData);
  const buffer = new Uint8Array(signature.length + ihdr.length);
  buffer.set(signature, 0);
  buffer.set(ihdr, signature.length);
  return buffer.buffer;
}

function createPngChunk(type: string, data: Uint8Array) {
  const chunk = new Uint8Array(12 + data.length);
  writeUint32(chunk, 0, data.length);
  for (let index = 0; index < 4; index += 1) {
    chunk[4 + index] = type.charCodeAt(index);
  }
  chunk.set(data, 8);
  return chunk;
}

function writeUint32(buffer: Uint8Array, offset: number, value: number) {
  buffer[offset] = (value >>> 24) & 0xff;
  buffer[offset + 1] = (value >>> 16) & 0xff;
  buffer[offset + 2] = (value >>> 8) & 0xff;
  buffer[offset + 3] = value & 0xff;
}
