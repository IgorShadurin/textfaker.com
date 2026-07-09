import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createImageToVideoCopyText,
  detectImageToVideoFileSupport,
  formatImageToVideoBytes,
  formatImageToVideoDuration,
  getImageToVideoAcceptValue,
  getImageToVideoOutputFileName,
  getImageToVideoTotalDuration,
  getSupportedImageToVideoFormats,
  imageToVideoFormatCandidates,
  imageToVideoSupportedFileTypes,
  validateImageToVideoSettings,
} from "./image-to-video-maker";

describe("image to video maker helpers", () => {
  it("builds an accept value from supported extensions and MIME types", () => {
    const acceptValue = getImageToVideoAcceptValue();

    for (const fileType of imageToVideoSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects supported files by extension or MIME type", () => {
    assert.equal(
      detectImageToVideoFileSupport({ name: "slide.SVG", type: "" })?.extension,
      ".svg"
    );
    assert.equal(
      detectImageToVideoFileSupport({ name: "camera-file", type: "image/png" })
        ?.extension,
      ".png"
    );
    assert.equal(
      detectImageToVideoFileSupport({
        name: "notes.txt",
        type: "text/plain",
      }),
      undefined
    );
  });

  it("filters recorder formats with a supplied support probe", () => {
    const supported = getSupportedImageToVideoFormats(
      (mimeType) => mimeType === "video/webm;codecs=vp8"
    );

    assert.deepEqual(supported, [imageToVideoFormatCandidates[1]]);
  });

  it("validates settings ranges and relationships", () => {
    const validSettings = {
      backgroundColor: "#102030",
      durationPerImage: 2,
      fadeSeconds: 0.5,
      fitMode: "contain" as const,
      fps: 24,
      height: 720,
      mimeType: "video/webm",
      width: 1280,
    };

    assert.deepEqual(validateImageToVideoSettings(validSettings), []);
    assert.deepEqual(
      validateImageToVideoSettings({
        ...validSettings,
        durationPerImage: 1,
        fadeSeconds: 1,
      }),
      ["Keep the fade shorter than the duration per image."]
    );
    assert.ok(
      validateImageToVideoSettings({
        ...validSettings,
        backgroundColor: "white",
        fps: 120,
      }).length >= 2
    );
  });

  it("formats output names, durations, and file sizes", () => {
    assert.equal(
      getImageToVideoOutputFileName({
        firstFileName: "Summer photos!.jpg",
        format: imageToVideoFormatCandidates[2],
      }),
      "Summer-photos-image-video.webm"
    );
    assert.equal(formatImageToVideoDuration(75.5), "1 min 15.5 sec");
    assert.equal(formatImageToVideoBytes(1536), "1.5 KB");
  });

  it("creates a copy-all summary for generated video results", () => {
    const copyText = createImageToVideoCopyText({
      fileName: "slides-image-video.webm",
      format: imageToVideoFormatCandidates[2],
      imageCount: 3,
      inputFileNames: ["one.jpg", "two.png", "three.webp"],
      outputSize: 2048,
      settings: {
        backgroundColor: "#102030",
        durationPerImage: 1.5,
        fadeSeconds: 0.25,
        fitMode: "cover",
        fps: 12,
        height: 720,
        mimeType: "video/webm",
        width: 1280,
      },
      totalDuration: getImageToVideoTotalDuration({
        durationPerImage: 1.5,
        imageCount: 3,
      }),
    });

    assert.match(copyText, /Tool: Image to Video Maker/);
    assert.match(copyText, /Images: 3/);
    assert.match(copyText, /Total duration: 4.5 sec/);
    assert.match(copyText, /Transition: Fade 0.25 sec/);
    assert.match(copyText, /Output size: 2 KB/);
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
