import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeVisaPhotoFileSize,
  buildVisaPhotoCopyText,
  createCustomVisaPhotoPreset,
  detectVisaPhotoFileSupport,
  getVisaPhotoPresetById,
  getVisaPhotoRepairRecommendations,
} from "./visa-photo-file-size-checker";

function fileLike(name: string, type: string, size = 1024) {
  return { name, size, type } as File;
}

function requiredPreset(id: string) {
  const preset = getVisaPhotoPresetById(id);
  assert.ok(preset, `Missing preset ${id}`);
  return preset;
}

describe("visa photo file size checker", () => {
  it("detects supported visa photo inputs", () => {
    assert.equal(
      detectVisaPhotoFileSupport(fileLike("photo.jpg", "image/jpeg"))
        .isSupported,
      true
    );
    assert.equal(
      detectVisaPhotoFileSupport(fileLike("photo.jpeg", "")).matchedBy,
      "extension"
    );
    assert.equal(
      detectVisaPhotoFileSupport(fileLike("photo.gif", "image/gif"))
        .isSupported,
      false
    );
    assert.equal(
      detectVisaPhotoFileSupport(fileLike("empty.png", "image/png", 0))
        .isSupported,
      false
    );
  });

  it("passes a measurable U.S. visa upload JPEG", () => {
    const analysis = analyzeVisaPhotoFileSize(requiredPreset("us-visa-dv"), {
      fileName: "visa-photo.jpg",
      fileSize: 238_000,
      fileType: "image/jpeg",
      height: 600,
      width: 600,
    });

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "pass");
    assert.equal(analysis.aspectRatio, "1:1");
    assert.equal(analysis.decimalKb, 238);
    assert.match(buildVisaPhotoCopyText(analysis), /Status: Pass/);
    assert.match(buildVisaPhotoCopyText(analysis), /Decimal KB: 238.0 KB/);
    assert.deepEqual(getVisaPhotoRepairRecommendations(analysis), []);
  });

  it("flags an oversized and non-square U.S. visa file", () => {
    const analysis = analyzeVisaPhotoFileSize(requiredPreset("us-visa-dv"), {
      fileName: "visa-photo.png",
      fileSize: 300_001,
      fileType: "image/png",
      height: 700,
      width: 600,
    });

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "fail");
    assert.ok(
      analysis.checks.some(
        (check) => check.label === "File size" && check.status === "fail"
      )
    );
    assert.ok(
      analysis.checks.some(
        (check) => check.label === "File format" && check.status === "fail"
      )
    );
    assert.ok(
      analysis.checks.some(
        (check) => check.label === "Aspect ratio" && check.status === "fail"
      )
    );
    assert.deepEqual(
      getVisaPhotoRepairRecommendations(analysis).map(
        (recommendation) => recommendation.slug
      ),
      [
        "resize-image-by-pixels",
        "crop-image-by-pixels",
        "png-to-jpg-converter",
        "jpeg-quality-slider-compressor",
      ]
    );
  });

  it("checks India visa minimum and maximum values", () => {
    const tooSmall = analyzeVisaPhotoFileSize(
      requiredPreset("india-online-visa"),
      {
        fileName: "india-visa.jpg",
        fileSize: 9_999,
        fileType: "image/jpeg",
        height: 350,
        width: 350,
      }
    );
    const valid = analyzeVisaPhotoFileSize(
      requiredPreset("india-online-visa"),
      {
        fileName: "india-visa.jpg",
        fileSize: 120_000,
        fileType: "image/jpeg",
        height: 1000,
        width: 1000,
      }
    );

    assert.ok(tooSmall);
    assert.equal(tooSmall.overallStatus, "fail");
    assert.ok(valid);
    assert.equal(valid.overallStatus, "pass");
  });

  it("warns when an Australia photo misses only the preferred dimensions", () => {
    const analysis = analyzeVisaPhotoFileSize(
      requiredPreset("australia-citizenship-online"),
      {
        fileName: "australia-photo.jpg",
        fileSize: 600_000,
        fileType: "image/jpeg",
        height: 1500,
        width: 1100,
      }
    );

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "warn");
    assert.ok(
      analysis.checks.some(
        (check) => check.label === "Pixel dimensions" && check.status === "warn"
      )
    );
    assert.deepEqual(
      getVisaPhotoRepairRecommendations(analysis).map(
        (recommendation) => recommendation.slug
      ),
      ["resize-image-by-pixels"]
    );
  });

  it("builds custom KB, format, dimension, and shape rules", () => {
    const preset = createCustomVisaPhotoPreset({
      allowedFormats: "jpg,png",
      maxHeight: 800,
      maxKb: 200,
      maxWidth: 800,
      minHeight: 500,
      minKb: 50,
      minWidth: 500,
      requireSquare: true,
    });
    const analysis = analyzeVisaPhotoFileSize(preset, {
      fileName: "custom.png",
      fileSize: 120_000,
      fileType: "image/png",
      height: 640,
      width: 640,
    });

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "pass");
    assert.match(
      buildVisaPhotoCopyText(analysis),
      /Preset: Custom visa portal rule/
    );
  });
});
