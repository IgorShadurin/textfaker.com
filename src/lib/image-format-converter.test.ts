import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  avifToPngConverterSourceTypes,
  createImageFormatConverterCopyText,
  createAvifToPngConverterOutputContract,
  createHeicToJpgConverterOutputContract,
  createImageFormatConverterOutputContract,
  createJpgToPngConverterOutputContract,
  createJpgToWebpConverterOutputContract,
  createPngToJpgConverterOutputContract,
  createPngToWebpConverterOutputContract,
  createWebpToJpgConverterOutputContract,
  createWebpToPngConverterOutputContract,
  detectImageFormatConverterSourceType,
  formatImageFormatConverterBytes,
  formatImageFormatConverterSizeDelta,
  getImageFormatConverterAcceptValue,
  heicToJpgConverterSourceTypes,
  imageFormatConverterSourceTypes,
  imageFormatConverterTargetFormats,
  jpgToPngConverterSourceTypes,
  jpgToWebpConverterSourceTypes,
  pngToJpgConverterSourceTypes,
  pngToWebpConverterSourceTypes,
  sanitizeImageFormatConverterBaseName,
  validateImageFormatConverterOutput,
  webpToJpgConverterSourceTypes,
  webpToPngConverterSourceTypes,
} from "./image-format-converter";

