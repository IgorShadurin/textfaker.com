import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  classifyQrCodeDecodedText,
  createQrCodeDecodeResult,
  createQrCodeDecoderCopyText,
  detectQrCodeDecoderFileSupport,
  getQrCodeDecoderAcceptValue,
  getSafeQrCodeDecodedUrl,
} from "./qr-code-decoder";

describe("QR code decoder helpers", () => {
  it("builds an accept value and detects supported image files", () => {
    const accept = getQrCodeDecoderAcceptValue();

    assert.match(accept, /image\/png/);
    assert.match(accept, /\.jpg/);
    assert.match(accept, /\.webp/);
    assert.equal(
      detectQrCodeDecoderFileSupport({ name: "qr.PNG", type: "" })?.label,
      "PNG image"
    );
    assert.equal(
      detectQrCodeDecoderFileSupport({
        name: "download",
        type: "image/jpeg",
      })?.label,
      "JPEG image"
    );
    assert.equal(
      detectQrCodeDecoderFileSupport({
        name: "clip.mov",
        type: "video/quicktime",
      }),
      undefined
    );
  });

  it("classifies common decoded QR payloads", () => {
    assert.equal(classifyQrCodeDecodedText("https://example.com/a"), "url");
    assert.equal(classifyQrCodeDecodedText("mailto:test@example.com"), "email");
    assert.equal(classifyQrCodeDecodedText("test@example.com"), "email");
    assert.equal(classifyQrCodeDecodedText("tel:+12025550123"), "phone");
    assert.equal(classifyQrCodeDecodedText("sms:+12025550123"), "sms");
    assert.equal(
      classifyQrCodeDecodedText("WIFI:T:WPA;S:Network;P:secret;;"),
      "wifi"
    );
    assert.equal(
      classifyQrCodeDecodedText("BEGIN:VCARD\nFN:Test\nEND:VCARD"),
      "vcard"
    );
    assert.equal(classifyQrCodeDecodedText("geo:40.1,-73.2"), "geo");
    assert.equal(classifyQrCodeDecodedText("plain text"), "text");
  });

  it("only exposes safe HTTP and HTTPS URLs for opening", () => {
    assert.equal(
      getSafeQrCodeDecodedUrl("https://example.com/path"),
      "https://example.com/path"
    );
    assert.equal(getSafeQrCodeDecodedUrl("javascript:alert(1)"), null);
    assert.equal(getSafeQrCodeDecodedUrl("not a url"), null);
  });

  it("creates result and copy text with labels", () => {
    const result = createQrCodeDecodeResult({
      decodedText: "https://example.com",
      location: {
        bottomLeft: { x: 10, y: 90 },
        bottomRight: { x: 90, y: 90 },
        topLeft: { x: 10, y: 10 },
        topRight: { x: 90, y: 10 },
      },
      qrVersion: 2,
    });

    assert.equal(result.typeLabel, "URL");
    assert.equal(result.characterCount, 19);
    assert.equal(result.qrVersion, 2);

    const text = createQrCodeDecoderCopyText(result, {
      fileName: "qr.png",
      fileSize: 2048,
      fileType: "image/png",
      imageHeight: 100,
      imageWidth: 100,
    });

    assert.match(text, /Decoded data: https:\/\/example\.com/);
    assert.match(text, /Type: URL/);
    assert.match(text, /QR location: top-left 10,10/);
    assert.match(text, /File size: 2 KB/);
  });
});
