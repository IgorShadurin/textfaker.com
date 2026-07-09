import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeImageTransparency,
  detectImageTransparencyFileSupport,
  formatTransparencyPercent,
  getImageTransparencyRepairRecommendations,
  parseTransparencyContainerInfo,
} from "./image-transparency-checker";

describe("image transparency checker", () => {
  it("counts fully transparent, semi-transparent, and opaque pixels", () => {
    const pixels = new Uint8ClampedArray([
      255, 0, 0, 0, 0, 255, 0, 128, 0, 0, 255, 254, 255, 255, 255, 255,
    ]);

    const result = analyzeImageTransparency(pixels);

    assert.equal(result.totalPixels, 4);
    assert.equal(result.fullyTransparentPixels, 1);
    assert.equal(result.semiTransparentPixels, 2);
    assert.equal(result.opaquePixels, 1);
    assert.equal(result.hasTransparentPixels, true);
    assert.equal(result.hasFullyTransparentPixels, true);
    assert.equal(result.hasSemiTransparentPixels, true);
    assert.equal(result.transparentPercent, 75);
    assert.equal(result.semiTransparentPercent, 50);
    assert.equal(result.opaquePercent, 25);
  });

  it("reports fully opaque images clearly", () => {
    const result = analyzeImageTransparency(
      new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 255])
    );

    assert.equal(result.hasTransparentPixels, false);
    assert.equal(
      result.transparencySummary,
      "No transparent pixels found; every decoded pixel is fully opaque."
    );
    assert.deepEqual(getImageTransparencyRepairRecommendations(result), []);
  });

  it("recommends transparency repair tools when alpha pixels are found", () => {
    const result = analyzeImageTransparency(
      new Uint8ClampedArray([255, 0, 0, 0, 0, 255, 0, 128])
    );

    assert.deepEqual(
      getImageTransparencyRepairRecommendations(result).map(
        (recommendation) => recommendation.slug
      ),
      [
        "remove-alpha-channel",
        "transparent-margin-trimmer",
        "alpha-channel-extractor",
      ]
    );
  });

  it("formats tiny and complete percentages for copy output", () => {
    assert.equal(formatTransparencyPercent(0), "0%");
    assert.equal(formatTransparencyPercent(0.004), "<0.01%");
    assert.equal(formatTransparencyPercent(12.345), "12.35%");
    assert.equal(formatTransparencyPercent(99.999), "100%");
  });

  it("detects PNG alpha and tRNS container evidence", () => {
    const rgbaPng = createPngLikeBuffer(6, []);
    const indexedTransparentPng = createPngLikeBuffer(3, ["tRNS"]);

    const rgbaInfo = parseTransparencyContainerInfo(
      rgbaPng,
      "image/png",
      "alpha.png"
    );
    const trnsInfo = parseTransparencyContainerInfo(
      indexedTransparentPng,
      "image/png",
      "palette.png"
    );

    assert.equal(rgbaInfo.hasAlphaChannel, true);
    assert.match(rgbaInfo.evidence[0]?.value ?? "", /truecolor RGB with alpha/);
    assert.equal(trnsInfo.hasAlphaChannel, true);
    assert.equal(
      trnsInfo.evidence.some((item) => item.label === "PNG transparency chunk"),
      true
    );
  });

  it("detects WebP VP8X alpha flags", () => {
    const webp = createWebpVp8xBuffer(0x10);
    const info = parseTransparencyContainerInfo(
      webp,
      "image/webp",
      "alpha.webp"
    );

    assert.equal(info.hasAlphaChannel, true);
    assert.equal(
      info.evidence.some((item) => item.label === "WebP VP8X alpha flag"),
      true
    );
  });

  it("accepts supported image file names and MIME types", () => {
    assert.equal(
      detectImageTransparencyFileSupport(
        new File([""], "asset.png", { type: "image/png" })
      ),
      true
    );
    assert.equal(
      detectImageTransparencyFileSupport(
        new File([""], "asset.unknown", { type: "image/webp" })
      ),
      true
    );
    assert.equal(
      detectImageTransparencyFileSupport(
        new File([""], "notes.txt", { type: "text/plain" })
      ),
      false
    );
  });
});

function createPngLikeBuffer(colorType: number, chunkTypes: string[]) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const ihdrData = new Uint8Array(13);
  ihdrData[8] = 8;
  ihdrData[9] = colorType;
  const chunks = [createPngChunk("IHDR", ihdrData)];

  for (const chunkType of chunkTypes) {
    chunks.push(createPngChunk(chunkType, new Uint8Array([0])));
  }

  const size =
    signature.length + chunks.reduce((total, chunk) => total + chunk.length, 0);
  const buffer = new Uint8Array(size);
  buffer.set(signature, 0);
  let offset = signature.length;

  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.length;
  }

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

function createWebpVp8xBuffer(flags: number) {
  const buffer = new Uint8Array(30);
  writeAscii(buffer, 0, "RIFF");
  writeUint32LE(buffer, 4, 22);
  writeAscii(buffer, 8, "WEBP");
  writeAscii(buffer, 12, "VP8X");
  writeUint32LE(buffer, 16, 10);
  buffer[20] = flags;
  return buffer.buffer;
}

function writeAscii(buffer: Uint8Array, offset: number, value: string) {
  for (let index = 0; index < value.length; index += 1) {
    buffer[offset + index] = value.charCodeAt(index);
  }
}

function writeUint32(buffer: Uint8Array, offset: number, value: number) {
  buffer[offset] = (value >>> 24) & 0xff;
  buffer[offset + 1] = (value >>> 16) & 0xff;
  buffer[offset + 2] = (value >>> 8) & 0xff;
  buffer[offset + 3] = value & 0xff;
}

function writeUint32LE(buffer: Uint8Array, offset: number, value: number) {
  buffer[offset] = value & 0xff;
  buffer[offset + 1] = (value >>> 8) & 0xff;
  buffer[offset + 2] = (value >>> 16) & 0xff;
  buffer[offset + 3] = (value >>> 24) & 0xff;
}
