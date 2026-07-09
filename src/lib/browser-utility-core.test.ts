import assert from "node:assert/strict";
import { test } from "node:test";
import { zipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import {
  browserUtilityToolConfigs,
  browserUtilityToolDefinitions,
} from "./browser-utility-definitions";
import {
  runDataTool,
  runFileTool,
  runGeneralUtilityTool,
  runPdfTool,
} from "./browser-utility-core";

test("browser utility definitions expose 150 unique tools", () => {
  assert.equal(browserUtilityToolConfigs.length, 150);
  assert.equal(browserUtilityToolDefinitions.length, 150);
  assert.equal(
    new Set(browserUtilityToolConfigs.map((config) => config.slug)).size,
    150
  );
  assert.ok(
    browserUtilityToolConfigs.every((config) =>
      browserUtilityToolDefinitions.some((tool) => tool.slug === config.slug)
    )
  );
});

test("general image utilities return deterministic upload checks", async () => {
  const png = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x05, 0x00, 0x00, 0x00, 0x02, 0xd0,
    0x08, 0x02, 0x00, 0x00, 0x00,
  ]);

  const result = await runGeneralUtilityTool(
    "youtube-thumbnail-checker-compressor",
    {
      files: [{ bytes: png, name: "thumbnail.png", type: "image/png" }],
    }
  );

  assert.equal(result.summaryLabel, "Image checked");
  assert.match(result.copyText, /Width: 1280/);
  assert.match(result.copyText, /Height: 720/);
  assert.match(result.copyText, /Size check: Pass/);
});

test("general image utility pickers expose explicit supported formats", () => {
  const depop = browserUtilityToolConfigs.find(
    (config) => config.slug === "depop-photo-checker"
  );
  assert.ok(depop);
  assert.equal(
    depop.fileText,
    "Choose an image. The tool checks dimensions, file size, format, and upload-risk signals locally."
  );
  assert.match(depop.accept, /\.jpg/);
  assert.match(depop.accept, /\.png/);
  assert.match(depop.accept, /image\/webp/);
  assert.doesNotMatch(depop.accept, /image\/\*/);

  const video = browserUtilityToolConfigs.find(
    (config) => config.slug === "video-aspect-ratio-checker"
  );
  assert.ok(video);
  assert.doesNotMatch(video.accept, /video\/\*/);

  const audio = browserUtilityToolConfigs.find(
    (config) => config.slug === "podcast-lufs-checker"
  );
  assert.ok(audio);
  assert.doesNotMatch(audio.accept, /audio\/\*/);
});

test("general image utilities read WebP dimensions consistently", async () => {
  const webp = new Uint8Array(
    await sharp({
      create: {
        background: "#ffffff",
        channels: 3,
        height: 1200,
        width: 1200,
      },
    })
      .webp({ lossless: true })
      .toBuffer()
  );

  const result = await runGeneralUtilityTool("depop-photo-checker", {
    files: [{ bytes: webp, name: "listing.webp", type: "image/webp" }],
  });

  assert.equal(result.summaryLabel, "Image checked");
  assert.match(result.copyText, /Format: WebP/);
  assert.match(result.copyText, /Width: 1200/);
  assert.match(result.copyText, /Height: 1200/);
});

test("general subtitle utilities convert, shift, and report cues", async () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:00:01.000 --> 00:00:03.000",
    "Hello world",
  ].join("\n");

  const converted = await runGeneralUtilityTool("vtt-to-srt-converter", {
    text: vtt,
  });
  assert.equal(converted.downloads?.[0]?.fileName, "captions.srt");
  assert.match(
    converted.textBlocks?.[0]?.text ?? "",
    /00:00:01,000 --> 00:00:03,000/
  );

  const shifted = await runGeneralUtilityTool("srt-time-shifter", {
    auxiliaryText: "2",
    text: converted.textBlocks?.[0]?.text,
  });
  assert.match(
    shifted.textBlocks?.[0]?.text ?? "",
    /00:00:03,000 --> 00:00:05,000/
  );

  const speed = await runGeneralUtilityTool("srt-reading-speed-checker", {
    text: converted.textBlocks?.[0]?.text,
  });
  assert.match(speed.copyText, /Cue 1:/);
});

