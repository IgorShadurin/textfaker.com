import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  compositeAlphaOverMatte,
  createRemoveAlphaDownloadName,
  formatRemoveAlphaOutputFormat,
  parseRemoveAlphaMatteColor,
  removeAlphaChannel,
} from "./remove-alpha-channel";

describe("remove alpha channel", () => {
  it("flattens fully transparent, semi-transparent, and opaque pixels", () => {
    const result = compositeAlphaOverMatte(
      new Uint8ClampedArray([255, 0, 0, 0, 0, 0, 255, 128, 10, 20, 30, 255]),
      "#ffffff"
    );

    assert.equal(result.hasUsefulAlpha, true);
    assert.deepEqual(
      Array.from(result.data),
      [255, 255, 255, 255, 127, 127, 255, 255, 10, 20, 30, 255]
    );
  });

  it("uses the selected matte color for transparent pixels", () => {
    const result = compositeAlphaOverMatte(
      new Uint8ClampedArray([200, 100, 50, 0, 200, 100, 50, 128]),
      "#123456"
    );

    assert.deepEqual(
      Array.from(result.data),
      [18, 52, 86, 255, 109, 76, 68, 255]
    );
  });

  it("marks fully opaque inputs as informational", () => {
    const result = removeAlphaChannel({
      buffer: new ArrayBuffer(0),
      fileName: "photo.jpg",
      fileType: "image/jpeg",
      matteColor: "#fff",
      pixels: new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]),
    });

    assert.equal(result.analysis.hasTransparentPixels, false);
    assert.equal(result.flattened.hasUsefulAlpha, false);
    assert.deepEqual(
      Array.from(result.flattened.data),
      [10, 20, 30, 255, 40, 50, 60, 255]
    );
  });

  it("parses short and long HEX matte colors", () => {
    assert.deepEqual(parseRemoveAlphaMatteColor("#abc"), {
      b: 204,
      g: 187,
      hex: "#aabbcc",
      r: 170,
    });
    assert.deepEqual(parseRemoveAlphaMatteColor("001122"), {
      b: 34,
      g: 17,
      hex: "#001122",
      r: 0,
    });
  });

  it("rejects invalid matte colors", () => {
    assert.throws(() => parseRemoveAlphaMatteColor("white"), /HEX/);
    assert.throws(() => parseRemoveAlphaMatteColor("#abcd"), /HEX/);
  });

  it("creates opaque output file names", () => {
    assert.equal(
      createRemoveAlphaDownloadName("transparent.logo.png", "image/png"),
      "transparent.logo-opaque.png"
    );
    assert.equal(
      createRemoveAlphaDownloadName("transparent.logo.png", "image/jpeg"),
      "transparent.logo-opaque.jpg"
    );
  });

  it("formats output labels", () => {
    assert.equal(formatRemoveAlphaOutputFormat("image/png"), "PNG");
    assert.equal(formatRemoveAlphaOutputFormat("image/jpeg"), "JPEG");
  });
});
