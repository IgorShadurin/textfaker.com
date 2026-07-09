import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createBarcodeReaderCopyText,
  createBarcodeReadResult,
  dedupeBarcodeResults,
  detectBarcodeReaderFileSupport,
  getBarcodeCheckDigitStatus,
  normalizeBarcodeFormatLabel,
} from "./barcode-reader";

describe("barcode reader helpers", () => {
  it("accepts common browser-decodable image files", () => {
    assert.ok(
      detectBarcodeReaderFileSupport({
        name: "label.webp",
        type: "image/webp",
      })
    );
    assert.ok(
      detectBarcodeReaderFileSupport({
        name: "receipt.JPG",
        type: "",
      })
    );
    assert.equal(
      detectBarcodeReaderFileSupport({
        name: "document.pdf",
        type: "application/pdf",
      }),
      undefined
    );
  });

  it("normalizes native and ZXing format names", () => {
    assert.equal(normalizeBarcodeFormatLabel("ean_13"), "EAN-13");
    assert.equal(normalizeBarcodeFormatLabel("CODE_128"), "Code 128");
    assert.equal(normalizeBarcodeFormatLabel("pdf417"), "PDF417");
  });

  it("validates common EAN and UPC check digits", () => {
    assert.equal(
      getBarcodeCheckDigitStatus("EAN_13", "4006381333931"),
      "valid"
    );
    assert.equal(
      getBarcodeCheckDigitStatus("EAN_13", "4006381333932"),
      "invalid"
    );
    assert.equal(getBarcodeCheckDigitStatus("UPC_A", "036000291452"), "valid");
    assert.equal(getBarcodeCheckDigitStatus("EAN_8", "55123457"), "valid");
    assert.equal(
      getBarcodeCheckDigitStatus("Code 128", "ABC-123"),
      "not_applicable"
    );
  });

  it("deduplicates by format and decoded value", () => {
    const first = createBarcodeReadResult({
      format: "CODE_128",
      source: "ZXing",
      text: "SHIP-123",
    });
    const second = createBarcodeReadResult({
      format: "code_128",
      source: "BarcodeDetector",
      text: "SHIP-123",
    });

    assert.deepEqual(dedupeBarcodeResults([first, second]), [first]);
  });

  it("builds labeled copy text for all visible results", () => {
    const copyText = createBarcodeReaderCopyText(
      [
        createBarcodeReadResult({
          format: "EAN_13",
          source: "ZXing",
          text: "4006381333931",
        }),
      ],
      {
        fileName: "product.png",
        fileSize: 1536,
        fileType: "image/png",
        imageHeight: 900,
        imageWidth: 1200,
      }
    );

    assert.match(copyText, /Barcodes decoded: 1/);
    assert.match(copyText, /Barcode 1 format: EAN-13/);
    assert.match(copyText, /Barcode 1 value: 4006381333931/);
    assert.match(copyText, /Barcode 1 check digit: Valid/);
    assert.match(copyText, /File: product\.png/);
  });
});