test("general PDF and media utilities expose checker output", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage([300, 200]);
  const pdfBytes = await pdf.save();

  const pdfResult = await runGeneralUtilityTool("pdf-attachment-size-checker", {
    auxiliaryText: "25MB",
    files: [{ bytes: pdfBytes, name: "sample.pdf", type: "application/pdf" }],
  });
  assert.equal(pdfResult.summaryValue, "1 page(s)");
  assert.match(pdfResult.copyText, /Target status: Under target/);

  const media = await runGeneralUtilityTool("video-bitrate-duration-checker", {
    auxiliaryText: "10",
    files: [
      {
        bytes: new Uint8Array(1_000_000),
        name: "clip.mp4",
        type: "video/mp4",
      },
    ],
  });
  assert.match(media.copyText, /Estimated bitrate: 800 kbps/);
});

test("data utilities format JSON, convert CSV, and decode JWT", () => {
  const json = runDataTool("json-format", { text: '{"name":"Ada"}' });
  assert.equal(json.summaryLabel, "Valid JSON");
  assert.match(json.textBlocks?.[0]?.text ?? "", /"name": "Ada"/);

  const csv = runDataTool("csv-to-json", {
    text: "name,score\nAda,5\nGrace,7",
  });
  assert.equal(csv.summaryValue, "2 row(s)");
  assert.match(csv.textBlocks?.[0]?.text ?? "", /"Grace"/);

  const header = Buffer.from(
    JSON.stringify({ alg: "none", typ: "JWT" })
  ).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ sub: "123" })).toString(
    "base64url"
  );
  const jwt = runDataTool("jwt-decode", { text: `${header}.${payload}.` });
  assert.equal(jwt.summaryLabel, "JWT decoded");
  assert.match(jwt.copyText, /"sub": "123"/);
});

test("file utilities hash, gzip, gunzip, and view zip entries", () => {
  const bytes = new TextEncoder().encode("hello");
  const checksum = runFileTool("checksum", {
    file: { bytes, name: "hello.txt", type: "text/plain" },
  });
  assert.match(checksum.copyText, /SHA-256: 2cf24dba/);

  const gzip = runFileTool("gzip", {
    file: { bytes, name: "hello.txt", type: "text/plain" },
  });
  assert.equal(gzip.downloads?.[0]?.fileName, "hello.txt.gz");
  const gunzip = runFileTool("gunzip", {
    file: {
      bytes: gzip.downloads?.[0]?.bytes ?? new Uint8Array(),
      name: "hello.txt.gz",
      type: "application/gzip",
    },
  });
  assert.equal(new TextDecoder().decode(gunzip.downloads?.[0]?.bytes), "hello");

  const zip = zipSync({ "a.txt": bytes });
  const zipView = runFileTool("zip-viewer", {
    file: { bytes: zip, name: "archive.zip", type: "application/zip" },
  });
  assert.match(zipView.copyText, /a\.txt/);
});

test("pdf utilities inspect, split, and merge PDFs", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage([300, 200]);
  pdf.addPage([400, 300]);
  const bytes = await pdf.save();

  const pageCount = await runPdfTool("page-count", {
    files: [{ bytes, name: "sample.pdf", type: "application/pdf" }],
  });
  assert.equal(pageCount.summaryValue, "2");

  const split = await runPdfTool("split", {
    files: [{ bytes, name: "sample.pdf", type: "application/pdf" }],
  });
  assert.equal(split.summaryValue, "2 file(s)");
  assert.equal(split.downloads?.[0]?.mimeType, "application/zip");

  const merged = await runPdfTool("merge", {
    files: [
      { bytes, name: "a.pdf", type: "application/pdf" },
      { bytes, name: "b.pdf", type: "application/pdf" },
    ],
  });
  assert.equal(merged.summaryValue, "4 page(s)");
  assert.equal(merged.downloads?.[0]?.mimeType, "application/pdf");
});
