import assert from "node:assert/strict";
import test from "node:test";
import {
  createImageToBase64CopyText,
  createImageToBase64EncodedResult,
  detectImageToBase64FileSupport,
  formatImageToBase64MimeType,
  getImageToBase64MimeType,
} from "./image-to-base64-encoder";

test("detects common image support from MIME type or extension", () => {
  assert.ok(
    detectImageToBase64FileSupport({
      name: "photo.bin",
      size: 10,
      type: "image/png",
    })
  );
  assert.ok(
    detectImageToBase64FileSupport({
      name: "icon.SVG",
      size: 10,
      type: "",
    })
  );
  assert.equal(
    detectImageToBase64FileSupport({
      name: "document.txt",
      size: 10,
      type: "text/plain",
    }),
    undefined
  );
});

test("infers MIME type from extension when browser type is missing", () => {
  const mime = getImageToBase64MimeType({
    name: "picture.avif",
    size: 12,
    type: "",
  });

  assert.deepEqual(mime, {
    mimeSource: "extension",
    mimeType: "image/avif",
  });
});

test("extracts raw Base64 from a full data URI", () => {
  const result = createImageToBase64EncodedResult(
    { name: "pixel.png", size: 3, type: "image/png" },
    "data:image/png;base64,QUJD"
  );

  assert.equal(result.base64, "QUJD");
  assert.equal(result.base64Length, 4);
  assert.equal(result.dataUriLength, 26);
  assert.equal(result.mimeType, "image/png");
  assert.equal(
    formatImageToBase64MimeType(result),
    "image/png (from data URI)"
  );
});

test("normalizes a missing data URI MIME type from the file extension", () => {
  const result = createImageToBase64EncodedResult(
    { name: "icon.svg", size: 3, type: "" },
    "data:;base64,QUJD"
  );

  assert.equal(result.base64, "QUJD");
  assert.equal(result.mimeType, "image/svg+xml");
  assert.equal(result.dataUri, "data:image/svg+xml;base64,QUJD");
  assert.equal(
    formatImageToBase64MimeType(result),
    "image/svg+xml (inferred from extension)"
  );
});

test("creates labeled copy-all text with both generated outputs", () => {
  const result = createImageToBase64EncodedResult(
    { name: "asset.jpg", size: 3, type: "image/jpeg" },
    "data:image/jpeg;base64,QUJD"
  );
  const copyText = createImageToBase64CopyText(result);

  assert.match(copyText, /^File: asset\.jpg/m);
  assert.match(copyText, /^MIME type: image\/jpeg \(from data URI\)$/m);
  assert.match(copyText, /^Raw Base64 length: 4 characters$/m);
  assert.match(copyText, /^Base64: QUJD$/m);
  assert.match(copyText, /^Data URI: data:image\/jpeg;base64,QUJD$/m);
});

test("rejects non-data-url read results", () => {
  assert.throws(
    () =>
      createImageToBase64EncodedResult(
        { name: "asset.png", size: 3, type: "image/png" },
        "QUJD"
      ),
    /did not return a Base64 data URI/
  );
});
