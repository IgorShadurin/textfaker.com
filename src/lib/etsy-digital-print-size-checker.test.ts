import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { zipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import {
  analyzeEtsyDigitalPrintDimensions,
  analyzeEtsyPdfFile,
  analyzeEtsyZipFile,
  detectEtsyDigitalPrintFileSupport,
  etsyInstantDownloadMaxBytes,
  getEtsyDigitalPrintAcceptValue,
} from "./etsy-digital-print-size-checker";

function fileLike(name: string, type: string, size = 1024) {
  return { name, size, type } as File;
}

describe("etsy digital print size checker", () => {
  it("builds accept values and detects supported delivery files", () => {
    const accept = getEtsyDigitalPrintAcceptValue();
    assert.equal(accept.includes("application/pdf"), true);
    assert.equal(accept.includes(".zip"), true);
    assert.equal(
      detectEtsyDigitalPrintFileSupport(fileLike("wall-art.jpg", "")).isImage,
      true
    );
    assert.equal(
      detectEtsyDigitalPrintFileSupport(fileLike("delivery.PDF", "")).isPdf,
      true
    );
    assert.equal(
      detectEtsyDigitalPrintFileSupport(fileLike("bundle.zip", "")).isZip,
      true
    );
    assert.equal(
      detectEtsyDigitalPrintFileSupport(fileLike("notes.docx", "")).isSupported,
      false
    );
  });

  it("finds print-ready Etsy sizes from image dimensions", () => {
    const analysis = analyzeEtsyDigitalPrintDimensions({
      fileName: "botanical-print.jpg",
      fileSize: 8 * 1024 * 1024,
      fileType: "image/jpeg",
      height: 5400,
      width: 3600,
    });

    assert.ok(analysis);
    assert.equal(analysis.overallStatus, "pass");
    assert.equal(analysis.fileStatus, "pass");
    assert.equal(analysis.aspectRatio, "2:3");
    assert.equal(
      analysis.printChecks.some(
        (check) =>
          check.targetLabel === "12 x 18 in" &&
          check.ppiStatus === "pass" &&
          check.ratioStatus === "exact"
      ),
      true
    );
    assert.equal(analysis.copyText.includes("12 x 18 in"), true);
  });

  it("flags oversized Etsy instant-download files", () => {
    const analysis = analyzeEtsyDigitalPrintDimensions({
      fileName: "large-poster.png",
      fileSize: etsyInstantDownloadMaxBytes + 1,
      fileType: "image/png",
      height: 7200,
      width: 4800,
    });

    assert.ok(analysis);
    assert.equal(analysis.fileStatus, "fail");
    assert.equal(analysis.overallStatus, "fail");
    assert.equal(analysis.fileStatusMessage.includes("20 MB"), true);
  });

  it("handles manual dimensions without file-size validation", () => {
    const analysis = analyzeEtsyDigitalPrintDimensions({
      height: 3000,
      sourceKind: "manual",
      width: 2400,
    });

    assert.ok(analysis);
    assert.equal(analysis.fileStatus, "warn");
    assert.equal(analysis.fileName, "manual dimensions");
    assert.equal(
      analysis.printChecks.some(
        (check) =>
          check.targetLabel === "8 x 10 in" &&
          check.ppiStatus === "pass" &&
          check.ratioStatus === "exact"
      ),
      true
    );
  });

  it("reads PDF page boxes locally", async () => {
    const pdf = await PDFDocument.create();
    pdf.addPage([612, 792]);
    const bytes = await pdf.save();
    const analysis = await analyzeEtsyPdfFile({
      bytes,
      name: "letter-size-art.pdf",
      size: bytes.length,
    });

    assert.equal(analysis.pageCount, 1);
    assert.equal(analysis.pages[0].widthIn, 8.5);
    assert.equal(analysis.pages[0].heightIn, 11);
    assert.equal(analysis.copyText.includes("PDF raster image PPI"), true);
  });

  it("summarizes ZIP entries and unsupported files", () => {
    const bytes = zipSync({
      "print-8x10.jpg": new Uint8Array([1, 2, 3]),
      "readme.txt": new Uint8Array([4]),
      "license.exe": new Uint8Array([5]),
    });
    const analysis = analyzeEtsyZipFile({
      bytes,
      name: "etsy-delivery.zip",
      size: bytes.length,
    });

    assert.equal(analysis.entryCount, 3);
    assert.equal(analysis.allowedEntryCount, 2);
    assert.equal(analysis.unsupportedEntries[0].name, "license.exe");
    assert.equal(analysis.copyText.includes("Unsupported entries: 1"), true);
  });
});
