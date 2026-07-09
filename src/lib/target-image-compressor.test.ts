import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateImageSizeSavings,
  detectTargetImageCompressorFileSupport,
  getTargetImageCompressionPresetBySlug,
  getTargetImageCompressorAcceptValue,
  getTargetImageCompressorOutputInfo,
  isTargetImageCompressed,
  targetImageCompressionPresets,
  targetImageCompressorOutputFormats,
  targetImageCompressorSupportedFileTypes,
} from "./target-image-compressor";

test("target image compressor accepts every listed image type", () => {
  const acceptValue = getTargetImageCompressorAcceptValue();

  for (const fileType of targetImageCompressorSupportedFileTypes) {
    assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
    assert.ok(
      detectTargetImageCompressorFileSupport({
        name: `fixture${fileType.extension}`,
        type: fileType.inputMimeTypes[0] ?? "",
      }),
      fileType.extension
    );
  }
});

test("target presets are separate tool slugs", () => {
  assert.deepEqual(
    targetImageCompressionPresets.map((preset) => [
      preset.slug,
      preset.targetKb,
    ]),
    [
      ["compress-image-to-50kb", 50],
      ["compress-image-to-100kb", 100],
    ]
  );
  assert.equal(
    getTargetImageCompressionPresetBySlug("compress-image-to-50kb")?.toolName,
    "Compress Image to 50KB"
  );
});

test("builds JPEG and WebP target output names", () => {
  const jpeg = getTargetImageCompressorOutputInfo({
    file: { name: "My Photo.PNG", type: "image/png" },
    outputMimeType: "image/jpeg",
    targetKb: 50,
  });
  const webp = getTargetImageCompressorOutputInfo({
    file: { name: "photo.jpg", type: "image/jpeg" },
    outputMimeType: "image/webp",
    targetKb: 100,
  });

  assert.equal(jpeg?.outputFileName, "My-Photo-50kb.jpg");
  assert.equal(jpeg?.targetBytes, 51200);
  assert.equal(webp?.outputFileName, "photo-100kb.webp");
  assert.equal(webp?.targetBytes, 102400);
});

test("rejects unsupported input and output formats", () => {
  assert.equal(
    getTargetImageCompressorOutputInfo({
      file: { name: "document.pdf", type: "application/pdf" },
      outputMimeType: "image/jpeg",
      targetKb: 50,
    }),
    null
  );

  assert.equal(
    targetImageCompressorOutputFormats
      .map((format) => format.mimeType as string)
      .includes("image/png"),
    false
  );
});

test("calculates target success and size savings", () => {
  assert.equal(
    isTargetImageCompressed({ outputSize: 51_199, targetBytes: 51_200 }),
    true
  );
  assert.equal(
    isTargetImageCompressed({ outputSize: 51_201, targetBytes: 51_200 }),
    false
  );
  assert.deepEqual(
    calculateImageSizeSavings({ inputSize: 200_000, outputSize: 50_000 }),
    {
      savingsBytes: 150_000,
      savingsPercent: 75,
    }
  );
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