describe("image format converter helpers", () => {
  it("builds an accept value from source extensions and MIME types", () => {
    const acceptValue = getImageFormatConverterAcceptValue();

    for (const sourceType of imageFormatConverterSourceTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(sourceType.extension)));
      for (const mimeType of sourceType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("builds a JPEG-only accept value for the JPG to PNG converter", () => {
    const acceptValue = getImageFormatConverterAcceptValue(
      jpgToPngConverterSourceTypes
    );

    assert.match(acceptValue, /\.jpg/);
    assert.match(acceptValue, /\.jpeg/);
    assert.match(acceptValue, /\.jfif/);
    assert.match(acceptValue, /image\/jpeg/);
    assert.doesNotMatch(acceptValue, /\.png/);
    assert.doesNotMatch(acceptValue, /image\/webp/);
  });

  it("builds a JPEG-only accept value for the JPG to WebP converter", () => {
    const acceptValue = getImageFormatConverterAcceptValue(
      jpgToWebpConverterSourceTypes
    );

    assert.match(acceptValue, /\.jpg/);
    assert.match(acceptValue, /\.jpeg/);
    assert.match(acceptValue, /\.jfif/);
    assert.match(acceptValue, /image\/jpeg/);
    assert.doesNotMatch(acceptValue, /\.png/);
    assert.doesNotMatch(acceptValue, /image\/webp/);
  });

  it("builds a PNG-only accept value for the PNG to JPG converter", () => {
    const acceptValue = getImageFormatConverterAcceptValue(
      pngToJpgConverterSourceTypes
    );

    assert.match(acceptValue, /\.png/);
    assert.match(acceptValue, /image\/png/);
    assert.doesNotMatch(acceptValue, /\.jpg/);
    assert.doesNotMatch(acceptValue, /image\/jpeg/);
    assert.doesNotMatch(acceptValue, /\.webp/);
  });

  it("builds a PNG-only accept value for the PNG to WebP converter", () => {
    const acceptValue = getImageFormatConverterAcceptValue(
      pngToWebpConverterSourceTypes
    );

    assert.match(acceptValue, /\.png/);
    assert.match(acceptValue, /image\/png/);
    assert.doesNotMatch(acceptValue, /\.jpg/);
    assert.doesNotMatch(acceptValue, /image\/jpeg/);
    assert.doesNotMatch(acceptValue, /\.webp/);
  });

  it("builds a WebP-only accept value for the WebP to JPG converter", () => {
    const acceptValue = getImageFormatConverterAcceptValue(
      webpToJpgConverterSourceTypes
    );

    assert.match(acceptValue, /\.webp/);
    assert.match(acceptValue, /image\/webp/);
    assert.doesNotMatch(acceptValue, /\.png/);
    assert.doesNotMatch(acceptValue, /\.jpg/);
    assert.doesNotMatch(acceptValue, /image\/jpeg/);
  });

  it("builds a WebP-only accept value for the WebP to PNG converter", () => {
    const acceptValue = getImageFormatConverterAcceptValue(
      webpToPngConverterSourceTypes
    );

    assert.match(acceptValue, /\.webp/);
    assert.match(acceptValue, /image\/webp/);
    assert.doesNotMatch(acceptValue, /\.png/);
    assert.doesNotMatch(acceptValue, /\.jpg/);
    assert.doesNotMatch(acceptValue, /image\/jpeg/);
  });

  it("builds an AVIF-only accept value for the AVIF to PNG converter", () => {
    const acceptValue = getImageFormatConverterAcceptValue(
      avifToPngConverterSourceTypes
    );

    assert.match(acceptValue, /\.avif/);
    assert.match(acceptValue, /image\/avif/);
    assert.doesNotMatch(acceptValue, /\.png/);
    assert.doesNotMatch(acceptValue, /\.webp/);
    assert.doesNotMatch(acceptValue, /image\/jpeg/);
  });

  it("builds a HEIC and HEIF accept value for the HEIC to JPG converter", () => {
    const acceptValue = getImageFormatConverterAcceptValue(
      heicToJpgConverterSourceTypes
    );

    assert.match(acceptValue, /\.heic/);
    assert.match(acceptValue, /\.heif/);
    assert.match(acceptValue, /image\/heic/);
    assert.match(acceptValue, /image\/heif/);
    assert.match(acceptValue, /image\/heic-sequence/);
    assert.match(acceptValue, /image\/heif-sequence/);
    assert.doesNotMatch(acceptValue, /\.png/);
    assert.doesNotMatch(acceptValue, /\.webp/);
  });

  it("detects source support by extension or MIME type", () => {
    assert.equal(
      detectImageFormatConverterSourceType({
        name: "photo.AVIF",
        size: 100,
        type: "",
      })?.extension,
      ".avif"
    );
    assert.equal(
      detectImageFormatConverterSourceType({
        name: "upload",
        size: 100,
        type: "image/webp",
      })?.extension,
      ".webp"
    );
    assert.equal(
      detectImageFormatConverterSourceType({
        name: "archive.zip",
        size: 100,
        type: "application/zip",
      }),
      undefined
    );
  });

  it("creates deterministic output contracts", () => {
    const contract = createImageFormatConverterOutputContract({
      file: {
        name: " My Product Photo!.jpeg",
        size: 2048,
        type: "image/jpeg",
      },
      targetMimeType: "image/webp",
    });

    assert.deepEqual(contract, {
      fileName: "My-Product-Photo.converted.webp",
      format: imageFormatConverterTargetFormats[2],
      mimeType: "image/webp",
    });
  });

  it("creates a locked JPG to PNG output contract", () => {
    const contract = createJpgToPngConverterOutputContract({
      name: "campaign photo.jpeg",
      size: 2048,
      type: "image/jpeg",
    });

    assert.deepEqual(contract, {
      fileName: "campaign-photo.converted.png",
      format: imageFormatConverterTargetFormats[0],
      mimeType: "image/png",
    });

    assert.equal(
      createJpgToPngConverterOutputContract({
        name: "graphic.png",
        size: 2048,
        type: "image/png",
      }),
      null
    );
  });

  it("creates a locked JPG to WebP output contract", () => {
    const contract = createJpgToWebpConverterOutputContract({
      name: "hero photo.jpeg",
      size: 2048,
      type: "image/jpeg",
    });

    assert.deepEqual(contract, {
      fileName: "hero-photo.converted.webp",
      format: imageFormatConverterTargetFormats[2],
      mimeType: "image/webp",
    });

    assert.equal(
      createJpgToWebpConverterOutputContract({
        name: "graphic.png",
        size: 2048,
        type: "image/png",
      }),
      null
    );
  });

  it("creates a locked PNG to JPG output contract", () => {
    const contract = createPngToJpgConverterOutputContract({
      name: "transparent logo.png",
      size: 2048,
      type: "image/png",
    });

    assert.deepEqual(contract, {
      fileName: "transparent-logo.converted.jpg",
      format: imageFormatConverterTargetFormats[1],
      mimeType: "image/jpeg",
    });

    assert.equal(
      createPngToJpgConverterOutputContract({
        name: "photo.jpg",
        size: 2048,
        type: "image/jpeg",
      }),
      null
    );
  });

  it("creates a locked PNG to WebP output contract", () => {
    const contract = createPngToWebpConverterOutputContract({
      name: "transparent logo.png",
      size: 2048,
      type: "image/png",
    });

    assert.deepEqual(contract, {
      fileName: "transparent-logo.converted.webp",
      format: imageFormatConverterTargetFormats[2],
      mimeType: "image/webp",
    });

    assert.equal(
      createPngToWebpConverterOutputContract({
        name: "photo.jpg",
        size: 2048,
        type: "image/jpeg",
      }),
      null
    );
  });

  it("creates a locked WebP to JPG output contract", () => {
    const contract = createWebpToJpgConverterOutputContract({
      name: "transparent product.webp",
      size: 2048,
      type: "image/webp",
    });

    assert.deepEqual(contract, {
      fileName: "transparent-product.converted.jpg",
      format: imageFormatConverterTargetFormats[1],
      mimeType: "image/jpeg",
    });

    assert.equal(
      createWebpToJpgConverterOutputContract({
        name: "photo.jpg",
        size: 2048,
        type: "image/jpeg",
      }),
      null
    );
  });

  it("creates a locked WebP to PNG output contract", () => {
    const contract = createWebpToPngConverterOutputContract({
      name: "transparent product.webp",
      size: 2048,
      type: "image/webp",
    });

    assert.deepEqual(contract, {
      fileName: "transparent-product.converted.png",
      format: imageFormatConverterTargetFormats[0],
      mimeType: "image/png",
    });

    assert.equal(
      createWebpToPngConverterOutputContract({
        name: "photo.jpg",
        size: 2048,
        type: "image/jpeg",
      }),
      null
    );
  });

  it("creates a locked AVIF to PNG output contract", () => {
    const extensionContract = createAvifToPngConverterOutputContract({
      name: "modern hero.AVIF",
      size: 2048,
      type: "",
    });

    assert.deepEqual(extensionContract, {
      fileName: "modern-hero.converted.png",
      format: imageFormatConverterTargetFormats[0],
      mimeType: "image/png",
    });

    const mimeContract = createAvifToPngConverterOutputContract({
      name: "upload",
      size: 2048,
      type: "image/avif",
    });

    assert.deepEqual(mimeContract, {
      fileName: "upload.converted.png",
      format: imageFormatConverterTargetFormats[0],
      mimeType: "image/png",
    });

    assert.equal(
      createAvifToPngConverterOutputContract({
        name: "photo.jpg",
        size: 2048,
        type: "image/jpeg",
      }),
      null
    );
  });

  it("creates a locked HEIC to JPG output contract", () => {
    const heicContract = createHeicToJpgConverterOutputContract({
      name: "iPhone portrait.HEIC",
      size: 2048,
      type: "",
    });

    assert.deepEqual(heicContract, {
      fileName: "iPhone-portrait.converted.jpg",
      format: imageFormatConverterTargetFormats[1],
      mimeType: "image/jpeg",
    });

    const heifContract = createHeicToJpgConverterOutputContract({
      name: "upload",
      size: 2048,
      type: "image/heif",
    });

    assert.deepEqual(heifContract, {
      fileName: "upload.converted.jpg",
      format: imageFormatConverterTargetFormats[1],
      mimeType: "image/jpeg",
    });

    assert.equal(
      createHeicToJpgConverterOutputContract({
        name: "photo.jpg",
        size: 2048,
        type: "image/jpeg",
      }),
      null
    );
  });

  it("sanitizes blank and noisy base names", () => {
    assert.equal(
      sanitizeImageFormatConverterBaseName("  launch/banner 01 "),
      "launch-banner-01"
    );
    assert.equal(sanitizeImageFormatConverterBaseName(""), "image");
  });

  it("validates objective Blob output facts", () => {
    assert.deepEqual(
      validateImageFormatConverterOutput({
        blobSize: 4096,
        decodedHeight: 480,
        decodedWidth: 640,
        expectedExtension: ".webp",
        expectedHeight: 480,
        expectedMimeType: "image/webp",
        expectedWidth: 640,
        fileName: "photo.converted.webp",
        outputMimeType: "image/webp",
      }),
      {
        extensionMatches: true,
        hasBlob: true,
        heightMatches: true,
        mimeMatches: true,
        ok: true,
        widthMatches: true,
      }
    );

    assert.equal(
      validateImageFormatConverterOutput({
        blobSize: 4096,
        decodedHeight: 480,
        decodedWidth: 640,
        expectedExtension: ".webp",
        expectedHeight: 480,
        expectedMimeType: "image/webp",
        expectedWidth: 640,
        fileName: "photo.converted.webp",
        outputMimeType: "image/png",
      }).ok,
      false
    );
  });

  it("formats byte counts and size deltas", () => {
    assert.equal(formatImageFormatConverterBytes(999), "999 B");
    assert.equal(formatImageFormatConverterBytes(2048), "2.0 KB");
    assert.equal(
      formatImageFormatConverterSizeDelta({
        convertedSize: 750,
        originalSize: 1000,
      }),
      "Smaller by 25%"
    );
  });

  it("creates labeled copy text for the full visible result", () => {
    const copyText = createImageFormatConverterCopyText({
      blobGenerated: true,
      convertedSize: 4096,
      dimensions: {
        height: 480,
        width: 640,
      },
      fileName: "photo.converted.jpg",
      matteColor: "#ffffff",
      originalFileName: "photo.png",
      originalSize: 8192,
      outputExtension: ".jpg",
      outputMimeType: "image/jpeg",
      quality: 0.92,
      targetFormat: "JPG",
    });

    assert.match(copyText, /Tool: Image Format Converter/);
    assert.match(copyText, /Output MIME: image\/jpeg/);
    assert.match(copyText, /Output extension: \.jpg/);
    assert.match(copyText, /Dimensions: 640 x 480 px/);
    assert.match(copyText, /Quality: 92%/);
    assert.match(copyText, /JPEG matte: #ffffff/);
  });

  it("creates labeled JPG to PNG copy text with the dedicated tool name", () => {
    const copyText = createImageFormatConverterCopyText({
      blobGenerated: true,
      convertedSize: 6144,
      dimensions: {
        height: 600,
        width: 800,
      },
      fileName: "photo.converted.png",
      originalFileName: "photo.jpg",
      originalSize: 4096,
      outputExtension: ".png",
      outputMimeType: "image/png",
      targetFormat: "PNG",
      toolName: "JPG to PNG Converter",
    });

    assert.match(copyText, /Tool: JPG to PNG Converter/);
    assert.match(copyText, /Source file: photo\.jpg/);
    assert.match(copyText, /Target format: PNG/);
    assert.match(copyText, /Output MIME: image\/png/);
    assert.match(copyText, /Output extension: \.png/);
    assert.match(copyText, /Output filename: photo\.converted\.png/);
    assert.match(copyText, /Blob generated: Yes/);
  });

  it("creates labeled JPG to WebP copy text with the dedicated tool name", () => {
    const copyText = createImageFormatConverterCopyText({
      blobGenerated: true,
      convertedSize: 3072,
      dimensions: {
        height: 600,
        width: 800,
      },
      fileName: "photo.converted.webp",
      originalFileName: "photo.jpg",
      originalSize: 8192,
      outputExtension: ".webp",
      outputMimeType: "image/webp",
      quality: 0.81,
      targetFormat: "WebP",
      toolName: "JPG to WebP Converter",
    });

    assert.match(copyText, /Tool: JPG to WebP Converter/);
    assert.match(copyText, /Source file: photo\.jpg/);
    assert.match(copyText, /Target format: WebP/);
    assert.match(copyText, /Output MIME: image\/webp/);
    assert.match(copyText, /Output extension: \.webp/);
    assert.match(copyText, /Output filename: photo\.converted\.webp/);
    assert.match(copyText, /Blob generated: Yes/);
    assert.match(copyText, /Quality: 81%/);
  });

  it("creates labeled PNG to JPG copy text with the JPEG matte", () => {
    const copyText = createImageFormatConverterCopyText({
      blobGenerated: true,
      convertedSize: 4096,
      dimensions: {
        height: 600,
        width: 800,
      },
      fileName: "logo.converted.jpg",
      matteColor: "#f8fafc",
      originalFileName: "logo.png",
      originalSize: 6144,
      outputExtension: ".jpg",
      outputMimeType: "image/jpeg",
      quality: 0.76,
      targetFormat: "JPG",
      toolName: "PNG to JPG Converter",
    });

    assert.match(copyText, /Tool: PNG to JPG Converter/);
    assert.match(copyText, /Source file: logo\.png/);
    assert.match(copyText, /Target format: JPG/);
    assert.match(copyText, /Output MIME: image\/jpeg/);
    assert.match(copyText, /Output extension: \.jpg/);
    assert.match(copyText, /Output filename: logo\.converted\.jpg/);
    assert.match(copyText, /Quality: 76%/);
    assert.match(copyText, /JPEG matte: #f8fafc/);
  });

  it("creates labeled PNG to WebP copy text without a JPEG matte", () => {
    const copyText = createImageFormatConverterCopyText({
      blobGenerated: true,
      convertedSize: 2048,
      dimensions: {
        height: 600,
        width: 800,
      },
      fileName: "transparent-logo.converted.webp",
      originalFileName: "transparent-logo.png",
      originalSize: 6144,
      outputExtension: ".webp",
      outputMimeType: "image/webp",
      quality: 0.84,
      targetFormat: "WebP",
      toolName: "PNG to WebP Converter",
    });

    assert.match(copyText, /Tool: PNG to WebP Converter/);
    assert.match(copyText, /Source file: transparent-logo\.png/);
    assert.match(copyText, /Target format: WebP/);
    assert.match(copyText, /Output MIME: image\/webp/);
    assert.match(copyText, /Output extension: \.webp/);
    assert.match(
      copyText,
      /Output filename: transparent-logo\.converted\.webp/
    );
    assert.match(copyText, /Blob generated: Yes/);
    assert.match(copyText, /Quality: 84%/);
    assert.doesNotMatch(copyText, /JPEG matte:/);
  });

  it("creates labeled WebP to JPG copy text with JPEG quality and matte", () => {
    const copyText = createImageFormatConverterCopyText({
      blobGenerated: true,
      convertedSize: 5120,
      dimensions: {
        height: 900,
        width: 1200,
      },
      fileName: "transparent-product.converted.jpg",
      matteColor: "#ffffff",
      originalFileName: "transparent-product.webp",
      originalSize: 7168,
      outputExtension: ".jpg",
      outputMimeType: "image/jpeg",
      quality: 0.88,
      targetFormat: "JPG",
      toolName: "WebP to JPG Converter",
    });

    assert.match(copyText, /Tool: WebP to JPG Converter/);
    assert.match(copyText, /Source file: transparent-product\.webp/);
    assert.match(copyText, /Target format: JPG/);
    assert.match(copyText, /Output MIME: image\/jpeg/);
    assert.match(copyText, /Output extension: \.jpg/);
    assert.match(
      copyText,
      /Output filename: transparent-product\.converted\.jpg/
    );
    assert.match(copyText, /Blob generated: Yes/);
    assert.match(copyText, /Quality: 88%/);
    assert.match(copyText, /JPEG matte: #ffffff/);
  });

  it("creates labeled WebP to PNG copy text without quality or JPEG matte", () => {
    const copyText = createImageFormatConverterCopyText({
      blobGenerated: true,
      convertedSize: 5120,
      dimensions: {
        height: 900,
        width: 1200,
      },
      fileName: "transparent-product.converted.png",
      originalFileName: "transparent-product.webp",
      originalSize: 7168,
      outputExtension: ".png",
      outputMimeType: "image/png",
      targetFormat: "PNG",
      toolName: "WebP to PNG Converter",
    });

    assert.match(copyText, /Tool: WebP to PNG Converter/);
    assert.match(copyText, /Source file: transparent-product\.webp/);
    assert.match(copyText, /Target format: PNG/);
    assert.match(copyText, /Output MIME: image\/png/);
    assert.match(copyText, /Output extension: \.png/);
    assert.match(
      copyText,
      /Output filename: transparent-product\.converted\.png/
    );
    assert.match(copyText, /Blob generated: Yes/);
    assert.doesNotMatch(copyText, /Quality:/);
    assert.doesNotMatch(copyText, /JPEG matte:/);
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
