import assert from "node:assert/strict";
import test from "node:test";
import {
  countCameraIdentityFields,
  getCameraIdentityFields,
} from "./camera-identity-metadata";
import {
  detectExifRemoverFileSupport,
  exifRemoverSupportedFileTypes,
  getExifRemoverAcceptValue,
  getExifRemoverOutputInfo,
} from "./exif-remover";
import type { ExifViewerResult } from "./exif-viewer";

test("remove camera serial and model tool accepts every shared clean-image type", () => {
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

test("remove camera serial and model tool uses camera-info output names", () => {
  for (const fileType of exifRemoverSupportedFileTypes) {
    const outputInfo = getExifRemoverOutputInfo(
      {
        name: `private-photo${fileType.extension}`,
        type: fileType.inputMimeTypes[0] ?? "",
      },
      "camera-info-removed"
    );

    assert.ok(outputInfo, fileType.extension);
    assert.equal(
      outputInfo.outputFileName,
      `private-photo-camera-info-removed${fileType.outputExtension}`
    );
    assert.equal(outputInfo.outputMimeType, fileType.outputMimeType);
  }
});

test("remove camera serial and model tool rejects unsupported containers", () => {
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
      getExifRemoverOutputInfo(file, "camera-info-removed"),
      null,
      file.name
    );
  }
});

test("remove camera serial and model tool exports AVIF input as WebP", () => {
  const outputInfo = getExifRemoverOutputInfo(
    {
      name: "private-photo.avif",
      type: "image/avif",
    },
    "camera-info-removed"
  );

  assert.ok(outputInfo);
  assert.equal(
    outputInfo.outputFileName,
    "private-photo-camera-info-removed.webp"
  );
  assert.equal(outputInfo.outputMimeType, "image/webp");
  assert.equal(outputInfo.changedFormat, true);
});

test("camera identity field detection counts serial model and device fields", () => {
  const metadata = metadataWithItems([
    ["EXIF metadata", "Make", "Apple"],
    ["EXIF metadata", "Model", "iPhone 16 Pro"],
    ["EXIF metadata", "BodySerialNumber", "ABC123"],
    ["EXIF metadata", "Lens Model", "Back camera"],
    ["EXIF metadata", "LensSerialNumber", "LENS123"],
    ["EXIF metadata", "Host Computer", "iPhone 16 Pro"],
    ["EXIF metadata", "Device Model", "Phone Camera"],
    ["ICC color profile", "Device Manufacturer", "Apple"],
    ["ICC color profile", "Device Model Number", "0000"],
    ["EXIF metadata", "Exposure Time", "1/60"],
    ["EXIF metadata", "Maker Note", "raw maker note data"],
  ]);

  const fields = getCameraIdentityFields(metadata);

  assert.deepEqual(
    fields.map((field) => field.label),
    [
      "Make",
      "Model",
      "BodySerialNumber",
      "Lens Model",
      "LensSerialNumber",
      "Host Computer",
      "Device Model",
    ]
  );
  assert.equal(countCameraIdentityFields(metadata), 7);
});

function metadataWithItems(
  items: Array<[groupTitle: string, label: string, value: string]>
): ExifViewerResult {
  const groupsByTitle = new Map<
    string,
    ExifViewerResult["groups"][number]["items"]
  >();

  for (const [groupTitle, label, value] of items) {
    groupsByTitle.set(groupTitle, [
      ...(groupsByTitle.get(groupTitle) ?? []),
      { label, value },
    ]);
  }

  const groups = Array.from(groupsByTitle, ([title, groupItems]) => ({
    title,
    description: "",
    items: groupItems,
  }));

  return {
    category: "image",
    embeddedMetadataItemCount: items.length,
    fileName: "fixture.jpg",
    fileTypeLabel: "JPEG image",
    groups,
    metadataItemCount: items.length,
    warnings: [],
  };
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
