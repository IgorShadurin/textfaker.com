import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeAnimatedImageFrames,
  createAnimatedImageFrameCopyText,
  detectAnimatedImageFrameCounterFileSupport,
  getAnimatedImageFrameCounterAcceptValue,
  getAnimatedImageFrameRepairRecommendations,
} from "./animated-image-frame-counter";

describe("animated image frame counter", () => {
  it("builds an accept value and detects supported files", () => {
    const accept = getAnimatedImageFrameCounterAcceptValue();

    assert.match(accept, /image\/gif/);
    assert.match(accept, /\.apng/);
    assert.match(accept, /image\/webp/);
    assert.match(accept, /image\/avif/);
    assert.equal(
      detectAnimatedImageFrameCounterFileSupport({
        name: "loop.gif",
        type: "",
      }),
      true
    );
    assert.equal(
      detectAnimatedImageFrameCounterFileSupport({
        name: "photo.jpg",
        type: "image/jpeg",
      }),
      false
    );
  });

  it("counts GIF image descriptor frames and delays", () => {
    const result = analyzeAnimatedImageFrames(animatedGifFixture().buffer);

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.analysis.formatLabel, "GIF");
    assert.equal(result.analysis.status, "animated");
    assert.equal(result.analysis.frameCount, 2);
    assert.equal(result.analysis.width, 1);
    assert.equal(result.analysis.height, 1);
    assert.equal(result.analysis.totalDurationMs, 150);
    assert.equal(result.analysis.minFrameDelayMs, 50);
    assert.equal(result.analysis.maxFrameDelayMs, 100);
    assert.equal(result.analysis.loopCount, "infinite");
    assert.equal(result.analysis.isSuccessfulAnimatedResult, true);
    assert.deepEqual(
      getAnimatedImageFrameRepairRecommendations(result.analysis).map(
        (recommendation) => recommendation.slug
      ),
      ["gif-webp-apng-frame-extractor"]
    );
  });

  it("counts APNG fcTL frames and validates declared frame count", () => {
    const result = analyzeAnimatedImageFrames(animatedPngFixture().buffer);

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.analysis.formatLabel, "APNG");
    assert.equal(result.analysis.status, "animated");
    assert.equal(result.analysis.frameCount, 2);
    assert.equal(result.analysis.totalDurationMs, 300);
    assert.equal(result.analysis.loopCount, "infinite");
    assert.deepEqual(result.analysis.warnings, []);
  });

  it("returns static status for normal PNG files without consuming use", () => {
    const result = analyzeAnimatedImageFrames(staticPngFixture().buffer);

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.analysis.formatLabel, "PNG");
    assert.equal(result.analysis.status, "static");
    assert.equal(result.analysis.frameCount, 1);
    assert.equal(result.analysis.isSuccessfulAnimatedResult, false);
    assert.deepEqual(
      getAnimatedImageFrameRepairRecommendations(result.analysis),
      []
    );
  });

  it("counts animated WebP ANMF chunks and duration", () => {
    const result = analyzeAnimatedImageFrames(animatedWebpFixture().buffer);

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.analysis.formatLabel, "WebP");
    assert.equal(result.analysis.status, "animated");
    assert.equal(result.analysis.frameCount, 2);
    assert.equal(result.analysis.width, 4);
    assert.equal(result.analysis.height, 3);
    assert.equal(result.analysis.totalDurationMs, 250);
    assert.equal(result.analysis.loopCount, "infinite");
  });

  it("counts AVIF image-sequence samples when container timing is readable", () => {
    const result = analyzeAnimatedImageFrames(animatedAvifFixture().buffer, {
      fileName: "sequence.avif",
      mimeType: "image/avif",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.analysis.formatLabel, "Animated AVIF");
    assert.equal(result.analysis.status, "animated");
    assert.equal(result.analysis.frameCount, 2);
    assert.equal(result.analysis.totalDurationMs, 200);
    assert.equal(result.analysis.averageFrameDelayMs, 100);
  });

  it("creates copy text for visible results", () => {
    const result = analyzeAnimatedImageFrames(animatedWebpFixture().buffer);

    assert.equal(result.ok, true);
    if (!result.ok) return;

    const text = createAnimatedImageFrameCopyText(result.analysis, {
      fileName: "motion.webp",
      fileSize: 2048,
      fileType: "image/webp",
    });

    assert.match(text, /Frame count: 2/);
    assert.match(text, /Total duration: 250 ms/);
    assert.match(text, /Loop count: Infinite/);
  });

  it("rejects unsupported buffers", () => {
    const result = analyzeAnimatedImageFrames(new Uint8Array([1, 2, 3]).buffer);

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.match(result.error, /too small|Choose an animated/i);
  });
});

