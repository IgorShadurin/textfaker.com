import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createFaviconHtmlSnippet,
  createFaviconBrowserconfigSnippet,
  createFaviconManifestSnippet,
  createFaviconPackCopyText,
  createIcoFileBytes,
  createZipFileBytes,
  detectFaviconAppIconFileSupport,
  faviconManifestIconSpecs,
  faviconAppIconSupportedFileTypes,
  faviconPngAssetSpecs,
  getFaviconAppIconAcceptValue,
  normalizeFaviconSvgSourceForDecode,
  normalizeFaviconAssetPath,
} from "./favicon-app-icon-pack-generator";

describe("favicon app icon pack generator helpers", () => {
  it("builds an accept value from supported source image types", () => {
    const acceptValue = getFaviconAppIconAcceptValue();

    for (const fileType of faviconAppIconSupportedFileTypes) {
      assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
      for (const mimeType of fileType.inputMimeTypes) {
        assert.match(acceptValue, new RegExp(escapeRegExp(mimeType)));
      }
    }
  });

  it("detects supported favicon source images by extension or MIME type", () => {
    assert.equal(
      detectFaviconAppIconFileSupport({ name: "logo.SVG", type: "" })
        ?.extension,
      ".svg"
    );
    assert.equal(
      detectFaviconAppIconFileSupport({
        name: "uploaded-file",
        type: "image/webp",
      })?.extension,
      ".webp"
    );
    assert.equal(
      detectFaviconAppIconFileSupport({
        name: "archive.zip",
        type: "application/zip",
      }),
      undefined
    );
  });

  it("normalizes asset paths for snippets", () => {
    assert.equal(normalizeFaviconAssetPath(""), "/");
    assert.equal(normalizeFaviconAssetPath("icons"), "/icons/");
    assert.equal(normalizeFaviconAssetPath("/assets/icons/"), "/assets/icons/");
  });

  it("adds missing SVG decode dimensions from viewBox", () => {
    const svg = normalizeFaviconSvgSourceForDecode(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 384"><rect width="512" height="384"/></svg>'
    );

    assert.match(svg, /<svg[^>]*width="512"/);
    assert.match(svg, /<svg[^>]*height="384"/);
  });

  it("rejects unsafe SVG source before browser decoding", () => {
    assert.throws(
      () =>
        normalizeFaviconSvgSourceForDecode(
          '<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>'
        ),
      /script or event handlers/
    );
    assert.throws(
      () =>
        normalizeFaviconSvgSourceForDecode(
          '<svg viewBox="0 0 10 10"><image href="https://example.com/a.png"/></svg>'
        ),
      /external resources/
    );
  });

  it("creates deployable HTML and manifest snippets", () => {
    const options = {
      appName: "Demo App",
      themeColor: "#112233",
      backgroundColor: "#ffffff",
      assetPath: "icons",
      includeMaskableIcon: true,
    };

    const html = createFaviconHtmlSnippet(options);
    const manifest = JSON.parse(createFaviconManifestSnippet(options)) as {
      name: string;
      icons: { src: string; sizes: string; purpose: string }[];
    };

    assert.match(html, /href="\/icons\/favicon.ico"/);
    assert.match(html, /apple-touch-icon/);
    assert.equal(manifest.name, "Demo App");
    assert.equal(manifest.icons.length, faviconManifestIconSpecs.length + 1);
    assert.deepEqual(
      manifest.icons.map((icon) => icon.purpose),
      [...faviconManifestIconSpecs.map(() => "any"), "maskable"]
    );
    assert.deepEqual(
      manifest.icons.map((icon) => icon.sizes),
      [
        "72x72",
        "96x96",
        "128x128",
        "144x144",
        "152x152",
        "192x192",
        "384x384",
        "512x512",
        "512x512",
      ]
    );
  });

  it("keeps deployable image asset sizes aligned with web manifest output", () => {
    assert.deepEqual(
      faviconManifestIconSpecs.map((spec) => spec.width),
      [72, 96, 128, 144, 152, 192, 384, 512]
    );
    assert.ok(
      faviconPngAssetSpecs.some(
        (spec) => spec.fileName === "mstile-150x150.png"
      )
    );

    const browserconfig = createFaviconBrowserconfigSnippet({
      appName: "Demo App",
      themeColor: "#112233",
      backgroundColor: "#ffffff",
      assetPath: "icons",
      includeMaskableIcon: true,
    });

    assert.match(browserconfig, /\/icons\/mstile-150x150\.png/);
  });

  it("creates an ICO file with PNG payload entries", () => {
    const bytes = createIcoFileBytes([
      { width: 16, height: 16, pngBytes: new Uint8Array([1, 2, 3]) },
      { width: 32, height: 32, pngBytes: new Uint8Array([4, 5]) },
    ]);
    const view = new DataView(bytes.buffer);

    assert.equal(view.getUint16(0, true), 0);
    assert.equal(view.getUint16(2, true), 1);
    assert.equal(view.getUint16(4, true), 2);
    assert.equal(bytes[6], 16);
    assert.equal(bytes[22], 32);
    assert.deepEqual(Array.from(bytes.slice(-2)), [4, 5]);
  });

  it("creates an uncompressed ZIP file with central directory markers", () => {
    const bytes = createZipFileBytes([
      { fileName: "favicon-16x16.png", bytes: new Uint8Array([1, 2, 3]) },
      { fileName: "manifest.webmanifest", bytes: new Uint8Array([4, 5]) },
    ]);
    const view = new DataView(bytes.buffer);

    assert.equal(view.getUint32(0, true), 0x04034b50);
    assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
    assert.equal(view.getUint16(bytes.length - 12, true), 2);
  });

  it("creates labeled copy text for generated results", () => {
    const text = createFaviconPackCopyText({
      assets: [
        {
          fileName: "favicon.ico",
          width: 48,
          height: 48,
          format: "ICO",
          purpose: "Multi-size favicon",
          size: 128,
        },
      ],
      htmlSnippet: '<link rel="icon" href="/favicon.ico">',
      manifestSnippet: '{\n  "icons": []\n}\n',
      browserconfigSnippet: "<browserconfig />\n",
      warnings: [],
    });

    assert.match(text, /Generated assets:/);
    assert.match(text, /favicon.ico: ICO, 48 x 48/);
    assert.match(text, /Warnings:\nNo warnings\./);
    assert.match(text, /HTML snippet:/);
    assert.match(text, /Manifest snippet:/);
  });
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
