import assert from "node:assert/strict";
import test from "node:test";
import {
  createSvgColorExtractorCopyText,
  createSvgColorReplacementDownloadName,
  detectSvgColorExtractorReplacerFileSupport,
  extractSvgColors,
  replaceSvgColors,
} from "./svg-color-extractor-replacer";

test("detects SVG files from extension or MIME type", () => {
  assert.equal(
    detectSvgColorExtractorReplacerFileSupport({
      name: "icon.svg",
      size: 10,
      type: "",
    }),
    true
  );
  assert.equal(
    detectSvgColorExtractorReplacerFileSupport({
      name: "graphic.txt",
      size: 10,
      type: "image/svg+xml",
    }),
    true
  );
  assert.equal(
    detectSvgColorExtractorReplacerFileSupport({
      name: "photo.png",
      size: 10,
      type: "image/png",
    }),
    false
  );
});

test("extracts attribute style and inline CSS colors", () => {
  const result = extractSvgColors(
    `<svg xmlns="http://www.w3.org/2000/svg">
      <style>
        .a { fill: hsl(120, 100%, 50%); stroke: var(--icon-stroke); }
      </style>
      <linearGradient id="g"><stop stop-color="#f80" /></linearGradient>
      <rect fill="#ff8800" stroke="rgb(0, 128, 255)" />
      <circle style="fill: red; flood-color: transparent; color: currentColor" />
    </svg>`,
    { fileName: "icon.svg" }
  );

  assert.equal(result.fileName, "icon.svg");
  assert.equal(result.colors.length, 7);
  const orange = result.colors.find(
    (color) => color.normalizedColor === "#ff8800"
  );
  assert.equal(orange?.count, 2);
  assert.deepEqual(orange?.originals.sort(), ["#f80", "#ff8800"]);
  assert.equal(
    result.colors.find((color) => color.original === "red")?.normalizedColor,
    "#ff0000"
  );
  assert.equal(
    result.colors.find((color) => color.original === "currentColor")?.type,
    "reference"
  );
  assert.equal(
    result.colors.find((color) => color.original === "var(--icon-stroke)")
      ?.type,
    "paint"
  );
  assert.ok(
    result.colors.some((color) =>
      color.usages.some((usage) => usage.source === "inline style")
    )
  );
});

test("returns a normal no-color result for valid SVG without colors", () => {
  const result = extractSvgColors('<svg><path d="M0 0" /></svg>');

  assert.equal(result.colors.length, 0);
});

test("rejects empty text invalid XML and non-SVG roots", () => {
  assert.throws(() => extractSvgColors("   "), /Paste SVG code/);
  assert.throws(
    () => extractSvgColors("<html></html>"),
    /must have an <svg> root/
  );
  assert.throws(
    () => extractSvgColors("<svg><path></svg-nope>"),
    /valid SVG\/XML/
  );
});

test("applies multiple replacement rules to SVG text", () => {
  const extraction = extractSvgColors(
    '<svg><rect fill="#111" stroke="red" /><path style="fill:#111" /></svg>',
    { fileName: "logo.svg" }
  );
  const result = replaceSvgColors(extraction, [
    { from: "#111", to: "#222222" },
    { from: "red", to: "rgb(0, 128, 255)" },
  ]);

  assert.equal(result.replacementCount, 3);
  assert.match(result.modifiedSvg, /fill="#222222"/);
  assert.match(result.modifiedSvg, /stroke="rgb\(0, 128, 255\)"/);
  assert.match(result.modifiedSvg, /style="fill:#222222"/);
});

test("replaces every original token in a normalized color group", () => {
  const extraction = extractSvgColors(
    '<svg><stop stop-color="#f80" /><rect fill="#ff8800" /></svg>',
    { fileName: "logo.svg" }
  );
  const result = replaceSvgColors(extraction, [
    { from: "#f80", to: "#123456" },
  ]);

  assert.equal(result.replacementCount, 2);
  assert.match(result.modifiedSvg, /stop-color="#123456"/);
  assert.match(result.modifiedSvg, /fill="#123456"/);
  assert.doesNotMatch(result.modifiedSvg, /#f80|#ff8800/);
});

test("creates labeled copy-all text and download names", () => {
  const extraction = extractSvgColors('<svg><rect fill="#123" /></svg>', {
    fileName: "My Icon.svg",
  });
  const result = replaceSvgColors(extraction, [{ from: "#123", to: "#456" }]);
  const copyText = createSvgColorExtractorCopyText(result);

  assert.match(copyText, /^File: My Icon\.svg$/m);
  assert.match(copyText, /^Colors found: 1$/m);
  assert.match(
    copyText,
    /^Color #123: count 1; originals #123; normalized #112233;/m
  );
  assert.match(copyText, /^Replacement rules: 1$/m);
  assert.match(copyText, /^Modified SVG: <svg><rect fill="#456" \/><\/svg>$/m);
  assert.equal(
    createSvgColorReplacementDownloadName("My Icon.svg"),
    "My-Icon-colors-replaced.svg"
  );
});
