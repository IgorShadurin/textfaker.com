import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPhotoCollageCopyText,
  buildPhotoCollageFileName,
  calculatePhotoCollageCrop,
  createPhotoCollageLayout,
  formatPhotoCollageBytes,
} from "./photo-collage-maker";

describe("photo collage maker helpers", () => {
  it("calculates deterministic grid cells and cover crop boxes", () => {
    const layout = createPhotoCollageLayout(
      [
        { fileName: "wide.jpg", width: 1600, height: 900 },
        { fileName: "tall.jpg", width: 900, height: 1600 },
        { fileName: "square.png", width: 1000, height: 1000 },
        { fileName: "wide-2.jpg", width: 1200, height: 800 },
      ],
      {
        backgroundColor: "#ffffff",
        columns: 2,
        cornerRadius: 0,
        fitMode: "cover",
        gap: 20,
        height: 1080,
        padding: 40,
        rows: 2,
        width: 1080,
      }
    );

    assert.equal(layout.width, 1080);
    assert.equal(layout.height, 1080);
    assert.equal(layout.cellCount, 4);
    assert.equal(layout.requiredImageCount, 4);
    assert.deepEqual(layout.cells[0].destination, {
      x: 40,
      y: 40,
      width: 490,
      height: 490,
    });
    assert.deepEqual(layout.cells[0].crop, {
      x: 350,
      y: 0,
      width: 900,
      height: 900,
    });
    assert.deepEqual(layout.cells[1].crop, {
      x: 0,
      y: 350,
      width: 900,
      height: 900,
    });
  });

  it("keeps full source crop for contain and stretch modes", () => {
    assert.deepEqual(calculatePhotoCollageCrop(1200, 800, 400, 400, "contain"), {
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
    });
    assert.deepEqual(calculatePhotoCollageCrop(1200, 800, 400, 400, "stretch"), {
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
    });
  });

  it("builds safe output filenames", () => {
    assert.equal(
      buildPhotoCollageFileName("Family Trip 01.JPG", "image/png"),
      "family-trip-01-collage.png"
    );
    assert.equal(
      buildPhotoCollageFileName("before.after.webp", "image/jpeg"),
      "before-after-collage.jpg"
    );
    assert.equal(
      buildPhotoCollageFileName("!!!", "image/webp"),
      "photo-collage-collage.webp"
    );
  });

  it("formats bytes and builds labeled copy text", () => {
    const layout = createPhotoCollageLayout(
      [{ fileName: "one.png", width: 1000, height: 1000 }],
      {
        backgroundColor: "#ffffff",
        columns: 1,
        cornerRadius: 8,
        fitMode: "cover",
        gap: 0,
        height: 500,
        padding: 0,
        rows: 1,
        width: 500,
      }
    );

    assert.equal(formatPhotoCollageBytes(1536), "1.5 KB");
    assert.equal(
      buildPhotoCollageCopyText(
        {
          blobGenerated: true,
          cellCount: 1,
          columns: 1,
          dimensions: { width: 500, height: 500 },
          fileName: "one-collage.png",
          fitMode: "cover",
          gap: 0,
          outputMimeType: "image/png",
          outputSize: 1536,
          padding: 0,
          rows: 1,
          toolName: "Photo Collage Maker",
        },
        layout.cells
      ),
      [
        "Photo Collage Maker result: ready",
        "File name: one-collage.png",
        "Output MIME type: image/png",
        "Output size: 1.5 KB",
        "Canvas width: 500px",
        "Canvas height: 500px",
        "Rows: 1",
        "Columns: 1",
        "Cell count: 1",
        "Fit mode: cover",
        "Padding: 0px",
        "Gap: 0px",
        "Blob generated: yes",
        "Cell 1: one.png, destination 0,0,500x500, crop 0,0,1000x1000",
      ].join("\n")
    );
  });
});
