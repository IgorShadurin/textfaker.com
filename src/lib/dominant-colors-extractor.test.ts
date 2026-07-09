import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectDominantColorsFileSupport,
  extractDominantColorsFromPixels,
  getDominantColorsAcceptValue,
} from "./dominant-colors-extractor";

describe("dominant colors extractor helpers", () => {
  it("builds an accept value for browser-decodable image types", () => {
    const acceptValue = getDominantColorsAcceptValue();

    assert.match(acceptValue, /\.jpg/);
    assert.match(acceptValue, /image\/png/);
    assert.match(acceptValue, /image\/webp/);
  });

  it("detects supported files by extension or MIME type", () => {
    assert.equal(
      detectDominantColorsFileSupport({ name: "brand.PNG", type: "" })
        ?.extension,
      ".png"
    );
    assert.equal(
      detectDominantColorsFileSupport({
        name: "upload",
        type: "image/avif",
      })?.extension,
      ".avif"
    );
    assert.equal(
      detectDominantColorsFileSupport({
        name: "document.pdf",
        type: "application/pdf",
      }),
      undefined
    );
  });

  it("ranks quantized swatches by pixel share", () => {
    const pixels = new Uint8ClampedArray([
      255, 0, 0, 255, 252, 3, 2, 255, 0, 0, 255, 255, 0, 255, 0, 0,
    ]);

    const swatches = extractDominantColorsFromPixels(pixels, {
      maxColors: 3,
      quantizationBits: 4,
    });

    assert.equal(swatches.length, 2);
    assert.equal(swatches[0]?.hex, "#FE0201");
    assert.equal(swatches[0]?.percentage, 66.7);
    assert.equal(swatches[1]?.hex, "#0000FF");
    assert.equal(swatches[1]?.percentage, 33.3);
  });

  it("returns an empty result when every pixel is transparent", () => {
    const pixels = new Uint8ClampedArray([255, 0, 0, 0, 0, 255, 0, 0]);

    assert.deepEqual(extractDominantColorsFromPixels(pixels), []);
  });
});
