import assert from "node:assert/strict";
import test from "node:test";
import {
  createSvgOptimizerCopyText,
  createSvgOptimizerDownloadName,
  detectSvgOptimizerFileSupport,
  formatSvgOptimizerBytes,
  optimizeSvgText,
} from "./svg-optimizer";

test("detects SVG files from extension or MIME type", () => {
  assert.equal(
    detectSvgOptimizerFileSupport({
      name: "icon.svg",
      size: 10,
      type: "",
    }),
    true
  );
  assert.equal(
    detectSvgOptimizerFileSupport({
      name: "graphic.txt",
      size: 10,
      type: "image/svg+xml",
    }),
    true
  );
  assert.equal(
    detectSvgOptimizerFileSupport({
      name: "photo.png",
      size: 10,
      type: "image/png",
    }),
    false
  );
});

test("optimizes valid SVG text and reports byte savings", () => {
  const result = optimizeSvgText(
    `<?xml version="1.0"?>
    <svg width = "10" height = "10" xmlns = "http://www.w3.org/2000/svg">
      <!-- editor note -->
      <path d = "M0 0 L10 10" />
    </svg>`,
    { fileName: "line.svg" }
  );

  assert.equal(result.fileName, "line.svg");
  assert.equal(
    result.optimizedSvg,
    '<svg width="10" height="10" xmlns="http://www.w3.org/2000/svg"><path d="M0 0 L10 10"/></svg>'
  );
  assert.ok(result.bytesSaved > 0);
  assert.ok(result.percentSaved > 0);
});

test("rejects empty text and non-SVG XML roots", () => {
  assert.throws(() => optimizeSvgText("   "), /Paste SVG code/);
  assert.throws(
    () => optimizeSvgText("<html></html>"),
    /must have an <svg> root/
  );
});

test("rejects obviously incomplete SVG XML", () => {
  assert.throws(
    () => optimizeSvgText("<svg><path></svg-nope>"),
    /valid SVG\/XML/
  );
});

test("creates labeled copy-all text with optimized SVG", () => {
  const result = optimizeSvgText('<svg><rect width = "1" /></svg>', {
    fileName: "rect.svg",
  });
  const copyText = createSvgOptimizerCopyText(result);

  assert.match(copyText, /^File: rect\.svg$/m);
  assert.match(copyText, /^Original size: /m);
  assert.match(copyText, /^Optimized SVG: <svg><rect width="1"\/><\/svg>$/m);
});

test("formats byte values and download names", () => {
  assert.equal(formatSvgOptimizerBytes(12), "12 B");
  assert.equal(formatSvgOptimizerBytes(1536), "1.5 KB");
  assert.equal(
    createSvgOptimizerDownloadName("My Icon.svg"),
    "My-Icon-optimized.svg"
  );
});
