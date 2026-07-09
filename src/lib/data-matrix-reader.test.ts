import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createDataMatrixReaderCopyText,
  createDataMatrixReadResult,
  dedupeDataMatrixResults,
  detectDataMatrixReaderFileSupport,
  formatDataMatrixVisibleValue,
  getGs1DataMatrixHints,
} from "./data-matrix-reader";

describe("data matrix reader helpers", () => {
  it("accepts browser-decodable image files", () => {
    assert.ok(
      detectDataMatrixReaderFileSupport({
        name: "device-label.webp",
        type: "image/webp",
      })
    );
    assert.ok(
      detectDataMatrixReaderFileSupport({
        name: "UDI.PNG",
        type: "",
      })
    );
    assert.equal(
      detectDataMatrixReaderFileSupport({
        name: "manual.pdf",
        type: "application/pdf",
      }),
      undefined
    );
  });

  it("escapes visible GS1 separators without changing raw values", () => {
    assert.equal(
      formatDataMatrixVisibleValue("]d20112345678901231\u001d10BATCH-9"),
      "]d20112345678901231<GS>10BATCH-9"
    );
  });

  it("detects conservative GS1 DataMatrix hints", () => {
    const hints = getGs1DataMatrixHints(
      "]d201123456789012311725123110LOT42\u001d21SERIAL9"
    );

    assert.ok(
      hints.some((hint) => hint.label === "Symbology identifier"),
      "expected ]d2 hint"
    );
    assert.ok(
      hints.some((hint) => hint.label === "FNC1 separator"),
      "expected separator hint"
    );
    assert.ok(
      hints.some((hint) => hint.value.includes("01 GTIN-like field")),
      "expected GTIN-like AI hint"
    );
    assert.ok(
      hints.some((hint) =>
        hint.value.includes("17 expiration-date-like field")
      ),
      "expected expiration AI hint"
    );
  });

  it("deduplicates by format and value", () => {
    const first = createDataMatrixReadResult({
      decoderSource: "ZXing",
      value: "ABC123",
    });
    const second = createDataMatrixReadResult({
      decoderSource: "BarcodeDetector",
      value: "ABC123",
    });

    assert.deepEqual(dedupeDataMatrixResults([first, second]), [first]);
  });

  it("builds labeled copy text for all visible result fields", () => {
    const copyText = createDataMatrixReaderCopyText(
      [
        createDataMatrixReadResult({
          decoderSource: "ZXing",
          points: [
            { x: 10, y: 12 },
            { x: 40, y: 12 },
          ],
          rawByteLength: 18,
          value: "]d20112345678901231\u001d10LOT42",
        }),
      ],
      {
        fileName: "label.png",
        fileSize: 1536,
        fileType: "image/png",
        imageHeight: 900,
        imageWidth: 1200,
      }
    );

    assert.match(copyText, /Data Matrix codes decoded: 1/);
    assert.match(
      copyText,
      /Data Matrix 1 value: ]d20112345678901231<GS>10LOT42/
    );
    assert.match(copyText, /Data Matrix 1 format: DATA_MATRIX/);
    assert.match(copyText, /Data Matrix 1 decoder: ZXing/);
    assert.match(copyText, /Data Matrix 1 raw bytes: 18 bytes/);
    assert.match(copyText, /Data Matrix 1 points: 10,12 \| 40,12/);
    assert.match(copyText, /File: label\.png/);
  });
});
