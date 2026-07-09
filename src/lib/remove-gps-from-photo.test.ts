import assert from "node:assert/strict";
import test from "node:test";
import {
  detectExifRemoverFileSupport,
  exifRemoverSupportedFileTypes,
  getExifRemoverAcceptValue,
  getExifRemoverOutputInfo,
} from "./exif-remover";

test("remove GPS photo tool accepts every shared clean-image type", () => {
  const acceptValue = getExifRemoverAcceptValue();

  for (const fileType of exifRemoverSupportedFileTypes) {
    assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));

    const detected = detectExifRemoverFileSupport({
      name: `private-photo${fileType.extension}`,
      type: fileType.inputMimeTypes[0] ?? "",
    });

    assert.equal(detected?.extension, fileType.extension);
  }
});

test("remove GPS photo tool uses gps-removed output names", () => {
  for (const fileType of exifRemoverSupportedFileTypes) {
    const outputInfo = getExifRemoverOutputInfo(
      {
        name: `private-photo${fileType.extension}`,
        type: fileType.inputMimeTypes[0] ?? "",
      },
      "gps-removed"
    );

    assert.ok(outputInfo, fileType.extension);
    assert.equal(
      outputInfo.outputFileName,
      `private-photo-gps-removed${fileType.outputExtension}`
    );
    assert.equal(outputInfo.outputMimeType, fileType.outputMimeType);
  }
});

test("remove GPS photo tool rejects unsupported metadata containers", () => {
  const unsupportedFiles = [
    { name: "phone-photo.heic", type: "image/heic" },
    { name: "archive.tiff", type: "image/tiff" },
    { name: "animation.gif", type: "image/gif" },
    { name: "document.pdf", type: "application/pdf" },
    { name: "clip.mov", type: "video/quicktime" },
  ];

  for (const file of unsupportedFiles) {
    assert.equal(detectExifRemoverFileSupport(file), undefined, file.name);
    assert.equal(
      getExifRemoverOutputInfo(file, "gps-removed"),
      null,
      file.name
    );
  }
});

test("remove GPS photo tool exports AVIF input as WebP", () => {
  const outputInfo = getExifRemoverOutputInfo(
    {
      name: "private-photo.avif",
      type: "image/avif",
    },
    "gps-removed"
  );

  assert.ok(outputInfo);
  assert.equal(outputInfo.outputFileName, "private-photo-gps-removed.webp");
  assert.equal(outputInfo.outputMimeType, "image/webp");
  assert.equal(outputInfo.changedFormat, true);
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
