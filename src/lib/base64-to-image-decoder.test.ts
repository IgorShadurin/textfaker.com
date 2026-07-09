import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanAndValidateBase64,
  createBase64ToImageCopyText,
  decodeBase64ImageInput,
  detectImageMimeTypeFromBytes,
  formatBase64ToImageMimeType,
  parseBase64ImageInput,
} from "./base64-to-image-decoder";

const pngPixelBase64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l8b5LwAAAABJRU5ErkJggg==";

test("parses a full image data URI and preserves its MIME type", () => {
  const { result, bytes } = decodeBase64ImageInput(
    `data:image/png;base64,${pngPixelBase64}`,
    "image/jpeg"
  );

  assert.equal(bytes.byteLength, 70);
  assert.equal(result.inputKind, "data-uri");
  assert.equal(result.mimeType, "image/png");
  assert.equal(result.mimeSource, "data-uri");
  assert.equal(result.downloadFileName, "decoded-image.png");
  assert.equal(
    formatBase64ToImageMimeType(result),
    "image/png (from Data URI)"
  );
});

test("detects raw Base64 image type from byte signature", () => {
  const { result } = decodeBase64ImageInput(pngPixelBase64, "image/jpeg");

  assert.equal(result.inputKind, "raw-base64");
  assert.equal(result.mimeType, "image/png");
  assert.equal(result.mimeSource, "signature");
  assert.equal(result.dataUri, `data:image/png;base64,${pngPixelBase64}`);
});

test("uses the selected MIME type when raw Base64 has no known signature", () => {
  const { result, bytes } = decodeBase64ImageInput("QUJD", "image/svg+xml");

  assert.equal(bytes.byteLength, 3);
  assert.equal(result.mimeType, "image/svg+xml");
  assert.equal(result.mimeSource, "selected");
  assert.equal(result.downloadFileName, "decoded-image.svg");
});

test("cleans whitespace before validation and decoding", () => {
  const parsed = parseBase64ImageInput(" Q U\nJ D ", "image/png");

  assert.equal(parsed.base64, "QUJD");
});

test("rejects unsupported Data URI MIME types", () => {
  assert.throws(
    () => parseBase64ImageInput("data:text/plain;base64,QUJD", "image/png"),
    /MIME type is not supported/
  );
});

test("rejects malformed Base64 characters and padding", () => {
  assert.throws(() => cleanAndValidateBase64("QU*D"), /invalid characters/);
  assert.throws(() => cleanAndValidateBase64("A"), /invalid padding/);
  assert.throws(() => cleanAndValidateBase64("QU=JD"), /padding/);
});

test("detects common image signatures", () => {
  assert.equal(
    detectImageMimeTypeFromBytes(
      new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0x00])
    ),
    "image/jpeg"
  );
  assert.equal(
    detectImageMimeTypeFromBytes(
      new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg' />")
    ),
    "image/svg+xml"
  );
});

test("creates labeled copy-all text with visible result fields", () => {
  const { result } = decodeBase64ImageInput("QUJD", "image/png");
  const copyText = createBase64ToImageCopyText(result, "Preview unavailable");

  assert.match(copyText, /^Status: Decoded image ready$/m);
  assert.match(copyText, /^Input type: Raw Base64$/m);
  assert.match(copyText, /^MIME type: image\/png \(selected\)$/m);
  assert.match(copyText, /^Decoded byte size: 3 B$/m);
  assert.match(copyText, /^Preview: Preview unavailable$/m);
  assert.match(copyText, /^Data URI: data:image\/png;base64,QUJD$/m);
});
