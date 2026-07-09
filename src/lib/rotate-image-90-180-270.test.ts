import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectRotateImageFileSupport,
  getDefaultRotateImageOutputMimeType,
  getRotateImageAcceptValue,
  getRotateImageOutputInfo,
  getRotatedImageDimensions,
  normalizeRotateImageAngle,
  rotateImageOutputFormats,
  rotateImageSupportedFileTypes,
} from "./rotate-image-90-180-270";

describe("rotate image 90/180/270 helpers", () => {
  it("builds an accept value from supported extensions and MIME types", () => {
    const acceptValue = getRotateImageAcceptValue();

    for (const fileType of rotateImageSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects support by extension or MIME type", () => {
    assert.equal(
      detectRotateImageFileSupport({
        name: "sideways.BMP",
        type: "",
      })?.extension,
      ".bmp"
    );
    assert.equal(
      detectRotateImageFileSupport({
        name: "camera-file",
        type: "image/jpeg",
      })?.extension,
      ".jpg"
    );
    assert.equal(
      detectRotateImageFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("chooses practical default output formats", () => {
    assert.equal(
      getDefaultRotateImageOutputMimeType({
        name: "photo.jpeg",
        type: "image/jpeg",
      }),
      "image/jpeg"
    );
    assert.equal(
      getDefaultRotateImageOutputMimeType({
        name: "graphic.webp",
        type: "image/webp",
      }),
      "image/webp"
    );
    assert.equal(
      getDefaultRotateImageOutputMimeType({
        name: "scan.png",
        type: "image/png",
      }),
      "image/png"
    );
  });

  it("normalizes only 90, 180, and 270 degree rotations", () => {
    assert.equal(normalizeRotateImageAngle(90), 90);
    assert.equal(normalizeRotateImageAngle(-90), 270);
    assert.equal(normalizeRotateImageAngle(450), 90);
    assert.equal(normalizeRotateImageAngle(0), null);
    assert.equal(normalizeRotateImageAngle(45), null);
    assert.equal(normalizeRotateImageAngle(Number.NaN), null);
  });

  it("creates sanitized output info with the selected format", () => {
    const outputInfo = getRotateImageOutputInfo({
      angle: 270,
      file: {
        name: "My sideways photo!.jpeg",
        type: "image/jpeg",
      },
      outputMimeType: "image/webp",
    });

    assert.deepEqual(outputInfo, {
      angle: 270,
      outputExtension: ".webp",
      outputFileName: "My-sideways-photo-rotated-270.webp",
      outputFormat: rotateImageOutputFormats[2],
      outputMimeType: "image/webp",
      supportedType: rotateImageSupportedFileTypes[1],
    });
  });

  it("rejects unsupported input and output combinations", () => {
    assert.equal(
      getRotateImageOutputInfo({
        angle: 90,
        file: {
          name: "photo.tiff",
          type: "image/tiff",
        },
        outputMimeType: "image/png",
      }),
      null
    );
    assert.equal(
      getRotateImageOutputInfo({
        angle: 45,
        file: {
          name: "photo.jpg",
          type: "image/jpeg",
        },
        outputMimeType: "image/png",
      }),
      null
    );
  });

  it("swaps dimensions only for quarter-turn rotations", () => {
    assert.deepEqual(
      getRotatedImageDimensions({
        angle: 90,
        height: 900,
        width: 1200,
      }),
      {
        height: 1200,
        width: 900,
      }
    );
    assert.deepEqual(
      getRotatedImageDimensions({
        angle: 180,
        height: 900,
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
