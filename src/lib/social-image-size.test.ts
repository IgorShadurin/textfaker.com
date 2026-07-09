import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeSocialImageSize,
  detectSocialImageSizeFileSupport,
  formatSocialImageAspectRatio,
  getSocialImageSizeAcceptValue,
  getSocialImageSizePlatformBySlug,
  getSocialImageSizeRecommendation,
  getSocialImageSizeRepairRecommendations,
  getSocialImageSizeStatusLabel,
  socialImageSizePlatforms,
  socialImageSizeSupportedFileTypes,
} from "./social-image-size";

describe("social image size helpers", () => {
  it("defines at least 10 separate social network tools", () => {
    assert.ok(socialImageSizePlatforms.length >= 10);
    assert.equal(
      new Set(socialImageSizePlatforms.map((platform) => platform.slug)).size,
      socialImageSizePlatforms.length
    );
    assert.ok(getSocialImageSizePlatformBySlug("instagram-image-size-checker"));
    assert.ok(getSocialImageSizePlatformBySlug("reddit-image-size-checker"));
  });

  it("builds an accept value from supported extensions and MIME types", () => {
    const acceptValue = getSocialImageSizeAcceptValue();

    for (const fileType of socialImageSizeSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.mimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects supported social image files by extension or MIME type", () => {
    assert.equal(
      detectSocialImageSizeFileSupport({
        name: "post.WEBP",
        type: "",
      })?.extension,
      ".webp"
    );
    assert.equal(
      detectSocialImageSizeFileSupport({
        name: "creative",
        type: "image/png",
      })?.extension,
      ".png"
    );
    assert.equal(
      detectSocialImageSizeFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("marks an exact platform slot match", () => {
    const instagram = requiredPlatform("instagram-image-size-checker");
    const analysis = analyzeSocialImageSize(instagram, {
      fileName: "square.png",
      fileSize: 1024,
      fileType: "image/png",
      height: 1080,
      width: 1080,
    });

    assert.equal(analysis.bestFit.slot.id, "feed-square");
    assert.equal(analysis.bestFit.status, "exact");
    assert.equal(
      getSocialImageSizeStatusLabel(analysis.bestFit.status),
      "Exact"
    );
    assert.deepEqual(getSocialImageSizeRepairRecommendations(analysis), []);
  });

  it("marks larger same-aspect images as ready", () => {
    const youtube = requiredPlatform("youtube-image-size-checker");
    const analysis = analyzeSocialImageSize(youtube, {
      fileName: "thumbnail.jpg",
      fileSize: 2048,
      fileType: "image/jpeg",
      height: 1080,
      width: 1920,
    });

    assert.equal(analysis.bestFit.slot.id, "video-thumbnail");
    assert.equal(analysis.bestFit.status, "ready");
    assert.deepEqual(
      getSocialImageSizeRepairRecommendations(analysis).map(
        (recommendation) => recommendation.slug
      ),
      ["resize-image-by-pixels"]
    );
  });

  it("marks same-aspect smaller images as low resolution", () => {
    const pinterest = requiredPlatform("pinterest-image-size-checker");
    const analysis = analyzeSocialImageSize(pinterest, {
      fileName: "pin.jpg",
      fileSize: 1024,
      fileType: "image/jpeg",
      height: 750,
      width: 500,
    });

    assert.equal(analysis.bestFit.slot.id, "standard-pin");
    assert.equal(analysis.bestFit.status, "low-resolution");
    assert.match(
      getSocialImageSizeRecommendation(analysis.bestFit),
      /1000 x 1500/
    );
  });

  it("marks close but nonmatching aspect ratios as crop risk", () => {
    const x = requiredPlatform("x-twitter-image-size-checker");
    const analysis = analyzeSocialImageSize(x, {
      fileName: "header.jpg",
      fileSize: 1024,
      fileType: "image/jpeg",
      height: 520,
      width: 1500,
    });

    assert.equal(analysis.bestFit.slot.id, "header-photo");
    assert.equal(analysis.bestFit.status, "crop-risk");
    assert.deepEqual(
      getSocialImageSizeRepairRecommendations(analysis).map(
        (recommendation) => recommendation.slug
      ),
      [
        "crop-image-by-pixels",
        "add-padding-to-image",
        "resize-image-by-pixels",
      ]
    );
  });

  it("formats target aspect ratios from slot dimensions", () => {
    assert.equal(formatSocialImageAspectRatio(1080, 1920), "9:16");
    assert.equal(formatSocialImageAspectRatio(1200, 630), "1.9:1");
    assert.equal(formatSocialImageAspectRatio(1200, 628), "1.91:1");
  });
});

function requiredPlatform(slug: string) {
  const platform = getSocialImageSizePlatformBySlug(slug);
  assert.ok(platform);
  return platform;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
