import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  compareImageHashes,
  createImageHashCompareCopyText,
  getImageHashCompareAlgorithmLabel,
} from "./image-hash-compare";

describe("image hash compare helpers", () => {
  it("compares two equal 64-bit pHash hex values", () => {
    const result = compareImageHashes({
      algorithm: "phash",
      firstHash: "A07AE50F5209DF6B",
      secondHash: "a07a e50f 5209 df6b",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.algorithmLabel, "pHash");
    assert.equal(result.bitLength, 64);
    assert.equal(result.distance, 0);
    assert.equal(result.percentDifferent, 0);
    assert.equal(result.similarityPercent, 100);
    assert.equal(result.verdict.label, "Exact hash match");
    assert.equal(result.first.normalized, "A07AE50F5209DF6B");
  });

  it("calculates Hamming distance for changed hex bits", () => {
    const result = compareImageHashes({
      algorithm: "dhash",
      firstHash: "0000000000000000",
      secondHash: "000000000000000F",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.distance, 4);
    assert.equal(result.percentDifferent, 6.25);
    assert.equal(result.similarityPercent, 93.75);
    assert.equal(result.verdict.tone, "close");
  });

  it("supports explicit binary hash input", () => {
    const result = compareImageHashes({
      algorithm: "ahash",
      firstHash: "0b11110000",
      secondHash: "0b11001100",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.bitLength, 8);
    assert.equal(result.distance, 4);
    assert.equal(result.first.format, "binary");
    assert.equal(result.second.format, "binary");
  });

  it("rejects unequal bit lengths", () => {
    const result = compareImageHashes({
      algorithm: "phash",
      firstHash: "FFFF",
      secondHash: "FFFFFFFF",
    });

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.match(result.error, /same bit length/i);
  });

  it("rejects invalid hash characters", () => {
    const result = compareImageHashes({
      algorithm: "dhash",
      firstHash: "not-a-hash",
      secondHash: "FFFFFFFFFFFFFFFF",
    });

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.match(result.error, /hexadecimal/i);
  });

  it("creates labeled copy text", () => {
    const result = compareImageHashes({
      algorithm: "phash",
      firstHash: "A07AE50F5209DF6B",
      secondHash: "A07AE50F5209DF6B",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    const copyText = createImageHashCompareCopyText(result);
    assert.match(copyText, /Algorithm: pHash/);
    assert.match(copyText, /Hamming distance: 0 of 64 bits/);
    assert.match(copyText, /Similarity score: 100.0%/);
  });

  it("formats algorithm labels", () => {
    assert.equal(getImageHashCompareAlgorithmLabel("ahash"), "aHash");
    assert.equal(getImageHashCompareAlgorithmLabel("dhash"), "dHash");
    assert.equal(getImageHashCompareAlgorithmLabel("phash"), "pHash");
  });
});
