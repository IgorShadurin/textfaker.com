import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  autoOrientImageOutputFormats,
  autoOrientImageSupportedFileTypes,
  detectAutoOrientImageFileSupport,
  getAutoOrientedImageDimensions,
  getAutoOrientImageAcceptValue,
  getAutoOrientImageOrientationLabel,
  getAutoOrientImageOutputInfo,
  getDefaultAutoOrientImageOutputMimeType,
  normalizeAutoOrientImageOrientation,
  shouldAutoOrientImage,
} from "./auto-orient-image";

describe("auto orient image helpers", () => {
  it("builds an accept value from supported extensions and MIME types", () => {
    const acceptValue = getAutoOrientImageAcceptValue();

    for (const fileType of autoOrientImageSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects support by extension or MIME type", () => {
    assert.equal(
      detectAutoOrientImageFileSupport({
        name: "sideways.JFIF",
        type: "",
      })?.extension,
      ".jfif"
    );
    assert.equal(
      detectAutoOrientImageFileSupport({
        name: "camera-file",
        type: "image/jpeg",
      })?.extension,
      ".jpg"
    );
    assert.equal(
      detectAutoOrientImageFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("chooses practical default output formats", () => {
    assert.equal(
      getDefaultAutoOrientImageOutputMimeType({
        name: "photo.jpeg",
        type: "image/jpeg",
      }),
      "image/jpeg"
    );
    assert.equal(
      getDefaultAutoOrientImageOutputMimeType({
        name: "graphic.webp",
        type: "image/webp",
      }),
      "image/webp"
    );
    assert.equal(
      getDefaultAutoOrientImageOutputMimeType({
        name: "scan.png",
        type: "image/png",
      }),
      "image/png"
    );
  });

  it("normalizes only EXIF orientation values 1 through 8", () => {
    for (let value = 1; value <= 8; value += 1) {
      assert.equal(normalizeAutoOrientImageOrientation(value), value);
      assert.equal(normalizeAutoOrientImageOrientation(String(value)), value);
    }

    assert.equal(normalizeAutoOrientImageOrientation(0), null);
    assert.equal(normalizeAutoOrientImageOrientation(9), null);
    assert.equal(normalizeAutoOrientImageOrientation(Number.NaN), null);
  });

  it("identifies which orientation values need pixel transforms", () => {
    assert.equal(shouldAutoOrientImage(1), false);

    for (let value = 2; value <= 8; value += 1) {
      assert.equal(shouldAutoOrientImage(value as 2), true);
    }

    assert.equal(
      getAutoOrientImageOrientationLabel(6),
      "Rotate 90 degrees clockwise"
    );
  });

  it("creates sanitized output info with the selected format", () => {
    const outputInfo = getAutoOrientImageOutputInfo({
      file: {
        name: "My sideways photo!.jpeg",
        type: "image/jpeg",
      },
      orientation: 6,
      outputMimeType: "image/webp",
    });

    assert.deepEqual(outputInfo, {
      orientation: 6,
      orientationLabel: "Rotate 90 degrees clockwise",
      outputExtension: ".webp",
      outputFileName: "My-sideways-photo-auto-oriented.webp",
      outputFormat: autoOrientImageOutputFormats[2],
      outputMimeType: "image/webp",
      supportedType: autoOrientImageSupportedFileTypes[1],
    });
  });

  it("rejects unsupported input, output, and orientation combinations", () => {
    assert.equal(
      getAutoOrientImageOutputInfo({
        file: {
          name: "photo.tiff",
          type: "image/tiff",
        },
        orientation: 6,
        outputMimeType: "image/png",
      }),
      null
    );
    assert.equal(
      getAutoOrientImageOutputInfo({
        file: {
          name: "photo.jpg",
          type: "image/jpeg",
        },
        orientation: 9,
        outputMimeType: "image/png",
      }),
      null
    );
  });

  it("swaps dimensions for orientation values that rotate by 90 or 270 degrees", () => {
    assert.deepEqual(
      getAutoOrientedImageDimensions({
        height: 900,
        orientation: 6,
        width: 1200,
      }),
      {
        height: 1200,
        width: 900,
      }
    );
    assert.deepEqual(
      getAutoOrientedImageDimensions({
        height: 900,
        orientation: 3,
        width: 1200,
      }),
      {
        height: 900,
        width: 1200,
      }
    );
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
