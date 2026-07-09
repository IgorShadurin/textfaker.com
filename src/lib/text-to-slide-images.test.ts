import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSlideRenderModels,
  estimateFontSize,
  fitCoverRect,
  getSlideImageFileName,
  splitTextToSlides,
  textToSlideImageFormats,
  textToSlideImageStyles,
} from "./text-to-slide-images";

describe("text to slide images helpers", () => {
  it("splits text into slides on blank lines while preserving line rhythm", () => {
    const slides = splitTextToSlides(
      "First line\nsecond line\n\n  Next slide  \n  still next  \n\n\nThird"
    );

    assert.equal(slides.length, 3);
    assert.equal(slides[0]?.text, "First line\nsecond line");
    assert.equal(slides[0]?.title, "First line");
    assert.equal(slides[1]?.text, "Next slide\nstill next");
    assert.equal(slides[2]?.text, "Third");
  });

  it("returns no slides for empty text", () => {
    assert.deepEqual(splitTextToSlides(" \n\n\t "), []);
  });

  it("builds render models with repeated background assignment", () => {
    const slides = splitTextToSlides("One\n\nTwo\n\nThree");
    const models = buildSlideRenderModels({
      backgroundUrls: ["blob:first", "blob:second"],
      formatId: "story",
      slides,
      styleId: "bold",
    });

    assert.equal(models.length, 3);
    assert.equal(models[0]?.backgroundUrl, "blob:first");
    assert.equal(models[1]?.backgroundUrl, "blob:second");
    assert.equal(models[2]?.backgroundUrl, "blob:first");
    assert.equal(models[0]?.format.id, "story");
    assert.equal(models[0]?.style.id, "bold");
  });

  it("creates safe deterministic PNG filenames", () => {
    const [slide] = splitTextToSlides("Sell more with one sharper line.");
    assert.equal(
      getSlideImageFileName(slide!),
      "slide-01-sell-more-with-one-sharper-line.png"
    );
  });

  it("calculates cover rectangles and readable font sizes", () => {
    const rect = fitCoverRect(800, 600, 1080, 1080);
    assert.equal(Math.round(rect.height), 1080);
    assert.equal(Math.round(rect.width), 1440);
    assert.equal(Math.round(rect.x), -180);
    assert.equal(Math.round(rect.y), 0);

    const square = textToSlideImageFormats.find(
      (format) => format.id === "square"
    )!;
    const shortFont = estimateFontSize("Short line", square);
    const longFont = estimateFontSize(
      "A much longer sentence that needs a slightly smaller type scale so it can still fit a generated social slide without clipping.",
      square
    );
    assert.ok(shortFont > longFont);
    assert.ok(textToSlideImageStyles.length >= 5);
  });
});
