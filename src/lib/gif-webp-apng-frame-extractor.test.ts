import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeGifWebpApngFrameExtractorInput,
  createGifWebpApngFrameExtractorCopyText,
  detectGifWebpApngFrameExtractorFileSupport,
  formatExtractedFrameFileName,
  getGifWebpApngFrameExtractorAcceptValue,
} from "./gif-webp-apng-frame-extractor";

describe("GIF/WebP/APNG frame extractor helpers", () => {
  it("builds an accept value and detects supported files", () => {
    const accept = getGifWebpApngFrameExtractorAcceptValue();

    assert.match(accept, /image\/gif/);
    assert.match(accept, /image\/webp/);
    assert.match(accept, /image\/png/);
    assert.doesNotMatch(accept, /image\/avif/);
    assert.equal(
      detectGifWebpApngFrameExtractorFileSupport({
        name: "frames.apng",
        type: "",
      }),
      true
    );
    assert.equal(
      detectGifWebpApngFrameExtractorFileSupport({
        name: "clip.avif",
        type: "image/avif",
      }),
      false
    );
  });

  it("uses parser metadata for animated GIF frame timings", () => {
    const result = analyzeGifWebpApngFrameExtractorInput(
      animatedGifFixture().buffer,
      {
        fileName: "motion.gif",
        mimeType: "image/gif",
      }
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.analysis.formatLabel, "GIF");
    assert.equal(result.analysis.status, "animated");
    assert.equal(result.analysis.frameCount, 2);
    assert.deepEqual(result.analysis.frameDelaysMs, [100, 50]);
    assert.equal(result.analysis.isSuccessfulAnimatedResult, true);
  });

  it("keeps readable static PNG files as non-successful outcomes", () => {
    const result = analyzeGifWebpApngFrameExtractorInput(
      staticPngFixture().buffer,
      {
        fileName: "still.png",
        mimeType: "image/png",
      }
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.analysis.formatLabel, "PNG");
    assert.equal(result.analysis.status, "static");
    assert.equal(result.analysis.isSuccessfulAnimatedResult, false);
  });

  it("creates copy text for extracted PNG frame results", () => {
    const result = analyzeGifWebpApngFrameExtractorInput(
      animatedGifFixture().buffer,
      {
        fileName: "motion.gif",
        mimeType: "image/gif",
      }
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;

    const text = createGifWebpApngFrameExtractorCopyText({
      analysis: result.analysis,
      extractedFrameLimitReached: false,
      extractedFrames: [
        {
          delayMs: 100,
          fileName: "motion-frame-001.png",
          height: 1,
          index: 0,
          sizeBytes: 88,
          timestampMs: 0,
          width: 1,
        },
      ],
      fileName: "motion.gif",
      fileSize: 2048,
      fileType: "image/gif",
    });

    assert.match(text, /Extracted PNG frames: 1/);
    assert.match(text, /Frame 1 \| 1 x 1px \| delay 100 ms/);
    assert.match(text, /motion-frame-001\.png/);
  });

  it("formats safe PNG frame filenames", () => {
    assert.equal(
      formatExtractedFrameFileName("My animated image!!.webp", 7),
      "My-animated-image-frame-008.png"
    );
    assert.equal(
      formatExtractedFrameFileName("###.gif", 0),
      "animated-image-frame-001.png"
    );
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

function pngChunk(type: string, payload: number[]) {
  return [...u32be(payload.length), ...text(type), ...payload, 0, 0, 0, 0];
}

function bytes(values: number[]) {
  return new Uint8Array(values);
}

function text(value: string) {
  return Array.from(value, (char) => char.charCodeAt(0));
}

function u32be(value: number) {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}
