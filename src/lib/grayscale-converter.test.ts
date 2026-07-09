import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateGrayscaleChannel,
  detectGrayscaleFileSupport,
  getDefaultGrayscaleOutputMimeType,
  getGrayscaleAcceptValue,
  getGrayscaleModeLabel,
  getGrayscaleOutputInfo,
  grayscaleConversionModes,
  grayscaleImageData,
  grayscaleOutputFormats,
  grayscaleSupportedFileTypes,
  normalizeGrayscaleConversionMode,
} from "./grayscale-converter";

describe("grayscale converter helpers", () => {
  it("builds an accept value from supported extensions and MIME types", () => {
    const acceptValue = getGrayscaleAcceptValue();

    for (const fileType of grayscaleSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects support by extension or MIME type", () => {
    assert.equal(
      detectGrayscaleFileSupport({
        name: "portrait.AVIF",
        type: "",
      })?.extension,
      ".avif"
    );
    assert.equal(
      detectGrayscaleFileSupport({
        name: "camera-file",
        type: "image/jpeg",
      })?.extension,
      ".jpg"
    );
    assert.equal(
      detectGrayscaleFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("chooses practical default output formats", () => {
    assert.equal(
      getDefaultGrayscaleOutputMimeType({
        name: "photo.jpeg",
        type: "image/jpeg",
      }),
      "image/jpeg"
    );
    assert.equal(
      getDefaultGrayscaleOutputMimeType({
        name: "graphic.webp",
        type: "image/webp",
      }),
      "image/webp"
    );
    assert.equal(
      getDefaultGrayscaleOutputMimeType({
        name: "scan.png",
        type: "image/png",
      }),
      "image/png"
    );
  });

  it("normalizes only supported conversion modes", () => {
    for (const mode of grayscaleConversionModes) {
      assert.equal(normalizeGrayscaleConversionMode(mode.mode), mode.mode);
      assert.equal(getGrayscaleModeLabel(mode.mode), mode.label);
    }

    assert.equal(normalizeGrayscaleConversionMode("sepia"), null);
    assert.equal(normalizeGrayscaleConversionMode(""), null);
  });

  it("calculates luminance and average grayscale channels", () => {
    assert.equal(
      calculateGrayscaleChannel({
        red: 100,
        green: 150,
        blue: 200,
        mode: "luminance",
      }),
      143
    );
    assert.equal(
      calculateGrayscaleChannel({
        red: 100,
        green: 150,
        blue: 200,
        mode: "average",
      }),
      150
    );
  });

  it("converts image bytes while preserving alpha", () => {
    const pixels = new Uint8ClampedArray([100, 150, 200, 123, 10, 20, 30, 0]);

    grayscaleImageData(pixels, "average");

    assert.deepEqual(Array.from(pixels), [150, 150, 150, 123, 20, 20, 20, 0]);
  });

  it("creates sanitized output info with the selected format", () => {
    const outputInfo = getGrayscaleOutputInfo({
      file: {
        name: "My color photo!.jpeg",
        type: "image/jpeg",
      },
      mode: "luminance",
      outputMimeType: "image/webp",
    });

    assert.deepEqual(outputInfo, {
      mode: "luminance",
      outputExtension: ".webp",
      outputFileName: "My-color-photo-grayscale.webp",
      outputFormat: grayscaleOutputFormats[2],
      outputMimeType: "image/webp",
      supportedType: grayscaleSupportedFileTypes[1],
    });
  });

  it("rejects unsupported input, output, and mode combinations", () => {
    assert.equal(
      getGrayscaleOutputInfo({
        file: {
          name: "photo.tiff",
          type: "image/tiff",
        },
        mode: "luminance",
        outputMimeType: "image/png",
      }),
      null
    );
    assert.equal(
      getGrayscaleOutputInfo({
        file: {
          name: "photo.jpg",
          type: "image/jpeg",
        },
        mode: "sepia",
        outputMimeType: "image/png",
      }),
      null
    );
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
