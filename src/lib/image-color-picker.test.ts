import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clampImageCoordinate,
  detectImageColorPickerFileSupport,
  getImageColorPickerAcceptValue,
  imageColorPickerSupportedFileTypes,
  rgbToHex,
  rgbaToCssHsl,
  rgbaToCssRgb,
  rgbaToHex8,
  rgbaToHsl,
} from "./image-color-picker";

describe("image color picker helpers", () => {
  it("builds an accept value from supported extensions and MIME types", () => {
    const acceptValue = getImageColorPickerAcceptValue();

    for (const fileType of imageColorPickerSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects image support by extension or MIME type", () => {
    assert.equal(
      detectImageColorPickerFileSupport({
        name: "palette.PNG",
        type: "",
      })?.extension,
      ".png"
    );
    assert.equal(
      detectImageColorPickerFileSupport({
        name: "camera-file",
        type: "image/jpeg",
      })?.extension,
      ".jpg"
    );
    assert.equal(
      detectImageColorPickerFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("clamps sampled coordinates to the source pixel grid", () => {
    assert.equal(clampImageCoordinate(10.9, 100), 10);
    assert.equal(clampImageCoordinate(-4, 100), 0);
    assert.equal(clampImageCoordinate(100, 100), 99);
    assert.equal(clampImageCoordinate(Number.NaN, 100), 0);
  });

  it("formats RGB colors as HEX and CSS rgb()", () => {
    const color = { r: 12, g: 128, b: 255, a: 255 };

    assert.equal(rgbToHex(color), "#0C80FF");
    assert.equal(rgbaToHex8(color), "#0C80FFFF");
    assert.equal(rgbaToCssRgb(color), "rgb(12, 128, 255)");
  });

  it("formats transparent colors as HEX8 and CSS rgba()", () => {
    const color = { r: 255, g: 0, b: 128, a: 128 };

    assert.equal(rgbaToHex8(color), "#FF008080");
    assert.equal(rgbaToCssRgb(color), "rgba(255, 0, 128, 0.502)");
  });

  it("converts RGB to HSL and CSS hsl()", () => {
    assert.deepEqual(rgbaToHsl({ r: 255, g: 0, b: 0, a: 255 }), {
      h: 0,
      s: 100,
      l: 50,
      a: 255,
    });
    assert.equal(
      rgbaToCssHsl({ r: 102, g: 205, b: 170, a: 255 }),
      "hsl(160, 51%, 60%)"
    );
    assert.equal(
      rgbaToCssHsl({ r: 255, g: 255, b: 255, a: 64 }),
      "hsla(0, 0%, 100%, 0.251)"
    );
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
