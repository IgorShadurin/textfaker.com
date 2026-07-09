import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  compareHexHashes,
  createPerceptualHashCopyText,
  detectPerceptualHashFileSupport,
  generatePerceptualHashes,
  getPerceptualHashAcceptValue,
  perceptualHashSupportedFileTypes,
} from "./perceptual-hash-generator";

describe("perceptual hash generator helpers", () => {
  it("builds an accept value from supported browser image types", () => {
    const acceptValue = getPerceptualHashAcceptValue();

    for (const fileType of perceptualHashSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects supported image files by extension or MIME type", () => {
    assert.equal(
      detectPerceptualHashFileSupport({ name: "sample.PNG", type: "" })
        ?.extension,
      ".png"
    );
    assert.equal(
      detectPerceptualHashFileSupport({
        name: "camera-file",
        type: "image/jpeg",
      })?.extension,
      ".jpg"
    );
    assert.equal(
      detectPerceptualHashFileSupport({
        name: "notes.txt",
        type: "text/plain",
      }),
      undefined
    );
  });

  it("generates pHash-style, average hash, and difference hash values", () => {
    const result = generatePerceptualHashes(
      createGradientPixels(16, 16),
      16,
      16
    );

    assert.equal(result.hashes.length, 3);
    assert.deepEqual(
      result.hashes.map((hash) => hash.algorithm),
      ["phash", "ahash", "dhash"]
    );

    for (const hash of result.hashes) {
      assert.equal(hash.bitLength, 64);
      assert.match(hash.hex, /^[0-9A-F]{16}$/);
    }
  });

  it("compares same-length hex hashes with Hamming distance", () => {
    const same = compareHexHashes("ffff", "FFFF");
    const different = compareHexHashes("0000", "FFFF");

    assert.deepEqual(same, {
      ok: true,
      bitLength: 16,
      distance: 0,
      percentDifferent: 0,
      guidance: "Identical hash values for this algorithm and size.",
    });
    assert.equal(different.ok, true);
    assert.equal(different.ok ? different.distance : -1, 16);
    assert.equal(different.ok ? different.percentDifferent : -1, 100);
  });

  it("validates Hamming comparison input", () => {
    assert.equal(compareHexHashes("", "FFFF").ok, false);
    assert.equal(compareHexHashes("GGGG", "FFFF").ok, false);
    assert.equal(compareHexHashes("FFFF", "FFF").ok, false);
  });

  it("creates labeled copy-all text for visible result values", () => {
    const hashes = generatePerceptualHashes(
      createGradientPixels(8, 8),
      8,
      8
    ).hashes;
    const text = createPerceptualHashCopyText({
      compare: compareHexHashes(hashes[0]!.hex, hashes[0]!.hex),
      fileName: "fixture.png",
      fileSize: "256 B",
      hashes,
      height: 8,
      mimeType: "image/png",
      width: 80,
    });

    assert.match(text, /File: fixture\.png/);
    assert.match(text, /pHash-style \(64-bit\): [0-9A-F]{16}/);
    assert.match(text, /Average hash \(64-bit\): [0-9A-F]{16}/);
    assert.match(text, /Difference hash \(64-bit\): [0-9A-F]{16}/);
    assert.match(text, /Hamming distance: 0 of 64 bits/);
  });
});

function createGradientPixels(width: number, height: number) {
  const pixels = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      pixels[index] = Math.round((x / Math.max(1, width - 1)) * 255);
      pixels[index + 1] = Math.round((y / Math.max(1, height - 1)) * 255);
      pixels[index + 2] = Math.round(
        ((x + y) / Math.max(1, width + height - 2)) * 255
      );
      pixels[index + 3] = 255;
    }
  }

  return pixels;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
