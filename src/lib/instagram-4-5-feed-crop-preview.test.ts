import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildInstagram45CopyText,
  buildInstagram45FileName,
  createInstagram45CropResult,
} from "./instagram-4-5-feed-crop-preview";

describe("instagram 4:5 feed crop preview helpers", () => {
  it("calculates a centered landscape crop with exact hidden side pixels", () => {
    const result = createInstagram45CropResult({
      fileName: "Campaign Landscape.JPG",
      sourceHeight: 1200,
      sourceWidth: 1600,
    });

    assert.equal(result.status, "crop-needed");
    assert.deepEqual(result.crop, {
      height: 1200,
      width: 960,
      x: 320,
      y: 0,
    });
    assert.deepEqual(result.removed, {
      bottom: 0,
      left: 320,
      right: 320,
      top: 0,
    });
    assert.equal(result.cropLossPercent, 40);
    assert.equal(result.outputWidth, 1080);
    assert.equal(result.outputHeight, 1350);
    assert.equal(result.fileName, "campaign-landscape-instagram-4x5.jpg");
  });

  it("moves a portrait crop with the focal point while keeping bounds deterministic", () => {
    const topResult = createInstagram45CropResult({
      focalY: 0,
      sourceHeight: 2000,
      sourceWidth: 1000,
    });
    const bottomResult = createInstagram45CropResult({
      focalY: 1,
      sourceHeight: 2000,
      sourceWidth: 1000,
    });

    assert.deepEqual(topResult.crop, {
      height: 1250,
      width: 1000,
      x: 0,
      y: 0,
    });
    assert.deepEqual(bottomResult.crop, {
      height: 1250,
      width: 1000,
      x: 0,
      y: 750,
    });
    assert.equal(bottomResult.removed.top, 750);
    assert.equal(bottomResult.removed.bottom, 0);
  });

  it("reports exact 4:5 images without crop loss", () => {
    const result = createInstagram45CropResult({
      sourceHeight: 1350,
      sourceWidth: 1080,
    });

    assert.equal(result.status, "already-4-5");
    assert.equal(result.cropLossPercent, 0);
    assert.deepEqual(result.crop, {
      height: 1350,
      width: 1080,
      x: 0,
      y: 0,
    });
    assert.ok(result.validationMessages[0].includes("already matches 4:5"));
  });

  it("keeps the full source in padding mode and builds labeled copy text", () => {
    const result = createInstagram45CropResult({
      fileName: "Tall Story.png",
      mode: "pad",
      outputMimeType: "image/png",
      outputWidth: 1440,
      sourceHeight: 2000,
      sourceWidth: 1000,
    });

    assert.equal(result.status, "pad-needed");
    assert.equal(result.cropLossPercent, 0);
    assert.deepEqual(result.crop, {
      height: 2000,
      width: 1000,
      x: 0,
      y: 0,
    });
    assert.equal(result.outputWidth, 1440);
    assert.equal(result.outputHeight, 1800);
    assert.equal(result.fileName, "tall-story-instagram-4x5.png");
    assert.equal(
      buildInstagram45FileName("Launch Creative.webp", "image/webp"),
      "launch-creative-instagram-4x5.webp"
    );

    const copyText = buildInstagram45CopyText(result);
    assert.match(copyText, /Source width: 1000px/);
    assert.match(copyText, /Output height: 1800px/);
    assert.match(copyText, /Validation: Padding mode preserves/);
  });
});
