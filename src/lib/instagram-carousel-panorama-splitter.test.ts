import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildInstagramCarouselCopyText,
  buildInstagramCarouselSlideFileName,
  buildInstagramCarouselZipFileName,
  createInstagramCarouselLayout,
  formatInstagramCarouselBytes,
} from "./instagram-carousel-panorama-splitter";

describe("instagram carousel panorama splitter helpers", () => {
  it("creates deterministic 4:5 carousel crop boxes", () => {
    const layout = createInstagramCarouselLayout(
      {
        fitMode: "cover",
        slideCount: 5,
        slideHeight: 1350,
        slideWidth: 1080,
        sourceHeight: 1350,
        sourceWidth: 5400,
      },
      "Wide Campaign.JPG"
    );

    assert.equal(layout.slideCount, 5);
    assert.equal(layout.outputWidth, 5400);
    assert.equal(layout.outputHeight, 1350);
    assert.equal(layout.slideWidth, 1080);
    assert.equal(layout.slideHeight, 1350);
    assert.deepEqual(layout.slides[0].crop, {
      x: 0,
      y: 0,
      width: 1080,
      height: 1350,
    });
    assert.deepEqual(layout.slides[4].crop, {
      x: 4320,
      y: 0,
      width: 1080,
      height: 1350,
    });
  });

  it("center-crops a source that is too wide for the selected carousel ratio", () => {
    const layout = createInstagramCarouselLayout({
      fitMode: "cover",
      slideCount: 3,
      slideHeight: 1080,
      slideWidth: 1080,
      sourceHeight: 1080,
      sourceWidth: 5000,
    });

    assert.equal(layout.cropWidth, 3240);
    assert.equal(layout.cropHeight, 1080);
    assert.equal(layout.slides[0].crop.x, 880);
    assert.equal(layout.slides[2].crop.x, 3040);
  });

  it("builds safe filenames and labeled copy text", () => {
    const layout = createInstagramCarouselLayout(
      {
        fitMode: "cover",
        slideCount: 2,
        slideHeight: 1080,
        slideWidth: 1080,
        sourceHeight: 1080,
        sourceWidth: 2160,
      },
      "Launch Panorama!.png"
    );
    const fileName = buildInstagramCarouselSlideFileName(
      "Launch Panorama!.png",
      1,
      "image/jpeg"
    );

    assert.equal(fileName, "launch-panorama-carousel-slide-01.jpg");
    assert.equal(
      buildInstagramCarouselZipFileName("Launch Panorama!.png"),
      "launch-panorama-instagram-carousel.zip"
    );
    assert.equal(formatInstagramCarouselBytes(2048), "2.0 KB");
    assert.equal(
      buildInstagramCarouselCopyText(
        {
          fileName: "Launch Panorama!.png",
          fitMode: "cover",
          outputMimeType: "image/jpeg",
          slideCount: 2,
          slideHeight: 1080,
          slideWidth: 1080,
          sourceHeight: 1080,
          sourceWidth: 2160,
          zipSize: 2048,
        },
        [
          {
            ...layout.slides[0],
            fileName,
          },
        ]
      ),
      [
        "Instagram Carousel Panorama Splitter result: ready",
        "Source file: Launch Panorama!.png",
        "Source width: 2160px",
        "Source height: 1080px",
        "Slide count: 2",
        "Slide width: 1080px",
        "Slide height: 1080px",
        "Fit mode: cover",
        "Output MIME type: image/jpeg",
        "ZIP size: 2.0 KB",
        "Slide 1: launch-panorama-carousel-slide-01.jpg, crop 0,0,1080x1080, output 1080x1080",
      ].join("\n")
    );
  });
});
