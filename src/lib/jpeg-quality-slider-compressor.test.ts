import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateJpegQualitySavings,
  detectJpegQualitySliderFileSupport,
  getJpegQualitySliderAcceptValue,
  getJpegQualitySliderOutputInfo,
  jpegQualitySliderDefaultQuality,
  jpegQualitySliderMaxQuality,
  jpegQualitySliderMinQuality,
  jpegQualitySliderSupportedFileTypes,
  normalizeJpegQualityPercent,
} from "./jpeg-quality-slider-compressor";

describe("jpeg quality slider compressor helpers", () => {
  it("builds an accept value from supported extensions and MIME types", () => {
    const acceptValue = getJpegQualitySliderAcceptValue();

    for (const fileType of jpegQualitySliderSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects support by extension or MIME type", () => {
    assert.equal(
      detectJpegQualitySliderFileSupport({
        name: "photo.JFIF",
        type: "",
      })?.extension,
      ".jfif"
    );
    assert.equal(
      detectJpegQualitySliderFileSupport({
        name: "camera-file",
        type: "image/jpeg",
      })?.extension,
      ".jpg"
    );
    assert.equal(
      detectJpegQualitySliderFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("normalizes quality values to the supported slider range", () => {
    assert.equal(normalizeJpegQualityPercent(0), jpegQualitySliderMinQuality);
    assert.equal(normalizeJpegQualityPercent(101), jpegQualitySliderMaxQuality);
    assert.equal(
      normalizeJpegQualityPercent(Number.NaN),
      jpegQualitySliderDefaultQuality
    );
    assert.equal(normalizeJpegQualityPercent(62.6), 63);
  });

  it("creates a sanitized JPEG output file name", () => {
    const outputInfo = getJpegQualitySliderOutputInfo({
      file: {
        name: "My camera photo!.jpeg",
        type: "image/jpeg",
      },
      qualityPercent: 72,
    });

    assert.deepEqual(outputInfo, {
      outputExtension: ".jpg",
      outputFileName: "My-camera-photo-quality-72.jpg",
      outputMimeType: "image/jpeg",
      quality: 0.72,
      qualityPercent: 72,
      supportedType: jpegQualitySliderSupportedFileTypes[1],
    });
  });

  it("returns null output info for unsupported input files", () => {
    assert.equal(
      getJpegQualitySliderOutputInfo({
        file: {
          name: "photo.tiff",
          type: "image/tiff",
        },
        qualityPercent: 75,
      }),
      null
    );
  });

  it("calculates positive savings and larger-output deltas", () => {
    assert.deepEqual(
      calculateJpegQualitySavings({
        inputSize: 1000,
        outputSize: 650,
      }),
      {
        grewBytes: 0,
        grewPercent: 0,
        isSmaller: true,
        savingsBytes: 350,
        savingsPercent: 35,
      }
    );

    assert.deepEqual(
      calculateJpegQualitySavings({
        inputSize: 1000,
        outputSize: 1200,
      }),
      {
        grewBytes: 200,
        grewPercent: 20,
        isSmaller: false,
        savingsBytes: 0,
        savingsPercent: 0,
      }
    );
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
