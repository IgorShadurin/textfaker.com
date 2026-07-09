import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectFlipImageFileSupport,
  flipImageModes,
  flipImageOutputFormats,
  flipImageSupportedFileTypes,
  getDefaultFlipImageOutputMimeType,
  getFlipImageAcceptValue,
  getFlipImageModeLabel,
  getFlipImageOutputInfo,
  normalizeFlipImageMode,
} from "./flip-image-horizontal-vertical";

describe("flip image horizontal/vertical helpers", () => {
  it("builds an accept value from supported extensions and MIME types", () => {
    const acceptValue = getFlipImageAcceptValue();

    for (const fileType of flipImageSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects support by extension or MIME type", () => {
    assert.equal(
      detectFlipImageFileSupport({
        name: "mirror.BMP",
        type: "",
      })?.extension,
      ".bmp"
    );
    assert.equal(
      detectFlipImageFileSupport({
        name: "camera-file",
        type: "image/jpeg",
      })?.extension,
      ".jpg"
    );
    assert.equal(
      detectFlipImageFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("chooses practical default output formats", () => {
    assert.equal(
      getDefaultFlipImageOutputMimeType({
        name: "photo.jpeg",
        type: "image/jpeg",
      }),
      "image/jpeg"
    );
    assert.equal(
      getDefaultFlipImageOutputMimeType({
        name: "graphic.webp",
        type: "image/webp",
      }),
      "image/webp"
    );
    assert.equal(
      getDefaultFlipImageOutputMimeType({
        name: "scan.png",
        type: "image/png",
      }),
      "image/png"
    );
  });

  it("normalizes only supported flip modes", () => {
    for (const mode of flipImageModes) {
      assert.equal(normalizeFlipImageMode(mode.mode), mode.mode);
      assert.equal(getFlipImageModeLabel(mode.mode), mode.label);
    }

    assert.equal(normalizeFlipImageMode("diagonal"), null);
    assert.equal(normalizeFlipImageMode(""), null);
  });

  it("creates sanitized output info with the selected format", () => {
    const outputInfo = getFlipImageOutputInfo({
      file: {
        name: "My mirror photo!.jpeg",
        type: "image/jpeg",
      },
      mode: "horizontal",
      outputMimeType: "image/webp",
    });

    assert.deepEqual(outputInfo, {
      mode: "horizontal",
      outputExtension: ".webp",
      outputFileName: "My-mirror-photo-flip-horizontal.webp",
      outputFormat: flipImageOutputFormats[2],
      outputMimeType: "image/webp",
      supportedType: flipImageSupportedFileTypes[1],
    });
  });

  it("rejects unsupported input, output, and mode combinations", () => {
    assert.equal(
      getFlipImageOutputInfo({
        file: {
          name: "photo.tiff",
          type: "image/tiff",
        },
        mode: "horizontal",
        outputMimeType: "image/png",
      }),
      null
    );
    assert.equal(
      getFlipImageOutputInfo({
        file: {
          name: "photo.jpg",
          type: "image/jpeg",
        },
        mode: "diagonal",
        outputMimeType: "image/png",
      }),
      null
    );
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
