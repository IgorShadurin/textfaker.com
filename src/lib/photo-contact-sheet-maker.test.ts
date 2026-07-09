import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPhotoContactSheetCopyText,
  buildPhotoContactSheetFileName,
  calculatePhotoContactSheetCrop,
  createPhotoContactSheetLayout,
  formatPhotoContactSheetBytes,
} from "./photo-contact-sheet-maker";

describe("photo contact sheet maker helpers", () => {
  it("calculates deterministic contact sheet cells across pages", () => {
    const layout = createPhotoContactSheetLayout(
      [
        { fileName: "c.jpg", width: 1600, height: 900 },
        { fileName: "a.jpg", width: 900, height: 1600 },
        { fileName: "b.png", width: 1000, height: 1000 },
        { fileName: "d.webp", width: 1200, height: 800 },
        { fileName: "e.jpg", width: 800, height: 1200 },
      ],
      {
        backgroundColor: "#ffffff",
        border: true,
        captionMode: "filename",
        columns: 2,
        fitMode: "cover",
        fontSize: 16,
        gutter: 20,
        margin: 40,
        pageHeight: 1000,
        pageWidth: 800,
        rows: 2,
        sortMode: "upload",
      }
    );

    assert.equal(layout.pageWidth, 800);
    assert.equal(layout.pageHeight, 1000);
    assert.equal(layout.rows, 2);
    assert.equal(layout.columns, 2);
    assert.equal(layout.imagesPerPage, 4);
    assert.equal(layout.pageCount, 2);
    assert.equal(layout.cells.length, 5);
    assert.deepEqual(layout.cells[0].destination, {
      x: 40,
      y: 40,
      width: 350,
      height: 406,
    });
    assert.deepEqual(layout.cells[0].crop, {
      x: 412.07,
      y: 0,
      width: 775.86,
      height: 900,
    });
    assert.equal(layout.cells[4].page, 1);
    assert.equal(layout.cells[4].destination.y, 1040);
  });

  it("sorts filenames and builds captions predictably", () => {
    const layout = createPhotoContactSheetLayout(
      [
        { fileName: "zeta.jpg", width: 1000, height: 1000 },
        { fileName: "alpha.jpg", width: 1000, height: 1000 },
      ],
      {
        backgroundColor: "#ffffff",
        border: false,
        captionMode: "filename-dimensions",
        columns: 2,
        fitMode: "contain",
        fontSize: 12,
        gutter: 0,
        margin: 0,
        pageHeight: 500,
        pageWidth: 1000,
        rows: 1,
        sortMode: "filename-asc",
      }
    );

    assert.equal(layout.cells[0].fileName, "alpha.jpg");
    assert.equal(layout.cells[0].caption, "alpha.jpg - 1000 x 1000px");
    assert.deepEqual(
      calculatePhotoContactSheetCrop(1200, 800, 400, 400, "contain"),
      {
        x: 0,
        y: 0,
        width: 1200,
        height: 800,
      }
    );
  });

  it("builds safe output filenames and labeled copy text", () => {
    const layout = createPhotoContactSheetLayout(
      [{ fileName: "one.png", width: 1000, height: 1000 }],
      {
        backgroundColor: "#ffffff",
        border: true,
        captionMode: "index",
        columns: 1,
        fitMode: "stretch",
        fontSize: 10,
        gutter: 0,
        margin: 0,
        pageHeight: 512,
        pageWidth: 512,
        rows: 1,
        sortMode: "upload",
      }
    );

    assert.equal(
      buildPhotoContactSheetFileName("Family Proof 01.JPG"),
      "family-proof-01-contact-sheet.png"
    );
    assert.equal(formatPhotoContactSheetBytes(1536), "1.5 KB");
    assert.equal(
      buildPhotoContactSheetCopyText(
        {
          blobGenerated: true,
          columns: 1,
          fileName: "one-contact-sheet.png",
          imageCount: 1,
          outputMimeType: "image/png",
          outputSize: 1536,
          pageCount: 1,
          pageHeight: 512,
          pageWidth: 512,
          rows: 1,
        },
        layout
      ),
      [
        "Photo Contact Sheet Maker result: ready",
        "File name: one-contact-sheet.png",
        "Output MIME type: image/png",
        "Output size: 1.5 KB",
        "Page width: 512px",
        "Page height: 512px",
        "Page count: 1",
        "Image count: 1",
        "Rows: 1",
        "Columns: 1",
        "Images per page: 1",
        "Margin: 0px",
        "Gutter: 0px",
        "Caption mode: index",
        "Fit mode: stretch",
        "Blob generated: yes",
        'Cell 1: page 1, row 1, column 1, one.png, caption "01", destination 0,0,512x480, crop 0,0,1000x1000',
      ].join("\n")
    );
  });
});