function animatedGifFixture() {
  return bytes([
    ...text("GIF89a"),
    0x01,
    0x00,
    0x01,
    0x00,
    0x00,
    0x00,
    0x00,
    ...text("!\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00"),
    0x21,
    0xf9,
    0x04,
    0x00,
    0x0a,
    0x00,
    0x00,
    0x00,
    ...gifImageDescriptor(),
    0x21,
    0xf9,
    0x04,
    0x00,
    0x05,
    0x00,
    0x00,
    0x00,
    ...gifImageDescriptor(),
    0x3b,
  ]);
}

function gifImageDescriptor() {
  return [
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x00,
  ];
}

function animatedPngFixture() {
  return bytes([
    0x89,
    ...text("PNG\r\n\x1a\n"),
    ...pngChunk("IHDR", [
      ...u32be(2),
      ...u32be(2),
      0x08,
      0x06,
      0x00,
      0x00,
      0x00,
    ]),
    ...pngChunk("acTL", [...u32be(2), ...u32be(0)]),
    ...pngChunk("fcTL", frameControlPayload(0, 100, 1000)),
    ...pngChunk("IDAT", []),
    ...pngChunk("fcTL", frameControlPayload(1, 200, 1000)),
    ...pngChunk("fdAT", [0x00, 0x00, 0x00, 0x02]),
    ...pngChunk("IEND", []),
  ]);
}

function staticPngFixture() {
  return bytes([
    0x89,
    ...text("PNG\r\n\x1a\n"),
    ...pngChunk("IHDR", [
      ...u32be(1),
      ...u32be(1),
      0x08,
      0x06,
      0x00,
      0x00,
      0x00,
    ]),
    ...pngChunk("IDAT", []),
    ...pngChunk("IEND", []),
  ]);
}

function frameControlPayload(
  sequence: number,
  delayNum: number,
  delayDen: number
) {
  return [
    ...u32be(sequence),
    ...u32be(2),
    ...u32be(2),
    ...u32be(0),
    ...u32be(0),
    ...u16be(delayNum),
    ...u16be(delayDen),
    0x00,
    0x00,
  ];
}

function animatedWebpFixture() {
  const chunks = [
    ...riffChunk("VP8X", [0x02, 0x00, 0x00, 0x00, ...u24le(3), ...u24le(2)]),
    ...riffChunk("ANIM", [0x00, 0x00, 0x00, 0x00, ...u16le(0)]),
    ...riffChunk("ANMF", webpFramePayload(100)),
    ...riffChunk("ANMF", webpFramePayload(150)),
  ];

  return bytes([
    ...text("RIFF"),
    ...u32le(4 + chunks.length),
    ...text("WEBP"),
    ...chunks,
  ]);
}

function webpFramePayload(durationMs: number) {
  return [
    ...u24le(0),
    ...u24le(0),
    ...u24le(3),
    ...u24le(2),
    ...u24le(durationMs),
    0x00,
  ];
}

function animatedAvifFixture() {
  const ftyp = isoBox("ftyp", [
    ...text("avis"),
    ...u32be(0),
    ...text("avis"),
    ...text("avif"),
  ]);
  const mdhd = isoBox("mdhd", [
    0x00,
    0x00,
    0x00,
    0x00,
    ...u32be(0),
    ...u32be(0),
    ...u32be(1000),
    ...u32be(200),
    0x00,
    0x00,
    0x00,
    0x00,
  ]);
  const stsz = isoBox("stsz", [
    0x00,
    0x00,
    0x00,
    0x00,
    ...u32be(0),
    ...u32be(2),
  ]);
  const stts = isoBox("stts", [
    0x00,
    0x00,
    0x00,
    0x00,
    ...u32be(1),
    ...u32be(2),
    ...u32be(100),
  ]);
  const stbl = isoBox("stbl", [...stsz, ...stts]);
  const minf = isoBox("minf", stbl);
  const mdia = isoBox("mdia", [...mdhd, ...minf]);
  const trak = isoBox("trak", mdia);
  const moov = isoBox("moov", trak);

  return bytes([...ftyp, ...moov]);
}

function pngChunk(type: string, payload: number[]) {
  return [
    ...u32be(payload.length),
    ...text(type),
    ...payload,
    0x00,
    0x00,
    0x00,
    0x00,
  ];
}

function riffChunk(type: string, payload: number[]) {
  const padding = payload.length % 2 === 1 ? [0x00] : [];
  return [...text(type), ...u32le(payload.length), ...payload, ...padding];
}

function isoBox(type: string, payload: number[]) {
  return [...u32be(payload.length + 8), ...text(type), ...payload];
}

function bytes(values: number[]) {
  return Uint8Array.from(values);
}

function text(value: string) {
  return Array.from(value, (char) => char.charCodeAt(0));
}

function u16be(value: number) {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function u16le(value: number) {
  return [value & 0xff, (value >>> 8) & 0xff];
}

function u24le(value: number) {
  return [value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff];
}

function u32be(value: number) {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function u32le(value: number) {
  return [
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff,
  ];
}
