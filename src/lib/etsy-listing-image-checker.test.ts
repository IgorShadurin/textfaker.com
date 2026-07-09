import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeEtsyListingImage,
  analyzeEtsyListingImageBatch,
  calculateThumbnailCrop,
  createEtsyListingImageFileName,
  detectEtsyListingImageFileSupport,
  etsyListingFirstImageMinimumPixels,
  etsyListingRecommendedPixels,
  hasAnimatedGifFrames,
} from "./etsy-listing-image-checker";

test("Etsy Listing Image Checker detects supported browser files and Etsy formats", () => {
  const jpg = detectEtsyListingImageFileSupport({
    name: "product-photo.JPG",
    size: 1024,
    type: "image/jpeg",
  } as File);
  assert.equal(jpg.isSupportedForChecking, true);
  assert.equal(jpg.etsyCanAccept, true);

  const webp = detectEtsyListingImageFileSupport({
    name: "product.webp",
    size: 1024,
    type: "image/webp",
  } as File);
  assert.equal(webp.isSupportedForChecking, true);
  assert.equal(webp.etsyCanAccept, false);

  const heic = detectEtsyListingImageFileSupport({
    name: "phone.HEIC",
    size: 1024,
    type: "image/heic",
  } as File);
  assert.equal(heic.etsyCanAccept, true);
  assert.equal(heic.browserCanDecode, false);
});

test("passes a square first listing image that meets Etsy measurable checks", () => {
  const result = analyzeEtsyListingImage({
    fileName: "Handmade Mug Photo.jpg",
    fileSize: 840_000,
    fileType: "image/jpeg",
    height: etsyListingRecommendedPixels,
    imageIndex: 1,
    width: etsyListingRecommendedPixels,
  });

  assert.ok(result);
  assert.equal(result.overallStatus, "pass");
  assert.equal(result.orientation, "square");
  assert.equal(result.aspectRatio, "1:1");
  assert.equal(result.tidyFileName, "listing-01-handmade-mug-photo.jpg");
  assert.match(result.copyText, /Status: Ready/);
});

test("flags first listing photos below 635px and portrait orientation", () => {
  const result = analyzeEtsyListingImage({
    fileName: "tiny.png",
    fileSize: 500_000,
    fileType: "image/png",
    hasTransparency: false,
    height: 900,
    imageIndex: 1,
    width: etsyListingFirstImageMinimumPixels - 1,
  });

  assert.ok(result);
  assert.equal(result.overallStatus, "fail");
  assert.ok(
    result.issues.some((issue) => issue.id === "first-image-too-small")
  );
  assert.ok(
    result.issues.some((issue) => issue.id === "first-image-portrait-warning")
  );
});

test("warns for transparent PNG and unsupported Etsy file extensions", () => {
  const png = analyzeEtsyListingImage({
    fileName: "transparent.png",
    fileSize: 1_500_000,
    fileType: "image/png",
    hasTransparency: true,
    height: 2400,
    imageIndex: 2,
    width: 2400,
  });
  assert.ok(png);
  assert.equal(png.overallStatus, "warn");
  assert.ok(png.issues.some((issue) => issue.id === "transparent-png-warning"));

  const webp = analyzeEtsyListingImage({
    fileName: "listing.webp",
    fileSize: 700_000,
    fileType: "image/webp",
    height: 2400,
    imageIndex: 2,
    width: 2400,
  });
  assert.ok(webp);
  assert.equal(webp.overallStatus, "fail");
  assert.ok(webp.issues.some((issue) => issue.id === "file-type-unsupported"));
});

test("detects animated GIFs from multiple image descriptors", () => {
  const staticGif = new Uint8Array([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0, 0, 0, 0x2c,
  ]);
  const animatedGif = new Uint8Array([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0, 0, 0, 0x2c, 0, 0, 0x2c,
  ]);

  assert.equal(hasAnimatedGifFrames(staticGif), false);
  assert.equal(hasAnimatedGifFrames(animatedGif), true);

  const result = analyzeEtsyListingImage({
    fileName: "animated.gif",
    fileSize: 900_000,
    fileType: "image/gif",
    height: 2400,
    imageIndex: 2,
    isAnimated: true,
    width: 2400,
  });
  assert.ok(result);
  assert.equal(result.overallStatus, "fail");
  assert.ok(result.issues.some((issue) => issue.id === "animated-gif-fail"));
});

test("calculates thumbnail crop retention for 4:3 and square thumbnails", () => {
  const wide = calculateThumbnailCrop(3000, 1000, 1);
  assert.equal(wide.mode, "crop-width");
  assert.equal(wide.keepPercent, 33.3);

  const fourThree = calculateThumbnailCrop(4000, 3000, 4 / 3);
  assert.equal(fourThree.mode, "no-crop");
  assert.equal(fourThree.keepPercent, 100);
});

test("summarizes listing image batches and stable filenames", () => {
  const batch = analyzeEtsyListingImageBatch([
    {
      fileName: "Main Product.JPG",
      fileSize: 500_000,
      fileType: "image/jpeg",
      height: 2400,
      width: 2400,
    },
    {
      fileName: "too small.jpg",
      fileSize: 500_000,
      fileType: "image/jpeg",
      height: 500,
      width: 500,
    },
  ]);

  assert.equal(batch.analyses.length, 2);
  assert.equal(batch.passCount, 1);
  assert.equal(batch.warnCount, 1);
  assert.equal(batch.failCount, 0);
  assert.match(batch.copyText, /Images checked: 2/);
  assert.equal(
    createEtsyListingImageFileName("  Product + Detail!!.PNG", 7),
    "listing-07-product-detail.png"
  );
});
