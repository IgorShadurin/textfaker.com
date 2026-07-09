import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildWalletPhotoManifest,
  buildWalletPhotoSheetCopyText,
  buildWalletPhotoSheetFileName,
  calculateWalletPhotoCrop,
  createWalletPhotoSheetLayout,
  getWalletPhotoPaperPreset,
  getWalletPhotoSizePreset,
} from "./wallet-photo-sheet-maker";

function requiredPhotoPreset(id: string) {
  const preset = getWalletPhotoSizePreset(id);
  assert.ok(preset, `Missing wallet photo preset ${id}`);
  return preset;
}

function requiredPaperPreset(id: string) {
  const preset = getWalletPhotoPaperPreset(id);
  assert.ok(preset, `Missing paper preset ${id}`);
  return preset;
}

const sources = [
  { fileName: "red.jpg", width: 1200, height: 1800 },
  { fileName: "green.jpg", width: 900, height: 1350 },
  { fileName: "blue.jpg", width: 600, height: 900 },
];

describe("wallet photo sheet maker helpers", () => {
  it("creates a deterministic four-up 2x3 layout on a 4x6 print", () => {
    const layout = createWalletPhotoSheetLayout(sources, {
      backgroundColor: "#ffffff",
      border: false,
      cutGuides: true,
      dpi: 300,
      fillMode: "cycle",
      fitMode: "cover",
      gap: 0,
      labels: false,
      margin: 0,
      paper: requiredPaperPreset("4x6-portrait"),
      photo: requiredPhotoPreset("2x3"),
    });

    assert.equal(layout.outputWidthPx, 1200);
    assert.equal(layout.outputHeightPx, 1800);
    assert.equal(layout.columns, 2);
    assert.equal(layout.rows, 2);
    assert.equal(layout.cells.length, 4);
    assert.equal(layout.layoutHash.length, 8);
    assert.deepEqual(layout.cells[0].destination, {
      x: 0,
      y: 0,
      width: 600,
      height: 900,
    });
    assert.deepEqual(layout.cells[3].destination, {
      x: 600,
      y: 900,
      width: 600,
      height: 900,
    });
    assert.deepEqual(
      layout.cells.map((cell) => cell.sourceIndex),
      [0, 1, 2, 0]
    );
  });

  it("supports margins, gutters, and repeat-first assignment", () => {
    const layout = createWalletPhotoSheetLayout(sources, {
      backgroundColor: "#ffffff",
      border: true,
      cutGuides: true,
      dpi: 300,
      fillMode: "repeat-first",
      fitMode: "contain",
      gap: 0.1,
      labels: true,
      margin: 0.2,
      paper: requiredPaperPreset("5x7-portrait"),
      photo: requiredPhotoPreset("25x35"),
    });

    assert.equal(layout.outputWidthPx, 1500);
    assert.equal(layout.outputHeightPx, 2100);
    assert.equal(layout.marginPx, 60);
    assert.equal(layout.gapPx, 30);
    assert.equal(layout.columns, 1);
    assert.equal(layout.rows, 1);
    assert.equal(layout.cells[0].destination.x, 60);
    assert.equal(layout.cells[0].sourceIndex, 0);
  });

  it("calculates cover crops and keeps full source for contain", () => {
    assert.deepEqual(calculateWalletPhotoCrop(1200, 800, 600, 900, "cover"), {
      x: 333.3333,
      y: 0,
      width: 533.3333,
      height: 800,
    });
    assert.deepEqual(calculateWalletPhotoCrop(1200, 800, 600, 900, "contain"), {
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
    });
  });

  it("builds safe filenames, manifest data, and labeled copy text", () => {
    const layout = createWalletPhotoSheetLayout(sources, {
      backgroundColor: "#ffffff",
      border: false,
      cutGuides: true,
      dpi: 300,
      fillMode: "cycle",
      fitMode: "cover",
      gap: 0,
      labels: false,
      margin: 0,
      paper: requiredPaperPreset("4x6-portrait"),
      photo: requiredPhotoPreset("2x3"),
    });
    const fileName = buildWalletPhotoSheetFileName(
      "Family Wallet.JPG",
      "4x6-portrait",
      "2x3",
      300
    );
    const summary = {
      blobGenerated: true,
      fileName,
      layout,
      outputMimeType: "image/png",
      outputSize: 4096,
      sources,
    };

    assert.equal(
      fileName,
      "family-wallet-4x6-portrait-2x3-300dpi-wallet-sheet.png"
    );
    assert.equal(buildWalletPhotoManifest(summary).layout.slotCount, 4);
    assert.equal(
      buildWalletPhotoSheetCopyText(summary).split("\n").slice(0, 8).join("\n"),
      [
        "Wallet Photo Sheet Maker result: ready",
        "File name: family-wallet-4x6-portrait-2x3-300dpi-wallet-sheet.png",
        "Source images: 3",
        "Output MIME type: image/png",
        "Output size: 4.0 KB",
        "Output dimensions: 1200 x 1800px",
        "Paper size: 4 x 6 in (101.60 x 152.40 mm)",
        "Wallet photo size: 2 x 3 in (50.80 x 76.20 mm)",
      ].join("\n")
    );
  });
});
