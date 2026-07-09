import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createImageToIcoCopyText,
  createImageToIcoFileBytes,
  detectImageToIcoFileSupport,
  getImageToIcoAcceptValue,
  imageToIcoSupportedFileTypes,
  normalizeImageToIcoFileName,
  normalizeImageToIcoSelectedSizes,
  normalizeImageToIcoSvgSourceForDecode,
  validateImageToIcoBytes,
} from "./image-to-ico-converter";

describe("image to ico converter helpers", () => {
  it("builds an accept value from supported source image types", () => {
    const acceptValue = getImageToIcoAcceptValue();

    for (const fileType of imageToIcoSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects supported source images by extension or MIME type", () => {
    assert.equal(
      detectImageToIcoFileSupport({ name: "mark.SVG", type: "" })?.extension,
      ".svg"
    );
    assert.equal(
      detectImageToIcoFileSupport({
        name: "uploaded-file",
        type: "image/gif",
      })?.extension,
      ".gif"
    );
    assert.equal(
      detectImageToIcoFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("normalizes selected ICO sizes", () => {
    assert.deepEqual(
      normalizeImageToIcoSelectedSizes([256, 32, 32, 999, 16]),
      [16, 32, 256]
    );
  });

  it("normalizes output filenames to .ico", () => {
    assert.equal(normalizeImageToIcoFileName(" My Icon.PNG "), "my-icon.ico");
    assert.equal(normalizeImageToIcoFileName(""), "favicon.ico");
  });

  it("adds missing SVG decode dimensions from viewBox", () => {
    const svg = normalizeImageToIcoSvgSourceForDecode(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 384"><rect width="512" height="384"/></svg>'
    );

    assert.match(svg, /<svg[^>]*width="512"/);
    assert.match(svg, /<svg[^>]*height="384"/);
  });

  it("rejects unsafe SVG source before browser decoding", () => {
    assert.throws(
      () =>
        normalizeImageToIcoSvgSourceForDecode(
          '<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>'
        ),
      /script or event handlers/
    );
    assert.throws(
      () =>
        normalizeImageToIcoSvgSourceForDecode(
          '<svg viewBox="0 0 10 10"><image href="https://example.com/a.png"/></svg>'
        ),
      /external resources/
    );
  });

  it("creates a valid ICO file with PNG payload directory entries", () => {
    const bytes = createImageToIcoFileBytes([
      { size: 16, pngBytes: new Uint8Array([1, 2, 3]) },
      { size: 256, pngBytes: new Uint8Array([4, 5]) },
    ]);
    const view = new DataView(bytes.buffer);

    assert.equal(validateImageToIcoBytes(bytes, 2), true);
    assert.equal(view.getUint16(0, true), 0);
    assert.equal(view.getUint16(2, true), 1);
    assert.equal(view.getUint16(4, true), 2);
    assert.equal(bytes[6], 16);
    assert.equal(bytes[22], 0);
    assert.deepEqual(Array.from(bytes.slice(-2)), [4, 5]);
  });

  it("creates labeled copy text for generated ICO results", () => {
    const text = createImageToIcoCopyText({
      background: "#ffffff",
      entryCount: 4,
      fileName: "favicon.ico",
      fitMode: "contain",
      icoBytes: 2048,
      keepTransparency: true,
      selectedSizes: [16, 32, 48, 256],
      source: {
        fileName: "logo.png",
        width: 512,
        height: 512,
      },
    });

    assert.match(text, /Tool: Image to ICO Converter/);
    assert.match(text, /Output filename: favicon\.ico/);
    assert.match(text, /ICO sizes: 16x16, 32x32, 48x48, 256x256/);
    assert.match(text, /Background: Transparent where possible/);
    assert.match(text, /ICO size: 2\.0 KB/);
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
