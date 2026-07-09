import assert from "node:assert/strict";
import test from "node:test";
import {
  detectExifRemoverFileSupport,
  exifRemoverSupportedFileTypes,
  getExifRemoverAcceptValue,
  getExifRemoverOutputInfo,
} from "./exif-remover";

test("accepts every file type listed for EXIF Remover", () => {
  const acceptValue = getExifRemoverAcceptValue();

  for (const fileType of exifRemoverSupportedFileTypes) {
    assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
    assert.ok(
      detectExifRemoverFileSupport({
        name: `fixture${fileType.extension}`,
        type: fileType.inputMimeTypes[0] ?? "",
      }),
      `Expected support for ${fileType.extension}`
    );
  }
});

test("builds clean output names and formats for every supported file type", () => {
  for (const fileType of exifRemoverSupportedFileTypes) {
    const outputInfo = getExifRemoverOutputInfo({
      name: `private-photo${fileType.extension}`,
      type: fileType.inputMimeTypes[0] ?? "",
    });

    assert.ok(outputInfo, fileType.extension);
    assert.equal(
      outputInfo.outputFileName,
      `private-photo-metadata-removed${fileType.outputExtension}`
    );
    assert.equal(outputInfo.outputMimeType, fileType.outputMimeType);
  }
});

test("does not claim unsupported metadata removal formats", () => {
  const unsupportedFiles = [
    { name: "video.mov", type: "video/quicktime" },
    { name: "document.pdf", type: "application/pdf" },
    { name: "phone-photo.heic", type: "image/heic" },
    { name: "scan.tiff", type: "image/tiff" },
    { name: "animation.gif", type: "image/gif" },
  ];

  for (const file of unsupportedFiles) {
    assert.equal(detectExifRemoverFileSupport(file), undefined, file.name);
    assert.equal(getExifRemoverOutputInfo(file), null, file.name);
  }
});

test("marks AVIF cleanup as a browser-safe WebP export", () => {
  const outputInfo = getExifRemoverOutputInfo({
    name: "camera.avif",
    type: "image/avif",
  });

  assert.equal(outputInfo?.outputExtension, ".webp");
  assert.equal(outputInfo?.outputMimeType, "image/webp");
  assert.equal(outputInfo?.changedFormat, true);
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
