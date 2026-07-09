import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  averageColorFinderSupportedFileTypes,
  calculateAverageColor,
  detectAverageColorFinderFileSupport,
  getAverageColorFinderAcceptValue,
  parseHexColor,
  rgbaToCssHsl,
  rgbaToCssRgb,
  rgbaToHex8,
  rgbToHex,
} from "./average-color-finder";

describe("average color finder helpers", () => {
  it("builds an accept value from supported image types", () => {
    const acceptValue = getAverageColorFinderAcceptValue();

    for (const fileType of averageColorFinderSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects image support by extension or MIME type", () => {
    assert.equal(
      detectAverageColorFinderFileSupport({ name: "sample.PNG", type: "" })
        ?.extension,
      ".png"
    );
    assert.equal(
      detectAverageColorFinderFileSupport({
        name: "camera-file",
        type: "image/jpeg",
      })?.extension,
      ".jpg"
    );
    assert.equal(
      detectAverageColorFinderFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("averages opaque image pixels", () => {
    const result = calculateAverageColor(
      new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255]),
      { mode: "ignore-transparent" }
    );

    assert.equal(result?.processedPixels, 3);
    assert.equal(result?.hex, "#555555");
    assert.equal(result?.cssRgb, "rgb(85, 85, 85)");
  });

  it("ignores transparent pixels by default mode", () => {
    const result = calculateAverageColor(
      new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0]),
      { mode: "ignore-transparent" }
    );

    assert.equal(result?.processedPixels, 1);
    assert.equal(result?.skippedTransparentPixels, 1);
    assert.equal(result?.hex, "#FF0000");
  });

  it("can include transparent pixels in the channel average", () => {
    const result = calculateAverageColor(
      new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0]),
      { mode: "include-alpha" }
    );

    assert.equal(result?.processedPixels, 2);
    assert.equal(result?.hex, "#800000");
    assert.equal(result?.hex8, "#80000080");
    assert.equal(result?.cssRgb, "rgba(128, 0, 0, 0.502)");
  });

  it("can composite semi-transparent pixels against a background", () => {
    const result = calculateAverageColor(
      new Uint8ClampedArray([255, 0, 0, 128]),
      {
        mode: "composite",
        compositeColor: { r: 255, g: 255, b: 255, a: 255 },
      }
    );

    assert.equal(result?.hex, "#FF7F7F");
    assert.equal(result?.cssRgb, "rgb(255, 127, 127)");
  });

  it("formats and parses color values", () => {
    const color = { r: 12, g: 128, b: 255, a: 64 };

    assert.equal(rgbToHex(color), "#0C80FF");
    assert.equal(rgbaToHex8(color), "#0C80FF40");
    assert.equal(rgbaToCssRgb(color), "rgba(12, 128, 255, 0.251)");
    assert.equal(rgbaToCssHsl(color), "hsla(211, 100%, 52%, 0.251)");
    assert.deepEqual(parseHexColor("#0c80ff"), {
      r: 12,
      g: 128,
      b: 255,
      a: 255,
    });
    assert.equal(parseHexColor("not-a-color"), null);
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
