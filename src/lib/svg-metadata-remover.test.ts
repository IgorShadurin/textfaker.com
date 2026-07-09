import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanSvgMetadataText,
  createSvgMetadataRemoverCopyText,
  createSvgMetadataRemoverDownloadName,
  detectSvgMetadataRemoverFileSupport,
  formatSvgMetadataRemoverBytes,
} from "./svg-metadata-remover";

test("detects SVG files from extension or MIME type", () => {
  assert.equal(
    detectSvgMetadataRemoverFileSupport({
      name: "icon.svg",
      size: 10,
      type: "",
    }),
    true
  );
  assert.equal(
    detectSvgMetadataRemoverFileSupport({
      name: "graphic.txt",
      size: 10,
      type: "image/svg+xml",
    }),
    true
  );
  assert.equal(
    detectSvgMetadataRemoverFileSupport({
      name: "photo.png",
      size: 10,
      type: "image/png",
    }),
    false
  );
});

test("cleans metadata comments wrappers and editor attributes", () => {
  const result = cleanSvgMetadataText(
    `<?xml version="1.0"?>
    <!DOCTYPE svg>
    <svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" viewBox="0 0 10 10" inkscape:version="1.3">
      <!-- editor note -->
      <metadata><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"></rdf:RDF></metadata>
      <title>Icon title</title>
      <desc>Icon description</desc>
      <rect width="10" height="10"/>
    </svg>`,
    { fileName: "icon.svg" }
  );

  assert.equal(result.fileName, "icon.svg");
  assert.equal(result.removedComments, 1);
  assert.equal(result.removedMetadataElements, 1);
  assert.equal(result.removedEditorAttributes, 1);
  assert.equal(result.removedXmlDeclaration, true);
  assert.equal(result.removedDoctype, true);
  assert.equal(result.removedAccessibilityElements, 0);
  assert.doesNotMatch(result.cleanedSvg, /metadata|editor note|DOCTYPE|\?xml/i);
  assert.match(result.cleanedSvg, /<title>Icon title<\/title>/);
  assert.match(result.cleanedSvg, /<desc>Icon description<\/desc>/);
  assert.ok(result.bytesRemoved > 0);
  assert.ok(result.percentRemoved > 0);
});

test("can remove title and desc when accessibility preservation is disabled", () => {
  const result = cleanSvgMetadataText(
    '<svg><title>Decorative</title><desc>Only decorative</desc><path d="M0 0"/></svg>',
    { preserveDesc: false, preserveTitle: false }
  );

  assert.equal(result.removedAccessibilityElements, 2);
  assert.doesNotMatch(result.cleanedSvg, /<title>|<desc>/);
});

test("rejects empty text invalid XML and non-SVG roots", () => {
  assert.throws(() => cleanSvgMetadataText("   "), /Paste SVG code/);
  assert.throws(
    () => cleanSvgMetadataText("<html></html>"),
    /must have an <svg> root/
  );
  assert.throws(
    () => cleanSvgMetadataText("<svg><path></svg-nope>"),
    /valid SVG\/XML/
  );
});

test("creates labeled copy-all text with cleaned SVG", () => {
  const result = cleanSvgMetadataText(
    "<svg><!-- note --><metadata><x /></metadata><rect /></svg>",
    { fileName: "rect.svg" }
  );
  const copyText = createSvgMetadataRemoverCopyText(result);

  assert.match(copyText, /^File: rect\.svg$/m);
  assert.match(copyText, /^Comments removed: 1$/m);
  assert.match(copyText, /^Metadata elements removed: 1$/m);
  assert.match(copyText, /^Original size: /m);
  assert.match(copyText, /^Cleaned SVG: <svg><rect \/><\/svg>$/m);
});

test("formats byte values and download names", () => {
  assert.equal(formatSvgMetadataRemoverBytes(12), "12 B");
  assert.equal(formatSvgMetadataRemoverBytes(1536), "1.5 KB");
  assert.equal(
    createSvgMetadataRemoverDownloadName("My Icon.svg"),
    "My-Icon-metadata-cleaned.svg"
  );
});
