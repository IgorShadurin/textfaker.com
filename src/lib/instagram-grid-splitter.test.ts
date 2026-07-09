import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildInstagramGridCopyText,
  buildInstagramGridTileFileName,
  buildInstagramGridZipFileName,
  createInstagramGridLayout,
  formatInstagramGridBytes,
} from "./instagram-grid-splitter";

describe("instagram grid splitter helpers", () => {
  it("creates deterministic 3 x 3 square crop boxes and grid posting order", () => {
    const layout = createInstagramGridLayout(
      {
        columns: 3,
        fitMode: "cover",
        orderMode: "grid",
        rows: 3,
        sourceHeight: 2400,
        sourceWidth: 3600,
        tileAspectHeight: 1,
        tileAspectWidth: 1,
      },
      "Campaign Hero.JPG"
    );

    assert.equal(layout.tileCount, 9);
    assert.equal(layout.outputWidth, 2400);
    assert.equal(layout.outputHeight, 2400);
    assert.equal(layout.tileWidth, 800);
    assert.equal(layout.tileHeight, 800);
    assert.deepEqual(layout.tiles[0].crop, {
      x: 600,
      y: 0,
      width: 800,
      height: 800,
    });
    assert.deepEqual(layout.tiles[8].crop, {
      x: 2200,
      y: 1600,
      width: 800,
      height: 800,
    });
    assert.equal(layout.tiles[0].postOrder, 9);
    assert.equal(layout.tiles[8].postOrder, 1);
  });

  it("uses left-to-right posting order for carousel exports", () => {
    const layout = createInstagramGridLayout({
      columns: 5,
      fitMode: "cover",
      orderMode: "carousel",
      rows: 1,
      sourceHeight: 1200,
      sourceWidth: 5000,
      tileAspectHeight: 1,
      tileAspectWidth: 1,
    });

    assert.deepEqual(
      layout.tiles.map((tile) => tile.postOrder),
      [1, 2, 3, 4, 5]
    );
    assert.equal(layout.tileWidth, 1000);
    assert.equal(layout.tileHeight, 1000);
  });

  it("builds safe filenames and labeled copy text", () => {
    const layout = createInstagramGridLayout(
      {
        columns: 1,
        fitMode: "cover",
        orderMode: "carousel",
        rows: 1,
        sourceHeight: 1080,
        sourceWidth: 1080,
        tileAspectHeight: 1,
        tileAspectWidth: 1,
      },
      "Brand Launch!.png"
    );

    const fileName = buildInstagramGridTileFileName(
      "Brand Launch!.png",
      0,
      0,
      1,
      "image/jpeg"
    );
    assert.equal(fileName, "brand-launch-r1-c1-post-01.jpg");
    assert.equal(
      buildInstagramGridZipFileName("Brand Launch!.png"),
      "brand-launch-instagram-grid.zip"
    );
    assert.equal(formatInstagramGridBytes(2048), "2.0 KB");
    assert.equal(
      buildInstagramGridCopyText(
        {
          columns: 1,
          fileName: "Brand Launch!.png",
          fitMode: "cover",
          orderMode: "carousel",
          outputMimeType: "image/jpeg",
          rows: 1,
          sourceHeight: 1080,
          sourceWidth: 1080,
          tileCount: 1,
          tileHeight: 1080,
          tileWidth: 1080,
          zipSize: 2048,
        },
        [
          {
            ...layout.tiles[0],
            fileName,
          },
        ]
      ),
      [
        "Instagram Grid Splitter result: ready",
        "Source file: Brand Launch!.png",
        "Source width: 1080px",
        "Source height: 1080px",
        "Rows: 1",
        "Columns: 1",
        "Tile count: 1",
        "Tile width: 1080px",
        "Tile height: 1080px",
        "Fit mode: cover",
        "Posting order: left to right",
        "Output MIME type: image/jpeg",
        "ZIP size: 2.0 KB",
        "Post 1: brand-launch-r1-c1-post-01.jpg, row 1, column 1, crop 0,0,1080x1080, output 1080x1080",
      ].join("\n")
    );
  });
});
