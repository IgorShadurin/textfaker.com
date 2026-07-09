import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzePassportPhotoSize,
  buildPassportPhotoCopyText,
  detectPassportPhotoFileSupport,
  getPassportPhotoPresetById,
  getPassportPhotoRepairRecommendations,
  parsePassportPhotoDensity,
} from "./passport-photo-size-checker";

function fileLike(name: string, type: string, size = 1024) {
  return { name, size, type } as File;
}

function requiredPreset(id: string) {
  const preset = getPassportPhotoPresetById(id);
  assert.ok(preset, `Missing preset ${id}`);
  return preset;
}

describe("passport photo size checker", () => {
  it("detects supported passport photo inputs", () => {
    assert.equal(
      detectPassportPhotoFileSupport(fileLike("photo.jpg", "image/jpeg"))
        .isSupported,
      true
    );
    assert.equal(
      detectPassportPhotoFileSupport(fileLike("photo.jpeg", "")).matchedBy,
      "extension"
    );
    assert.equal(
      detectPassportPhotoFileSupport(fileLike("photo.gif", "image/gif"))
        .isSupported,
      false
    );
    assert.equal(
      detectPassportPhotoFileSupport(fileLike("empty.png", "image/png", 0))
        .isSupported,
      false
    );
  });

  it("passes a measurable US digital JPEG", () => {
    const analysis = analyzePassportPhotoSize(requiredPreset("us-digital"), {
      density: { source: "jfif", xDpi: 300, yDpi: 300 },
      fileName: "passport.jpg",
      fileSize: 200 * 1024,
      fileType: "image/jpeg",
      headMarker: { crownY: 160, chinY: 520 },
      height: 600,
      width: 600,
    });

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "pass");
    assert.equal(analysis.aspectRatio, "1:1");
    assert.equal(analysis.printSizeLabel, "2.00 x 2.00 in (50.8 x 50.8 mm)");
    assert.equal(analysis.headHeightLabel, "60.0% of image height");
    assert.match(buildPassportPhotoCopyText(analysis), /Status: Pass/);
    assert.deepEqual(getPassportPhotoRepairRecommendations(analysis), []);
  });

  it("flags wrong aspect ratio and file size for US digital preset", () => {
    const analysis = analyzePassportPhotoSize(requiredPreset("us-digital"), {
      fileName: "portrait.png",
      fileSize: 25 * 1024,
      fileType: "image/png",
      height: 810,
      width: 630,
    });

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "fail");
    assert.ok(
      analysis.checks.some(
        (check) => check.label === "Aspect ratio" && check.status === "fail"
      )
    );
    assert.ok(
      analysis.checks.some(
        (check) => check.label === "File format" && check.status === "fail"
      )
    );
  });

  it("recommends repair tools for failed passport photo checks", () => {
    const analysis = analyzePassportPhotoSize(requiredPreset("us-digital"), {
      fileName: "portrait.png",
      fileSize: 25 * 1024,
      fileType: "image/png",
      height: 810,
      width: 630,
    });

    assert.ok(analysis);
    const slugs = getPassportPhotoRepairRecommendations(analysis).map(
      (recommendation) => recommendation.slug
    );
    assert.deepEqual(slugs.slice(0, 3), [
      "resize-image-by-pixels",
      "png-to-jpg-converter",
      "jpeg-quality-slider-compressor",
    ]);
  });

  it("recommends the head-size ruler when head height fails", () => {
    const analysis = analyzePassportPhotoSize(requiredPreset("us-digital"), {
      density: { source: "jfif", xDpi: 300, yDpi: 300 },
      fileName: "passport.jpg",
      fileSize: 200 * 1024,
      fileType: "image/jpeg",
      headMarker: { crownY: 20, chinY: 120 },
      height: 600,
      width: 600,
    });

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "fail");
    assert.ok(
      getPassportPhotoRepairRecommendations(analysis).some(
        (recommendation) =>
          recommendation.slug === "passport-photo-head-size-ruler"
      )
    );
  });

  it("calculates physical head height for print presets", () => {
    const analysis = analyzePassportPhotoSize(requiredPreset("uk-print"), {
      fileName: "uk-passport.jpg",
      fileSize: 180 * 1024,
      fileType: "image/jpeg",
      headMarker: { crownY: 130, chinY: 790 },
      height: 900,
      width: 700,
    });

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "warn");
    assert.equal(analysis.headHeightLabel, "33 mm");
    assert.ok(
      analysis.checks.some(
        (check) => check.label === "Head height" && check.status === "pass"
      )
    );
    assert.ok(
      getPassportPhotoRepairRecommendations(analysis).some(
        (recommendation) =>
          recommendation.slug === "application-photo-dpi-size-fixer"
      )
    );
  });

  it("parses JPEG JFIF DPI metadata", () => {
    const bytes = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x02, 0x01, 0x01, 0x2c, 0x01, 0x2c, 0x00, 0x00,
    ]);

    assert.deepEqual(parsePassportPhotoDensity(bytes.buffer), {
      source: "jfif",
      xDpi: 300,
      yDpi: 300,
    });
  });

  it("parses PNG pHYs density metadata", () => {
    const bytes = new Uint8Array(45);
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    bytes.set([0x00, 0x00, 0x00, 0x09], 8);
    bytes.set([0x70, 0x48, 0x59, 0x73], 12);
    bytes.set([0x00, 0x00, 0x2e, 0x23], 16);
    bytes.set([0x00, 0x00, 0x2e, 0x23], 20);
    bytes[24] = 1;

    assert.deepEqual(parsePassportPhotoDensity(bytes.buffer), {
      source: "png",
      xDpi: 300,
      yDpi: 300,
    });
  });
});
