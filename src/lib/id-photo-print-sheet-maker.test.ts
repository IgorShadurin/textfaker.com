import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildIdPhotoSheetCopyText,
  buildIdPhotoSheetFileName,
  calculateIdPhotoCrop,
  createIdPhotoSheetLayout,
  getIdPhotoPaperPreset,
  getIdPhotoSizePreset,
} from "./id-photo-print-sheet-maker";

function requiredPhotoPreset(id: string) {
  const preset = getIdPhotoSizePreset(id);
  assert.ok(preset, `Missing photo preset ${id}`);
  return preset;
}

function requiredPaperPreset(id: string) {
  const preset = getIdPhotoPaperPreset(id);
  assert.ok(preset, `Missing paper preset ${id}`);
  return preset;
}

describe("id photo print sheet maker helpers", () => {
  it("creates a deterministic six-up 2x2 layout on a 4x6 print", () => {
    const layout = createIdPhotoSheetLayout(
      { width: 600, height: 600 },
      {
        backgroundColor: "#ffffff",
        cutGuides: true,
        dpi: 300,
        fitMode: "cover",
        gap: 0,
        labels: false,
        margin: 0,
        paper: requiredPaperPreset("4x6-landscape"),
        photo: requiredPhotoPreset("us-2x2"),
        scaleRuler: false,
      }
    );

    assert.equal(layout.outputWidthPx, 1800);
    assert.equal(layout.outputHeightPx, 1200);
    assert.equal(layout.columns, 3);
    assert.equal(layout.rows, 2);
    assert.equal(layout.copyCount, 6);
    assert.deepEqual(layout.cells[0].destination, {
      x: 0,
      y: 0,
      width: 600,
      height: 600,
    });
    assert.deepEqual(layout.cells[5].destination, {
      x: 1200,
      y: 600,
      width: 600,
      height: 600,
    });
  });

  it("converts millimeter photo sizes and paper sizes to pixels", () => {
    const layout = createIdPhotoSheetLayout(
      { width: 700, height: 900 },
      {
        backgroundColor: "#ffffff",
        cutGuides: true,
        dpi: 300,
        fitMode: "cover",
        gap: 4,
        labels: true,
        margin: 5,
        paper: requiredPaperPreset("a4"),
        photo: requiredPhotoPreset("uk-35x45"),
        scaleRuler: true,
      }
    );

    assert.equal(layout.outputWidthPx, 2480);
    assert.equal(layout.outputHeightPx, 3508);
    assert.equal(layout.columns, 5);
    assert.equal(layout.rows, 5);
    assert.equal(layout.copyCount, 25);
    assert.equal(layout.marginPx, 59);
    assert.equal(layout.gapPx, 47);
    assert.equal(layout.cells[0].destination.width, 413);
    assert.equal(layout.cells[0].destination.height, 531);
  });

  it("calculates cover crops and keeps full source for contain", () => {
    assert.deepEqual(calculateIdPhotoCrop(1200, 800, 600, 600, "cover"), {
      x: 200,
      y: 0,
      width: 800,
      height: 800,
    });
    assert.deepEqual(calculateIdPhotoCrop(1200, 800, 600, 600, "contain"), {
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
    });
  });

  it("builds safe filenames and labeled copy text", () => {
    const layout = createIdPhotoSheetLayout(
      { width: 600, height: 600 },
      {
        backgroundColor: "#ffffff",
        cutGuides: true,
        dpi: 300,
        fitMode: "cover",
        gap: 0,
        labels: false,
        margin: 0,
        paper: requiredPaperPreset("4x6-landscape"),
        photo: requiredPhotoPreset("us-2x2"),
        scaleRuler: false,
      }
    );

    assert.equal(
      buildIdPhotoSheetFileName(
        "Passport Photo.JPG",
        "4x6-landscape",
        300,
        "image/png"
      ),
      "passport-photo-4x6-landscape-300dpi-sheet.png"
    );

    assert.equal(
      buildIdPhotoSheetCopyText({
        blobGenerated: true,
        fileName: "passport-photo-4x6-landscape-300dpi-sheet.png",
        layout,
        outputMimeType: "image/png",
        outputSize: 2048,
        sourceFileName: "Passport Photo.JPG",
        sourceHeight: 600,
        sourceWidth: 600,
      })
        .split("\n")
        .slice(0, 8)
        .join("\n"),
      [
        "ID Photo Print Sheet Maker result: ready",
        "File name: passport-photo-4x6-landscape-300dpi-sheet.png",
        "Source file: Passport Photo.JPG",
        "Source dimensions: 600 x 600px",
        "Output MIME type: image/png",
        "Output size: 2.0 KB",
        "Output dimensions: 1800 x 1200px",
        "Paper size: 6 x 4 in (152.40 x 101.60 mm)",
      ].join("\n")
    );
  });
});
