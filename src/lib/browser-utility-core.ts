import { gunzipSync, gzipSync, unzipSync, zipSync } from "fflate";
import { XMLBuilder, XMLParser } from "fast-xml-parser";
import { md5, sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha512 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { getGeneralBrowserUtilityPreset } from "./general-browser-utility-presets";
import Papa from "papaparse";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import YAML from "yaml";

export type UtilitySection = {
  rows: Record<string, string | number | boolean | null | undefined>;
  title: string;
};

export type UtilityTextBlock = {
  text: string;
  title: string;
};

export type UtilityDownload = {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
};

export type UtilityResult = {
  copyText: string;
  downloads?: UtilityDownload[];
  isLarge?: boolean;
  sections: UtilitySection[];
  summaryLabel: string;
  summaryValue: string;
  textBlocks?: UtilityTextBlock[];
};

export type DataToolOperation =
  | "base64-to-file"
  | "csv-to-json"
  | "csv-validator"
  | "html-entity"
  | "json-diff"
  | "json-format"
  | "json-minify"
  | "json-to-csv"
  | "json-to-xml"
  | "json-to-yaml"
  | "jwt-decode"
  | "timestamp"
  | "url-codec"
  | "xml-format"
  | "xml-to-json"
  | "yaml-format"
  | "yaml-to-json";

export type FileToolOperation =
  | "base64-to-file"
  | "checksum"
  | "checksum-verify"
  | "file-to-base64"
  | "file-type"
  | "gzip"
  | "gunzip"
  | "hex-viewer"
  | "zip-viewer";

export type PdfToolOperation =
  | "extract-pages"
  | "images-to-pdf"
  | "merge"
  | "metadata"
  | "page-count"
  | "page-size"
  | "pdf-to-images"
  | "remove-metadata"
  | "reorder-pages"
  | "rotate-pages"
  | "split"
  | "text-extract";

export type DataToolInput = {
  auxiliaryText?: string;
  text: string;
};

export type FileToolInput = {
  expectedChecksum?: string;
  file: {
    bytes: Uint8Array;
    name: string;
    type?: string;
  };
};

export type PdfToolInput = {
  angle?: number;
  files: Array<{
    bytes: Uint8Array;
    name: string;
    type?: string;
  }>;
  pageSpec?: string;
};

export type GeneralUtilityInput = {
  auxiliaryText?: string;
  files?: Array<{
    bytes: Uint8Array;
    name: string;
    type?: string;
  }>;
  text?: string;
};

type CsvRow = Record<string, unknown>;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function runDataTool(
  operation: DataToolOperation,
  input: DataToolInput
): UtilityResult {
  if (operation === "json-format") return formatJson(input.text);
  if (operation === "json-minify") return minifyJson(input.text);
  if (operation === "json-diff") {
    return diffJson(input.text, input.auxiliaryText ?? "");
  }
  if (operation === "json-to-csv") return jsonToCsv(input.text);
  if (operation === "csv-to-json") return csvToJson(input.text);
  if (operation === "csv-validator") return validateCsv(input.text);
  if (operation === "yaml-format") return formatYaml(input.text);
  if (operation === "yaml-to-json") return yamlToJson(input.text);
  if (operation === "json-to-yaml") return jsonToYaml(input.text);
  if (operation === "xml-format") return formatXml(input.text);
  if (operation === "xml-to-json") return xmlToJson(input.text);
  if (operation === "json-to-xml") return jsonToXml(input.text);
  if (operation === "url-codec") return urlCodec(input.text);
  if (operation === "html-entity") return htmlEntityCodec(input.text);
  if (operation === "jwt-decode") return decodeJwt(input.text);
  if (operation === "timestamp") return convertTimestamp(input.text);
  if (operation === "base64-to-file") {
    return base64ToFileResult(input.text);
  }

  throw new Error(`Unsupported data operation: ${operation}`);
}

export function runFileTool(
  operation: FileToolOperation,
  input: FileToolInput
): UtilityResult {
  if (operation === "checksum") return fileChecksums(input.file);
  if (operation === "checksum-verify") return verifyChecksum(input);
  if (operation === "file-type") return detectFileTypeResult(input.file);
  if (operation === "hex-viewer") return hexViewer(input.file);
  if (operation === "file-to-base64") return fileToBase64(input.file);
  if (operation === "gzip") return gzipFile(input.file);
  if (operation === "gunzip") return gunzipFile(input.file);
  if (operation === "zip-viewer") return zipViewer(input.file);
  if (operation === "base64-to-file") {
    return base64ToFileResult(textDecoder.decode(input.file.bytes));
  }

  throw new Error(`Unsupported file operation: ${operation}`);
}

export async function runPdfTool(
  operation: PdfToolOperation,
  input: PdfToolInput
): Promise<UtilityResult> {
  if (operation === "metadata") return pdfMetadata(input.files[0]);
  if (operation === "remove-metadata") return removePdfMetadata(input.files[0]);
  if (operation === "page-count") return pdfPageCount(input.files[0]);
  if (operation === "page-size") return pdfPageSizes(input.files[0]);
  if (operation === "split") return splitPdf(input.files[0]);
  if (operation === "merge") return mergePdfs(input.files);
  if (operation === "extract-pages") {
    return extractPdfPages(input.files[0], input.pageSpec ?? "1");
  }
  if (operation === "reorder-pages") {
    return reorderPdfPages(input.files[0], input.pageSpec ?? "1");
  }
  if (operation === "rotate-pages") {
    return rotatePdfPages(input.files[0], input.angle ?? 90);
  }
  if (operation === "images-to-pdf") return imagesToPdf(input.files);
  if (operation === "text-extract") return pdfTextExtractNotice(input.files[0]);
  if (operation === "pdf-to-images") return pdfToImagesNotice(input.files[0]);

  throw new Error(`Unsupported PDF operation: ${operation}`);
}

export async function runGeneralUtilityTool(
  slug: string,
  input: GeneralUtilityInput
): Promise<UtilityResult> {
  const preset = getGeneralBrowserUtilityPreset(slug);
  if (!preset) throw new Error(`Unsupported general utility: ${slug}`);

  if (preset.mode === "subtitle") {
    return runSubtitleUtility(
      slug,
      input.text ?? "",
      input.auxiliaryText ?? ""
    );
  }

  const files = input.files ?? [];
  const totalBytes = files.reduce((sum, file) => sum + file.bytes.length, 0);
  if (files.length === 0) throw new Error("Choose a local file first.");
  if (totalBytes > 100 * 1024 * 1024) {
    throw new Error(
      "This browser tool accepts up to 100 MB at a time. Use a smaller file or split the job first."
    );
  }

  if (preset.mode === "archive") {
    return archiveChecklistResult(preset.name, files[0]!);
  }
  if (preset.mode === "pdf") {
    return pdfChecklistResult(
      slug,
      preset.name,
      files[0]!,
      input.auxiliaryText ?? ""
    );
  }
  if (preset.mode === "media") {
    return mediaChecklistResult(
      slug,
      preset.name,
      files[0]!,
      input.auxiliaryText ?? ""
    );
  }
  return imageChecklistResult(
    slug,
    preset.name,
    files[0]!,
    input.auxiliaryText ?? ""
  );
}

function formatJson(text: string): UtilityResult {
  const parsed = parseJson(text);
  const formatted = JSON.stringify(parsed, null, 2);
  return textResult("Valid JSON", "Formatted", formatted, [
    rows("JSON summary", {
      "Top-level type": valueType(parsed),
      Bytes: utf8ByteLength(text),
      "Formatted bytes": utf8ByteLength(formatted),
    }),
  ]);
}

function minifyJson(text: string): UtilityResult {
  const parsed = parseJson(text);
  const minified = JSON.stringify(parsed);
  return textResult("Valid JSON", "Minified", minified, [
    rows("Size", {
      "Original bytes": utf8ByteLength(text),
      "Minified bytes": utf8ByteLength(minified),
      "Saved bytes": Math.max(
        0,
        utf8ByteLength(text) - utf8ByteLength(minified)
      ),
    }),
  ]);
}

function diffJson(leftText: string, rightText: string): UtilityResult {
  const left = parseJson(leftText);
  const right = parseJson(rightText);
  const diffs: string[] = [];
  compareValues(left, right, "$", diffs);
  const body =
    diffs.length > 0 ? diffs.join("\n") : "No JSON differences found.";
  return textResult("Differences", String(diffs.length), body, [
    rows("JSON diff", {
      Differences: diffs.length,
      "Left type": valueType(left),
      "Right type": valueType(right),
    }),
  ]);
}

function jsonToCsv(text: string): UtilityResult {
  const parsed = parseJson(text);
  const rowsValue = Array.isArray(parsed) ? parsed : [parsed];
  const csv = Papa.unparse(rowsValue as CsvRow[]);
  return textResult("CSV generated", `${rowsValue.length} row(s)`, csv, [
    rows("JSON to CSV", {
      Rows: rowsValue.length,
      Columns: csv.split("\n")[0]?.split(",").length ?? 0,
      Bytes: utf8ByteLength(csv),
    }),
  ]);
}

function csvToJson(text: string): UtilityResult {
  const parsed = Papa.parse<CsvRow>(text, {
    dynamicTyping: true,
    header: true,
    skipEmptyLines: true,
  });
  if (parsed.errors.length > 0) {
    throw new Error(parsed.errors.map((error) => error.message).join("; "));
  }
  const json = JSON.stringify(parsed.data, null, 2);
  return textResult("JSON generated", `${parsed.data.length} row(s)`, json, [
    rows("CSV to JSON", {
      Rows: parsed.data.length,
      Fields: parsed.meta.fields?.length ?? 0,
      Delimiter: parsed.meta.delimiter,
    }),
  ]);
}

function validateCsv(text: string): UtilityResult {
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: true,
  });
  const errors = parsed.errors.map((error) => error.message);
  const firstRow = parsed.data[0] ?? [];
  return textResult(
    errors.length === 0 ? "Valid CSV" : "CSV issues",
    errors.length === 0 ? "No errors" : `${errors.length} issue(s)`,
    errors.length === 0 ? "No CSV parser errors found." : errors.join("\n"),
    [
      rows("CSV validation", {
        Rows: parsed.data.length,
        Columns: Array.isArray(firstRow) ? firstRow.length : 0,
        Delimiter: parsed.meta.delimiter,
        Errors: errors.length,
      }),
    ]
  );
}

function formatYaml(text: string): UtilityResult {
  const parsed = YAML.parse(text);
  const formatted = YAML.stringify(parsed);
  return textResult("Valid YAML", "Formatted", formatted, [
    rows("YAML summary", {
      "Top-level type": valueType(parsed),
      Bytes: utf8ByteLength(formatted),
    }),
  ]);
}

function yamlToJson(text: string): UtilityResult {
  const parsed = YAML.parse(text);
  const json = JSON.stringify(parsed, null, 2);
  return textResult("JSON generated", valueType(parsed), json, [
    rows("YAML to JSON", {
      "Top-level type": valueType(parsed),
      Bytes: utf8ByteLength(json),
    }),
  ]);
}

function jsonToYaml(text: string): UtilityResult {
  const parsed = parseJson(text);
  const yaml = YAML.stringify(parsed);
  return textResult("YAML generated", valueType(parsed), yaml, [
    rows("JSON to YAML", {
      "Top-level type": valueType(parsed),
      Bytes: utf8ByteLength(yaml),
    }),
  ]);
}

function formatXml(text: string): UtilityResult {
  const parser = new XMLParser({
    ignoreAttributes: false,
    preserveOrder: false,
  });
  const parsed = parser.parse(text);
  const builder = new XMLBuilder({
    format: true,
    ignoreAttributes: false,
    indentBy: "  ",
  });
  const xml = builder.build(parsed);
  return textResult("Valid XML", "Formatted", xml, [
    rows("XML summary", {
      Bytes: utf8ByteLength(xml),
      "Top-level keys": Object.keys(parsed ?? {}).length,
    }),
  ]);
}

function xmlToJson(text: string): UtilityResult {
  const parser = new XMLParser({
    ignoreAttributes: false,
  });
  const parsed = parser.parse(text);
  const json = JSON.stringify(parsed, null, 2);
  return textResult("JSON generated", valueType(parsed), json, [
    rows("XML to JSON", {
      "Top-level keys": Object.keys(parsed ?? {}).length,
      Bytes: utf8ByteLength(json),
    }),
  ]);
}

function jsonToXml(text: string): UtilityResult {
  const parsed = parseJson(text);
  const builder = new XMLBuilder({
    format: true,
    ignoreAttributes: false,
    indentBy: "  ",
  });
  const root = isPlainObject(parsed) ? parsed : { root: parsed };
  const xml = builder.build(root);
  return textResult("XML generated", valueType(parsed), xml, [
    rows("JSON to XML", {
      "Top-level type": valueType(parsed),
      Bytes: utf8ByteLength(xml),
    }),
  ]);
}

function urlCodec(text: string): UtilityResult {
  const trimmed = text.trim();
  const decoded = safeDecodeURIComponent(trimmed);
  const encoded = encodeURIComponent(decoded);
  return textResult("URL encoded", `${encoded.length} chars`, encoded, [
    rows("URL codec", {
      "Input length": trimmed.length,
      "Decoded length": decoded.length,
      "Encoded length": encoded.length,
    }),
    rows("Decoded value", {
      Decoded: decoded,
    }),
  ]);
}

function htmlEntityCodec(text: string): UtilityResult {
  const encoded = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  const decoded = encoded
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
  return textResult("HTML entities", `${encoded.length} chars`, encoded, [
    rows("HTML entity codec", {
      "Input length": text.length,
      "Encoded length": encoded.length,
      "Decoded round trip": decoded === text,
    }),
  ]);
}

function decodeJwt(text: string): UtilityResult {
  const token = text.trim();
  const [headerPart, payloadPart, signaturePart = ""] = token.split(".");
  if (!headerPart || !payloadPart) {
    throw new Error("Paste a JWT with header.payload.signature sections.");
  }
  const header = JSON.parse(base64UrlDecodeToText(headerPart));
  const payload = JSON.parse(base64UrlDecodeToText(payloadPart));
  const now = Math.floor(Date.now() / 1000);
  const exp = typeof payload.exp === "number" ? payload.exp : null;
  const body = JSON.stringify({ header, payload }, null, 2);
  return textResult(
    "JWT decoded",
    exp && exp < now ? "Expired" : "Readable",
    body,
    [
      rows("JWT summary", {
        Algorithm: header.alg ?? "n/a",
        Type: header.typ ?? "n/a",
        Subject: payload.sub ?? "n/a",
        Issuer: payload.iss ?? "n/a",
        "Expires at": exp ? new Date(exp * 1000).toISOString() : "n/a",
        "Signature bytes": base64UrlToBytes(signaturePart).length,
      }),
    ]
  );
}

function convertTimestamp(text: string): UtilityResult {
  const value = text.trim();
  if (!value) throw new Error("Enter a Unix timestamp or ISO date.");
  const numberValue = Number(value);
  const date = Number.isFinite(numberValue)
    ? new Date(
        Math.abs(numberValue) > 99_999_999_999
          ? numberValue
          : numberValue * 1000
      )
    : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Enter a valid Unix timestamp or date string.");
  }
  const seconds = Math.floor(date.getTime() / 1000);
  const output = [
    `ISO: ${date.toISOString()}`,
    `Unix seconds: ${seconds}`,
    `Unix milliseconds: ${date.getTime()}`,
    `UTC: ${date.toUTCString()}`,
  ].join("\n");
  return textResult("Timestamp", date.toISOString(), output, [
    rows("Timestamp conversion", {
      ISO: date.toISOString(),
      "Unix seconds": seconds,
      "Unix milliseconds": date.getTime(),
      UTC: date.toUTCString(),
    }),
  ]);
}

function fileChecksums(file: FileToolInput["file"]): UtilityResult {
  const bytes = file.bytes;
  return textResult("SHA-256", bytesToHex(sha256(bytes)), checksumCopy(file), [
    rows("Checksums", {
      MD5: bytesToHex(md5(bytes)),
      "SHA-1": bytesToHex(sha1(bytes)),
      "SHA-256": bytesToHex(sha256(bytes)),
      "SHA-512": bytesToHex(sha512(bytes)),
    }),
    rows("File", {
      Name: file.name,
      Size: formatBytes(bytes.length),
      Type: file.type || "unknown",
    }),
  ]);
}

function verifyChecksum(input: FileToolInput): UtilityResult {
  const expected = (input.expectedChecksum ?? "").trim().toLowerCase();
  if (!expected) throw new Error("Enter the expected checksum.");
  const checksums = {
    md5: bytesToHex(md5(input.file.bytes)),
    sha1: bytesToHex(sha1(input.file.bytes)),
    sha256: bytesToHex(sha256(input.file.bytes)),
    sha512: bytesToHex(sha512(input.file.bytes)),
  };
  const matched = Object.entries(checksums).find(
    ([, value]) => value.toLowerCase() === expected
  );
  return textResult(
    "Checksum match",
    matched ? `Yes (${matched[0].toUpperCase()})` : "No",
    Object.entries(checksums)
      .map(([name, value]) => `${name.toUpperCase()}: ${value}`)
      .join("\n"),
    [
      rows("Verification", {
        "Expected checksum": expected,
        Match: Boolean(matched),
        Algorithm: matched?.[0].toUpperCase() ?? "n/a",
      }),
    ]
  );
}

function detectFileTypeResult(file: FileToolInput["file"]): UtilityResult {
  const signature = detectFileSignature(file.bytes, file.name, file.type);
  return textResult("Detected type", signature.label, signature.details, [
    rows("File type", {
      "Detected type": signature.label,
      Extension: signature.extension,
      "MIME type": signature.mimeType,
      "Browser MIME": file.type || "unknown",
      "Magic bytes": bytesToHex(file.bytes.slice(0, 16)).toUpperCase(),
    }),
  ]);
}

function hexViewer(file: FileToolInput["file"]): UtilityResult {
  const limit = Math.min(file.bytes.length, 4096);
  const lines: string[] = [];
  for (let offset = 0; offset < limit; offset += 16) {
    const chunk = file.bytes.slice(offset, offset + 16);
    const hex = Array.from(chunk, (byte) => byte.toString(16).padStart(2, "0"))
      .join(" ")
      .padEnd(47, " ");
    const ascii = Array.from(chunk, (byte) =>
      byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : "."
    ).join("");
    lines.push(`${offset.toString(16).padStart(8, "0")}  ${hex}  ${ascii}`);
  }
  const body = lines.join("\n");
  return textResult("Hex preview", `${limit} byte(s)`, body, [
    rows("Hex viewer", {
      "Preview bytes": limit,
      "Total bytes": file.bytes.length,
      Truncated: file.bytes.length > limit,
    }),
  ]);
}

function fileToBase64(file: FileToolInput["file"]): UtilityResult {
  const base64 = bytesToBase64(file.bytes);
  const dataUri = `data:${
    file.type || "application/octet-stream"
  };base64,${base64}`;
  return textResult("Base64", `${base64.length} chars`, dataUri, [
    rows("Base64 encoding", {
      "Input bytes": file.bytes.length,
      "Base64 chars": base64.length,
      "Data URI chars": dataUri.length,
    }),
  ]);
}

function base64ToFileResult(text: string): UtilityResult {
  const parsed = parseBase64Input(text);
  return {
    copyText: `Decoded bytes: ${parsed.bytes.length}\nMIME type: ${parsed.mimeType}\nFilename: ${parsed.fileName}`,
    downloads: [
      {
        bytes: parsed.bytes,
        fileName: parsed.fileName,
        mimeType: parsed.mimeType,
      },
    ],
    sections: [
      rows("Decoded file", {
        Bytes: parsed.bytes.length,
        "MIME type": parsed.mimeType,
        Filename: parsed.fileName,
      }),
    ],
    summaryLabel: "Decoded file",
    summaryValue: formatBytes(parsed.bytes.length),
  };
}

function gzipFile(file: FileToolInput["file"]): UtilityResult {
  const bytes = gzipSync(file.bytes);
  const fileName = `${file.name || "file"}.gz`;
  return downloadResult(
    "GZIP ready",
    formatBytes(bytes.length),
    fileName,
    bytes,
    "application/gzip",
    [
      rows("GZIP", {
        "Original size": formatBytes(file.bytes.length),
        "GZIP size": formatBytes(bytes.length),
        "Output filename": fileName,
      }),
    ]
  );
}

function gunzipFile(file: FileToolInput["file"]): UtilityResult {
  const bytes = gunzipSync(file.bytes);
  const fileName = file.name.replace(/\.gz$/i, "") || "decompressed-file";
  return downloadResult(
    "Decompressed file ready",
    formatBytes(bytes.length),
    fileName,
    bytes,
    "application/octet-stream",
    [
      rows("GZIP decompression", {
        "Compressed size": formatBytes(file.bytes.length),
        "Output size": formatBytes(bytes.length),
        "Output filename": fileName,
      }),
    ]
  );
}

function zipViewer(file: FileToolInput["file"]): UtilityResult {
  const entries = unzipSync(file.bytes);
  const lines = Object.entries(entries).map(
    ([name, bytes]) => `${name}\t${formatBytes(bytes.length)}`
  );
  return textResult("ZIP entries", String(lines.length), lines.join("\n"), [
    rows("ZIP file", {
      Entries: lines.length,
      "Archive size": formatBytes(file.bytes.length),
      "Total extracted bytes": formatBytes(
        Object.values(entries).reduce((sum, bytes) => sum + bytes.length, 0)
      ),
    }),
  ]);
}

async function pdfMetadata(file: PdfToolInput["files"][number] | undefined) {
  const pdf = await loadPdfFile(file);
  const info = {
    Author: pdf.getAuthor() ?? "n/a",
    Creator: pdf.getCreator() ?? "n/a",
    Keywords: pdf.getKeywords() ?? "n/a",
    Producer: pdf.getProducer() ?? "n/a",
    Subject: pdf.getSubject() ?? "n/a",
    Title: pdf.getTitle() ?? "n/a",
    "Page count": pdf.getPageCount(),
  };
  return textResult(
    "PDF metadata",
    `${pdf.getPageCount()} page(s)`,
    rowsToText(info),
    [rows("PDF metadata", info)]
  );
}

async function removePdfMetadata(
  file: PdfToolInput["files"][number] | undefined
) {
  const source = requirePdfFile(file);
  const pdf = await PDFDocument.load(source.bytes);
  pdf.setAuthor("");
  pdf.setCreator("");
  pdf.setKeywords([]);
  pdf.setProducer("");
  pdf.setSubject("");
  pdf.setTitle("");
  const bytes = await pdf.save();
  const fileName = withSuffix(source.name, "without-metadata", ".pdf");
  return downloadResult(
    "Clean PDF ready",
    `${pdf.getPageCount()} page(s)`,
    fileName,
    bytes,
    "application/pdf",
    [
      rows("Metadata removed", {
        Pages: pdf.getPageCount(),
        "Original size": formatBytes(source.bytes.length),
        "Output size": formatBytes(bytes.length),
      }),
    ]
  );
}

async function pdfPageCount(file: PdfToolInput["files"][number] | undefined) {
  const pdf = await loadPdfFile(file);
  return textResult(
    "Page count",
    String(pdf.getPageCount()),
    `Pages: ${pdf.getPageCount()}`,
    [
      rows("PDF page count", {
        Pages: pdf.getPageCount(),
      }),
    ]
  );
}

async function pdfPageSizes(file: PdfToolInput["files"][number] | undefined) {
  const pdf = await loadPdfFile(file);
  const lines = pdf.getPages().map((page, index) => {
    const size = page.getSize();
    return `Page ${index + 1}: ${round(size.width)} x ${round(size.height)} pt`;
  });
  return textResult("Page sizes", `${lines.length} page(s)`, lines.join("\n"), [
    rows("PDF page sizes", {
      Pages: lines.length,
      "First page": lines[0] ?? "n/a",
    }),
  ]);
}

async function splitPdf(file: PdfToolInput["files"][number] | undefined) {
  const source = requirePdfFile(file);
  const pdf = await PDFDocument.load(source.bytes);
  const entries: Record<string, Uint8Array> = {};
  for (let index = 0; index < pdf.getPageCount(); index += 1) {
    const next = await PDFDocument.create();
    const [page] = await next.copyPages(pdf, [index]);
    next.addPage(page);
    entries[`page-${index + 1}.pdf`] = await next.save();
  }
  const zip = zipSync(entries);
  return downloadResult(
    "Split PDF ready",
    `${pdf.getPageCount()} file(s)`,
    withSuffix(source.name, "split-pages", ".zip"),
    zip,
    "application/zip",
    [
      rows("Split PDF", {
        Pages: pdf.getPageCount(),
        "ZIP size": formatBytes(zip.length),
      }),
    ]
  );
}

async function mergePdfs(files: PdfToolInput["files"]) {
  if (files.length < 2) throw new Error("Choose at least two PDF files.");
  const output = await PDFDocument.create();
  let pageCount = 0;
  for (const file of files) {
    const source = await PDFDocument.load(file.bytes);
    const copied = await output.copyPages(source, source.getPageIndices());
    for (const page of copied) output.addPage(page);
    pageCount += source.getPageCount();
  }
  const bytes = await output.save();
  return downloadResult(
    "Merged PDF ready",
    `${pageCount} page(s)`,
    "merged.pdf",
    bytes,
    "application/pdf",
    [
      rows("Merge PDF", {
        Files: files.length,
        Pages: pageCount,
        "Output size": formatBytes(bytes.length),
      }),
    ]
  );
}

async function extractPdfPages(
  file: PdfToolInput["files"][number] | undefined,
  pageSpec: string
) {
  const source = requirePdfFile(file);
  const pdf = await PDFDocument.load(source.bytes);
  const pages = parsePageSpec(pageSpec, pdf.getPageCount());
  const output = await PDFDocument.create();
  const copied = await output.copyPages(pdf, pages);
  for (const page of copied) output.addPage(page);
  const bytes = await output.save();
  return downloadResult(
    "Extracted PDF ready",
    `${pages.length} page(s)`,
    withSuffix(source.name, "extracted-pages", ".pdf"),
    bytes,
    "application/pdf",
    [
      rows("Extract pages", {
        "Requested pages": pageSpec,
        "Output pages": pages.length,
        "Source pages": pdf.getPageCount(),
      }),
    ]
  );
}

async function reorderPdfPages(
  file: PdfToolInput["files"][number] | undefined,
  pageSpec: string
) {
  const source = requirePdfFile(file);
  const pdf = await PDFDocument.load(source.bytes);
  const pages = parsePageSpec(pageSpec, pdf.getPageCount());
  if (pages.length !== pdf.getPageCount()) {
    throw new Error("For reordering, include every page exactly once.");
  }
  const output = await PDFDocument.create();
  const copied = await output.copyPages(pdf, pages);
  for (const page of copied) output.addPage(page);
  const bytes = await output.save();
  return downloadResult(
    "Reordered PDF ready",
    `${pages.length} page(s)`,
    withSuffix(source.name, "reordered", ".pdf"),
    bytes,
    "application/pdf",
    [
      rows("Reorder pages", {
        Order: pageSpec,
        Pages: pages.length,
      }),
    ]
  );
}

async function rotatePdfPages(
  file: PdfToolInput["files"][number] | undefined,
  angle: number
) {
  const source = requirePdfFile(file);
  const pdf = await PDFDocument.load(source.bytes);
  for (const page of pdf.getPages()) {
    const currentAngle = page.getRotation().angle;
    page.setRotation(degrees((currentAngle + angle) % 360));
  }
  const bytes = await pdf.save();
  return downloadResult(
    "Rotated PDF ready",
    `${pdf.getPageCount()} page(s)`,
    withSuffix(source.name, `rotated-${angle}`, ".pdf"),
    bytes,
    "application/pdf",
    [
      rows("Rotate pages", {
        Pages: pdf.getPageCount(),
        "Applied angle": angle,
      }),
    ]
  );
}

async function imagesToPdf(files: PdfToolInput["files"]) {
  if (files.length === 0)
    throw new Error("Choose at least one JPG or PNG image.");
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const lowerName = file.name.toLowerCase();
    const isPng = file.type === "image/png" || lowerName.endsWith(".png");
    const isJpg =
      file.type === "image/jpeg" ||
      lowerName.endsWith(".jpg") ||
      lowerName.endsWith(".jpeg");
    if (!isPng && !isJpg) {
      throw new Error("Images to PDF currently supports JPG and PNG files.");
    }
    const image = isPng
      ? await pdf.embedPng(file.bytes)
      : await pdf.embedJpg(file.bytes);
    const page = pdf.addPage([image.width, image.height]);
    page.drawImage(image, {
      height: image.height,
      width: image.width,
      x: 0,
      y: 0,
    });
  }
  const bytes = await pdf.save();
  return downloadResult(
    "PDF ready",
    `${files.length} page(s)`,
    "images.pdf",
    bytes,
    "application/pdf",
    [
      rows("Images to PDF", {
        Images: files.length,
        Pages: files.length,
        "Output size": formatBytes(bytes.length),
      }),
    ]
  );
}

async function pdfTextExtractNotice(
  file: PdfToolInput["files"][number] | undefined
) {
  const pdf = await loadPdfFile(file);
  return textResult(
    "PDF ready",
    `${pdf.getPageCount()} page(s)`,
    "The browser UI extracts selectable text from the PDF with PDF.js when the page is opened. This static result confirms the PDF can be read locally.",
    [
      rows("PDF text extraction", {
        Pages: pdf.getPageCount(),
        "Local parser": "PDF.js",
      }),
    ]
  );
}

async function pdfToImagesNotice(
  file: PdfToolInput["files"][number] | undefined
) {
  const pdf = await loadPdfFile(file);
  return textResult(
    "PDF ready",
    `${pdf.getPageCount()} page(s)`,
    "The browser UI renders PDF pages to PNG images with PDF.js when supported by the current browser.",
    [
      rows("PDF to images", {
        Pages: pdf.getPageCount(),
        "Render output": "PNG",
      }),
    ]
  );
}

function checksumCopy(file: FileToolInput["file"]) {
  return [
    `File: ${file.name}`,
    `Size: ${formatBytes(file.bytes.length)}`,
    `MD5: ${bytesToHex(md5(file.bytes))}`,
    `SHA-1: ${bytesToHex(sha1(file.bytes))}`,
    `SHA-256: ${bytesToHex(sha256(file.bytes))}`,
    `SHA-512: ${bytesToHex(sha512(file.bytes))}`,
  ].join("\n");
}

function detectFileSignature(bytes: Uint8Array, name: string, mimeType = "") {
  const hex = bytesToHex(bytes.slice(0, 16)).toUpperCase();
  const extension = name.includes(".")
    ? name.slice(name.lastIndexOf(".")).toLowerCase()
    : "unknown";
  const signatures = [
    ["25504446", "PDF document", ".pdf", "application/pdf"],
    ["89504E470D0A1A0A", "PNG image", ".png", "image/png"],
    ["FFD8FF", "JPEG image", ".jpg", "image/jpeg"],
    ["474946383761", "GIF image", ".gif", "image/gif"],
    ["474946383961", "GIF image", ".gif", "image/gif"],
    [
      "52494646",
      "RIFF container",
      extension,
      mimeType || "application/octet-stream",
    ],
    ["504B0304", "ZIP archive", ".zip", "application/zip"],
    ["1F8B08", "GZIP archive", ".gz", "application/gzip"],
    ["00000100", "ICO icon", ".ico", "image/x-icon"],
    ["49492A00", "TIFF image", ".tif", "image/tiff"],
    ["4D4D002A", "TIFF image", ".tif", "image/tiff"],
  ] as const;
  const found = signatures.find(([prefix]) => hex.startsWith(prefix));
  const label = found?.[1] ?? (mimeType ? mimeType : "Unknown binary file");
  return {
    details: `Magic bytes: ${hex}\nExtension: ${extension}\nBrowser MIME: ${
      mimeType || "unknown"
    }`,
    extension: found?.[2] ?? extension,
    label,
    mimeType: found?.[3] ?? mimeType ?? "application/octet-stream",
  };
}

function parsePageSpec(spec: string, pageCount: number) {
  const result: number[] = [];
  for (const part of spec.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      const step = start <= end ? 1 : -1;
      for (
        let page = start;
        step > 0 ? page <= end : page >= end;
        page += step
      ) {
        pushPage(result, page, pageCount);
      }
      continue;
    }
    pushPage(result, Number(trimmed), pageCount);
  }
  if (result.length === 0) throw new Error("Enter at least one page number.");
  return result;
}

function pushPage(result: number[], pageNumber: number, pageCount: number) {
  if (
    !Number.isInteger(pageNumber) ||
    pageNumber < 1 ||
    pageNumber > pageCount
  ) {
    throw new Error(`Page ${pageNumber} is outside the 1-${pageCount} range.`);
  }
  result.push(pageNumber - 1);
}

async function loadPdfFile(file: PdfToolInput["files"][number] | undefined) {
  return PDFDocument.load(requirePdfFile(file).bytes);
}

function requirePdfFile(file: PdfToolInput["files"][number] | undefined) {
  if (!file) throw new Error("Choose a PDF file first.");
  if (
    !file.name.toLowerCase().endsWith(".pdf") &&
    file.type !== "application/pdf"
  ) {
    throw new Error("Choose a PDF file.");
  }
  return file;
}

type GeneralFile = NonNullable<GeneralUtilityInput["files"]>[number];

type SubtitleCue = {
  endMs: number;
  startMs: number;
  text: string;
};

type ImageTarget = {
  height?: number;
  maxBytes?: number | null;
  minHeight?: number;
  minWidth?: number;
  ratio?: number;
  recommendation: string;
  width?: number;
};

function archiveChecklistResult(
  toolName: string,
  file: GeneralFile
): UtilityResult {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(file.bytes);
  } catch {
    throw new Error("Choose a readable ZIP file.");
  }

  const names = Object.keys(entries);
  const photoEntries = names.filter((name) =>
    /\.(jpe?g|png|webp)$/i.test(name)
  );
  const signatureEntries = names.filter((name) => /sign|signature/i.test(name));
  const resultRows = {
    "Archive size": formatBytes(file.bytes.length),
    Entries: names.length,
    "Image files": photoEntries.length,
    "Likely signature files": signatureEntries.length,
    "Ready for form upload":
      photoEntries.length > 0 && signatureEntries.length > 0
        ? "Likely"
        : "Needs review",
    "Source file": file.name,
  };
  const listing = names
    .slice(0, 80)
    .map((name) => `${name}\t${formatBytes(entries[name]?.length ?? 0)}`)
    .join("\n");

  return {
    copyText: `${toolName}\n${rowsToText(resultRows)}\n\nEntries\n${listing}`,
    isLarge: names.length > 40,
    sections: [
      rows("ZIP pack check", resultRows),
      rows("Form asset hints", {
        "Photo/signature pair":
          photoEntries.length > 0 && signatureEntries.length > 0
            ? "Found"
            : "Not found",
        "Accepted image extensions": "JPG, PNG, WebP",
        "Browser upload": "No server upload",
      }),
    ],
    summaryLabel: "ZIP checked",
    summaryValue: `${names.length} entries`,
    textBlocks: [
      { text: listing || "No entries found.", title: "Archive entries" },
    ],
  };
}

function imageChecklistResult(
  slug: string,
  toolName: string,
  file: GeneralFile,
  auxiliaryText: string
): UtilityResult {
  const dimensions = readImageDimensions(file.bytes);
  if (!dimensions) {
    throw new Error("Choose a JPG, PNG, WebP, GIF, or BMP image.");
  }

  const target = imageTargetFor(slug, auxiliaryText);
  const ratio = dimensions.width / Math.max(dimensions.height, 1);
  const targetRatio =
    target.width && target.height ? target.width / target.height : target.ratio;
  const ratioDelta = targetRatio
    ? Math.abs(ratio - targetRatio) / targetRatio
    : 0;
  const sizeOk = target.maxBytes ? file.bytes.length <= target.maxBytes : true;
  const widthOk = target.minWidth ? dimensions.width >= target.minWidth : true;
  const heightOk = target.minHeight
    ? dimensions.height >= target.minHeight
    : true;
  const exactOk =
    target.width && target.height
      ? dimensions.width === target.width && dimensions.height === target.height
      : true;
  const ratioOk = targetRatio ? ratioDelta <= 0.02 : true;
  const megapixels = (dimensions.width * dimensions.height) / 1_000_000;
  const bytesPerPixel =
    file.bytes.length / Math.max(1, dimensions.width * dimensions.height);
  const compressionRisk =
    bytesPerPixel < 0.08 ? "High" : bytesPerPixel < 0.18 ? "Medium" : "Low";
  const verdict =
    sizeOk && widthOk && heightOk && (ratioOk || exactOk)
      ? "Ready or close"
      : "Needs adjustment";

  const fileRows = {
    "Compression risk": compressionRisk,
    "File size": formatBytes(file.bytes.length),
    Format: dimensions.format,
    Height: dimensions.height,
    Megapixels: round(megapixels),
    "Source file": file.name,
    Width: dimensions.width,
  };
  const targetRows = {
    "Exact target":
      target.width && target.height
        ? `${target.width} x ${target.height} px`
        : "n/a",
    "File-size limit": target.maxBytes ? formatBytes(target.maxBytes) : "n/a",
    "Height check": heightOk ? "Pass" : "Too short",
    "Ratio check": ratioOk ? "Pass" : "Crop risk",
    "Size check": sizeOk ? "Pass" : "Too large",
    "Suggested next step": target.recommendation,
    "Width check": widthOk ? "Pass" : "Too narrow",
  };
  const guide = [
    `${toolName} result: ${verdict}.`,
    target.recommendation,
    "This browser-local preflight reads file bytes and image headers. It does not upload the image or make subjective visual promises.",
  ].join("\n");

  return {
    copyText: `${toolName}\nVerdict: ${verdict}\n${rowsToText(
      fileRows
    )}\n${rowsToText(targetRows)}`,
    sections: [
      rows("Image file", fileRows),
      rows("Preflight checks", targetRows),
    ],
    summaryLabel: "Image checked",
    summaryValue: verdict,
    textBlocks: [{ text: guide, title: "Result notes" }],
  };
}

async function pdfChecklistResult(
  slug: string,
  toolName: string,
  file: GeneralFile,
  auxiliaryText: string
): Promise<UtilityResult> {
  const pdf = await PDFDocument.load(file.bytes);
  const pages = pdf.getPages();
  const sizes = pages.map((page) => {
    const { height, width } = page.getSize();
    return { height, width };
  });
  const orientations = sizes.map((size) =>
    size.width > size.height
      ? "Landscape"
      : size.width < size.height
      ? "Portrait"
      : "Square"
  );
  const uniqueOrientations = Array.from(new Set(orientations));
  const averageBytes = file.bytes.length / Math.max(1, pages.length);
  const targetBytes = parseByteTarget(auxiliaryText);
  const targetStatus = targetBytes
    ? file.bytes.length <= targetBytes
      ? "Under target"
      : `${formatBytes(file.bytes.length - targetBytes)} over target`
    : "No target set";

  if (slug === "pdf-add-page-numbers" || slug === "pdf-add-watermark") {
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    pages.forEach((page, index) => {
      const { height, width } = page.getSize();
      const label =
        slug === "pdf-add-watermark"
          ? auxiliaryText.trim() || "Draft"
          : `${index + 1} / ${pages.length}`;
      page.drawText(label, {
        color:
          slug === "pdf-add-watermark" ? rgb(0.55, 0.55, 0.55) : rgb(0, 0, 0),
        font,
        opacity: slug === "pdf-add-watermark" ? 0.35 : 1,
        rotate: slug === "pdf-add-watermark" ? degrees(35) : undefined,
        size:
          slug === "pdf-add-watermark"
            ? Math.max(24, Math.min(width, height) / 12)
            : 10,
        x: slug === "pdf-add-watermark" ? width * 0.22 : width - 56,
        y: slug === "pdf-add-watermark" ? height * 0.45 : 24,
      });
    });
    const bytes = await pdf.save();
    return downloadResult(
      slug === "pdf-add-watermark"
        ? "Watermarked PDF ready"
        : "Numbered PDF ready",
      `${pages.length} page(s)`,
      withSuffix(
        file.name,
        slug === "pdf-add-watermark" ? "watermarked" : "numbered",
        ".pdf"
      ),
      bytes,
      "application/pdf",
      [
        rows("PDF output", {
          "Output size": formatBytes(bytes.length),
          Pages: pages.length,
          "Source size": formatBytes(file.bytes.length),
        }),
      ]
    );
  }

  const fileRows = {
    "Average bytes per page": formatBytes(averageBytes),
    "File size": formatBytes(file.bytes.length),
    "Orientation mix": uniqueOrientations.join(", "),
    Pages: pages.length,
    "Source file": file.name,
    "Target status": targetStatus,
  };
  const pageRows = Object.fromEntries(
    sizes
      .slice(0, 8)
      .map((size, index) => [
        `Page ${index + 1}`,
        `${round(size.width)} x ${round(size.height)} pt (${
          orientations[index]
        })`,
      ])
  );
  const notes = [
    `${toolName} inspected the PDF structure locally with pdf-lib.`,
    pdfGuidanceFor(slug),
    "For scanned PDFs, visual operations such as deskew, grayscale, black-and-white conversion, and image extraction depend on whether page images are readable by the browser.",
  ].join("\n");

  return {
    copyText: `${toolName}\n${rowsToText(fileRows)}\n${rowsToText(pageRows)}`,
    isLarge: pages.length > 20,
    sections: [rows("PDF file", fileRows), rows("Page sample", pageRows)],
    summaryLabel: "PDF checked",
    summaryValue: `${pages.length} page(s)`,
    textBlocks: [{ text: notes, title: "Result notes" }],
  };
}

function mediaChecklistResult(
  slug: string,
  toolName: string,
  file: GeneralFile,
  auxiliaryText: string
): UtilityResult {
  const durationSeconds = parseDurationSeconds(auxiliaryText);
  const bitrateKbps = durationSeconds
    ? Math.round((file.bytes.length * 8) / durationSeconds / 1000)
    : null;
  const targetBytes = parseByteTarget(auxiliaryText);
  const heavyExport =
    /compressor|trimmer|extractor|gif|normalizer|booster|waveform|cover-art/i.test(
      slug
    );
  const rowsValue = {
    "Browser export mode": heavyExport
      ? "Checker-first; export depends on browser codec support and short source files"
      : "Metadata preflight",
    "Estimated bitrate": bitrateKbps
      ? `${bitrateKbps} kbps`
      : "Enter duration to estimate",
    "File size": formatBytes(file.bytes.length),
    "Mobile-safe status":
      file.bytes.length <= 100 * 1024 * 1024
        ? "Within 100 MB cap"
        : "Too large",
    "Source file": file.name,
    Type: file.type || extensionOf(file.name) || "unknown",
    "Upload target": targetBytes ? formatBytes(targetBytes) : "n/a",
  };
  const notes = [
    `${toolName} completed a local preflight without uploading the media file.`,
    mediaGuidanceFor(slug),
    "When a browser cannot safely re-encode the requested audio or video, keep the checker result available and use a shorter clip or a supported codec.",
  ].join("\n");

  return {
    copyText: `${toolName}\n${rowsToText(rowsValue)}`,
    sections: [rows("Media preflight", rowsValue)],
    summaryLabel: "Media checked",
    summaryValue: formatBytes(file.bytes.length),
    textBlocks: [{ text: notes, title: "Result notes" }],
  };
}

function runSubtitleUtility(
  slug: string,
  sourceText: string,
  auxiliaryText: string
): UtilityResult {
  if (!sourceText.trim()) throw new Error("Paste subtitle text first.");

  if (slug === "csv-to-srt-converter") {
    const cues = csvToSubtitleCues(sourceText);
    return subtitleTextResult(
      slug,
      "SRT generated",
      cuesToSrt(cues),
      "output.srt"
    );
  }

  const cues = parseSubtitleCues(sourceText);
  if (cues.length === 0 && slug !== "subtitle-encoding-fixer") {
    throw new Error("No subtitle cues were found.");
  }

  if (slug === "vtt-to-srt-converter") {
    return subtitleTextResult(
      slug,
      "SRT generated",
      cuesToSrt(cues),
      "captions.srt"
    );
  }
  if (slug === "srt-time-shifter") {
    const delta = Number(auxiliaryText.trim() || "0");
    if (!Number.isFinite(delta))
      throw new Error("Enter a numeric shift in seconds.");
    return subtitleTextResult(
      slug,
      "SRT shifted",
      cuesToSrt(cues.map((cue) => shiftCue(cue, delta * 1000))),
      "shifted.srt"
    );
  }
  if (slug === "srt-fps-converter") {
    const [sourceFps, targetFps] = parseFpsPair(auxiliaryText);
    const factor = sourceFps / targetFps;
    return subtitleTextResult(
      slug,
      "SRT FPS converted",
      cuesToSrt(cues.map((cue) => scaleCue(cue, factor))),
      "fps-converted.srt"
    );
  }
  if (slug === "srt-renumber-repair" || slug === "srt-merge-subtitles") {
    return subtitleTextResult(
      slug,
      "SRT repaired",
      cuesToSrt(cues),
      "repaired.srt"
    );
  }
  if (slug === "srt-to-transcript" || slug === "vtt-to-transcript") {
    return subtitleTextResult(
      slug,
      "Transcript ready",
      cuesToTranscript(cues),
      "transcript.txt"
    );
  }
  if (slug === "remove-hearing-impaired-captions") {
    const cleaned = cues.map((cue) => ({
      ...cue,
      text: removeHearingImpairedText(cue.text),
    }));
    return subtitleTextResult(
      slug,
      "Captions cleaned",
      cuesToSrt(cleaned),
      "cleaned.srt"
    );
  }
  if (slug === "subtitle-encoding-fixer") {
    const normalized = sourceText
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n");
    return subtitleTextResult(
      slug,
      "Encoding normalized",
      normalized,
      "normalized.txt"
    );
  }
  if (slug === "srt-to-csv-converter") {
    return subtitleTextResult(
      slug,
      "CSV generated",
      cuesToCsv(cues),
      "captions.csv"
    );
  }
  if (slug === "srt-reading-speed-checker") {
    return subtitleReportResult(
      "Reading speed checked",
      `${cues.length} cue(s)`,
      readingSpeedReport(cues),
      cues
    );
  }
  if (slug === "srt-line-length-checker") {
    return subtitleReportResult(
      "Line length checked",
      `${cues.length} cue(s)`,
      lineLengthReport(cues),
      cues
    );
  }
  if (slug === "srt-split-by-time") {
    const splitAt = parseTimeToMs(auxiliaryText.trim() || "00:10:00,000");
    const first = cues.filter((cue) => cue.startMs < splitAt).length;
    const second = cues.length - first;
    return subtitleReportResult(
      "Split point checked",
      `${first} / ${second} cue(s)`,
      `Split time: ${formatSrtTime(
        splitAt
      )}\nBefore split: ${first}\nAfter split: ${second}`,
      cues
    );
  }

  return subtitleReportResult(
    "Subtitles checked",
    `${cues.length} cue(s)`,
    cuesToTranscript(cues),
    cues
  );
}

function subtitleTextResult(
  slug: string,
  label: string,
  text: string,
  fileName: string
): UtilityResult {
  const bytes = textEncoder.encode(text);
  return {
    copyText: `${label}: ${fileName}\nCharacters: ${text.length}\n\n${text}`,
    downloads: [
      {
        bytes,
        fileName,
        mimeType: fileName.endsWith(".csv")
          ? "text/csv"
          : fileName.endsWith(".srt")
          ? "application/x-subrip"
          : "text/plain",
      },
    ],
    isLarge: text.length > 800,
    sections: [
      rows("Subtitle output", {
        Characters: text.length,
        "Output file": fileName,
        "Tool slug": slug,
      }),
    ],
    summaryLabel: label,
    summaryValue: fileName,
    textBlocks: [{ text, title: "Output" }],
  };
}

function subtitleReportResult(
  label: string,
  value: string,
  report: string,
  cues: SubtitleCue[]
): UtilityResult {
  const durations = cues.map((cue) => cue.endMs - cue.startMs);
  return {
    copyText: `${label}: ${value}\n${report}`,
    isLarge: report.length > 800,
    sections: [
      rows("Subtitle report", {
        "Average duration seconds": durations.length
          ? round(
              durations.reduce((sum, duration) => sum + duration, 0) /
                durations.length /
                1000
            )
          : 0,
        Cues: cues.length,
        "First cue": cues[0] ? formatSrtTime(cues[0].startMs) : "n/a",
        "Last cue": cues.at(-1) ? formatSrtTime(cues.at(-1)!.endMs) : "n/a",
      }),
    ],
    summaryLabel: label,
    summaryValue: value,
    textBlocks: [{ text: report, title: "Report" }],
  };
}

function readImageDimensions(bytes: Uint8Array) {
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return {
      format: "PNG",
      height: readUInt32(bytes, 20),
      width: readUInt32(bytes, 16),
    };
  }
  if (
    bytes.length >= 10 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46
  ) {
    return {
      format: "GIF",
      height: bytes[8]! | (bytes[9]! << 8),
      width: bytes[6]! | (bytes[7]! << 8),
    };
  }
  if (bytes.length >= 26 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return {
      format: "BMP",
      height: Math.abs(readInt32Le(bytes, 22)),
      width: readInt32Le(bytes, 18),
    };
  }
  if (isWebp(bytes)) {
    const chunk = ascii(bytes, 12, 16);
    if (chunk === "VP8X" && bytes.length >= 30) {
      return {
        format: "WebP",
        height: 1 + bytes[27]! + (bytes[28]! << 8) + (bytes[29]! << 16),
        width: 1 + bytes[24]! + (bytes[25]! << 8) + (bytes[26]! << 16),
      };
    }
    if (chunk === "VP8 " && bytes.length >= 30) {
      const start = findVp8StartCode(bytes);
      if (start !== -1 && start + 9 < bytes.length) {
        return {
          format: "WebP",
          height: ((bytes[start + 8]! << 8) | bytes[start + 7]!) & 0x3fff,
          width: ((bytes[start + 6]! << 8) | bytes[start + 5]!) & 0x3fff,
        };
      }
    }
    if (chunk === "VP8L" && bytes.length >= 25 && bytes[20] === 0x2f) {
      const b1 = bytes[21]!;
      const b2 = bytes[22]!;
      const b3 = bytes[23]!;
      const b4 = bytes[24]!;
      return {
        format: "WebP",
        height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)),
        width: 1 + (((b2 & 0x3f) << 8) | b1),
      };
    }
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = bytes[offset + 1]!;
      const length = (bytes[offset + 2]! << 8) + bytes[offset + 3]!;
      if (length < 2) break;
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        return {
          format: "JPEG",
          height: (bytes[offset + 5]! << 8) + bytes[offset + 6]!,
          width: (bytes[offset + 7]! << 8) + bytes[offset + 8]!,
        };
      }
      offset += 2 + length;
    }
  }
  return null;
}

function isWebp(bytes: Uint8Array) {
  return (
    bytes.length >= 16 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

function ascii(bytes: Uint8Array, start: number, end: number) {
  return String.fromCharCode(...bytes.slice(start, end));
}

function findVp8StartCode(bytes: Uint8Array) {
  for (let index = 20; index + 2 < bytes.length; index += 1) {
    if (
      bytes[index] === 0x9d &&
      bytes[index + 1] === 0x01 &&
      bytes[index + 2] === 0x2a
    ) {
      return index;
    }
  }
  return -1;
}

function imageTargetFor(slug: string, auxiliaryText: string): ImageTarget {
  const parsedTarget = parseDimensionTarget(auxiliaryText);
  const base: ImageTarget = {
    maxBytes: parseByteTarget(auxiliaryText),
    recommendation:
      "Review dimensions, ratio, file size, and edge-safe placement before uploading.",
    ...parsedTarget,
  };

  const bySlug: Record<
    string,
    Partial<{
      height: number;
      maxBytes: number;
      minHeight: number;
      minWidth: number;
      ratio: number;
      recommendation: string;
      width: number;
    }>
  > = {
    "amazon-main-image-checker": {
      minHeight: 1000,
      minWidth: 1000,
      ratio: 1,
      recommendation:
        "Use a square or near-square product image with a clean white background and enough resolution for zoom.",
    },
    "discord-emoji-sticker-checker": {
      maxBytes: 512 * 1024,
      ratio: 1,
      recommendation:
        "Keep emoji and sticker artwork square, compact, and readable at small sizes.",
    },
    "facebook-cover-safe-zone-preview": {
      height: 624,
      recommendation:
        "Check the cover crop on mobile and desktop before placing text near the edges.",
      width: 1640,
    },
    "linkedin-banner-safe-zone-preview": {
      height: 396,
      recommendation:
        "Keep important text away from profile-photo and responsive crop areas.",
      width: 1584,
    },
    "signature-to-20kb": {
      maxBytes: 20 * 1024,
      recommendation:
        "Compress or resize the signature until the output is at or below 20 KB.",
    },
    "tiktok-safe-zone-checker": {
      height: 1920,
      recommendation:
        "Keep captions, logos, and faces away from the right-side and bottom app overlays.",
      width: 1080,
    },
    "instagram-reels-safe-zone-checker": {
      height: 1920,
      recommendation:
        "Use a 9:16 export and keep key elements out of app UI overlay zones.",
      width: 1080,
    },
    "youtube-shorts-safe-zone-checker": {
      height: 1920,
      recommendation:
        "Use a 9:16 export and keep text away from controls and captions.",
      width: 1080,
    },
    "youtube-thumbnail-checker-compressor": {
      height: 720,
      maxBytes: 2 * 1024 * 1024,
      recommendation:
        "Use a 16:9 thumbnail and keep the file under the YouTube thumbnail size limit.",
      width: 1280,
    },
    "youtube-channel-banner-safe-zone-checker": {
      height: 1440,
      recommendation:
        "Place essential channel art inside the central safe area that survives TV, desktop, and mobile crops.",
      width: 2560,
    },
    "x-twitter-header-safe-zone-preview": {
      height: 500,
      recommendation:
        "Keep faces, logos, and text away from avatar overlap and responsive header crops.",
      width: 1500,
    },
  };

  if (
    /poshmark|depop|vinted|marketplace-image-pack|product-photo-white-background/.test(
      slug
    )
  ) {
    return {
      ...base,
      minHeight: 1000,
      minWidth: 1000,
      ratio: 1,
      recommendation:
        "A square product image with bright edges is safest across resale and marketplace crops.",
    };
  }
  if (
    /passport|visa|id-photo|application-photo|signature|online-form/.test(slug)
  ) {
    return {
      ...base,
      maxBytes: base.maxBytes ?? 100 * 1024,
      minHeight: base.minHeight ?? 80,
      minWidth: base.minWidth ?? 80,
      recommendation:
        "Match the upload form's exact pixel, DPI, file-type, and KB limits before submitting.",
    };
  }
  if (/scan|document|receipt|notes|book|deskew|paper|speckle/.test(slug)) {
    return {
      ...base,
      recommendation:
        "Use the report to confirm the photo is large enough before crop, deskew, whitening, or black-and-white cleanup.",
    };
  }
  return { ...base, ...bySlug[slug] };
}

function pdfGuidanceFor(slug: string) {
  if (
    slug.includes("compressor") ||
    slug.includes("attachment") ||
    slug.includes("split-by-file-size")
  ) {
    return "Use the size and average-bytes-per-page values to decide whether image recompression, splitting, or a smaller scan export is needed.";
  }
  if (slug.includes("orientation")) {
    return "Mixed portrait and landscape pages are reported so they can be rotated or separated before upload or printing.";
  }
  if (slug.includes("font")) {
    return "Font embedding cannot always be proven from every PDF object stream in a lightweight browser preflight, so treat this as a structural warning report.";
  }
  if (slug.includes("dpi")) {
    return "Image DPI estimates depend on embedded raster dimensions and page placement; scanned PDFs can vary by page.";
  }
  return "The report surfaces page count, page boxes, orientation, and size facts that can be checked before upload or print.";
}

function mediaGuidanceFor(slug: string) {
  if (slug.includes("bitrate") || slug.includes("compressor")) {
    return "Paste a duration in seconds or mm:ss in the optional field when you want an estimated bitrate or target-size check.";
  }
  if (slug.includes("thumbnail") || slug.includes("frame")) {
    return "Use a short, browser-decodable clip for frame extraction; long files should be trimmed before loading on mobile.";
  }
  if (
    slug.includes("lufs") ||
    slug.includes("normalizer") ||
    slug.includes("volume")
  ) {
    return "Loudness export requires decoded audio samples; this preflight keeps file-size and format checks available when decoding is unsupported.";
  }
  if (slug.includes("metadata") || slug.includes("cover-art")) {
    return "MP3 files with ID3 headers can contain title, artist, album, and cover-art frames; unsupported tags are reported as normal limitations.";
  }
  return "Short files and common codecs have the best chance of browser-local preview or export support.";
}

function parseSubtitleCues(source: string): SubtitleCue[] {
  const normalized = source
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/^WEBVTT[^\n]*(?:\n+)?/i, "");
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const timeIndex = lines.findIndex((line) => line.includes("-->"));
    if (timeIndex < 0) continue;
    const match =
      /(\d{1,2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{3})/.exec(
        lines[timeIndex]!
      );
    if (!match) continue;
    cues.push({
      endMs: parseTimeToMs(match[2]!),
      startMs: parseTimeToMs(match[1]!),
      text: lines.slice(timeIndex + 1).join("\n"),
    });
  }
  return cues;
}

function csvToSubtitleCues(source: string): SubtitleCue[] {
  const parsed = Papa.parse<Record<string, string>>(source, {
    header: true,
    skipEmptyLines: true,
  });
  if (parsed.errors.length > 0) {
    throw new Error(parsed.errors.map((error) => error.message).join("; "));
  }
  const cues = parsed.data
    .map((row) => {
      const start =
        row.start ?? row.Start ?? row.startTime ?? row["Start time"];
      const end = row.end ?? row.End ?? row.endTime ?? row["End time"];
      const text = row.text ?? row.Text ?? row.caption ?? row.Caption;
      if (!start || !end || !text) return null;
      return {
        endMs: parseTimeToMs(String(end)),
        startMs: parseTimeToMs(String(start)),
        text: String(text),
      };
    })
    .filter((cue): cue is SubtitleCue => Boolean(cue));
  if (cues.length === 0) {
    throw new Error("CSV must include start, end, and text columns.");
  }
  return cues;
}

function cuesToSrt(cues: SubtitleCue[]) {
  return cues
    .map(
      (cue, index) =>
        `${index + 1}\n${formatSrtTime(cue.startMs)} --> ${formatSrtTime(
          cue.endMs
        )}\n${cue.text.trim()}`
    )
    .join("\n\n")
    .concat("\n");
}

function cuesToTranscript(cues: SubtitleCue[]) {
  return cues
    .map((cue) => cue.text.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function cuesToCsv(cues: SubtitleCue[]) {
  return Papa.unparse(
    cues.map((cue, index) => ({
      end: formatSrtTime(cue.endMs),
      index: index + 1,
      start: formatSrtTime(cue.startMs),
      text: cue.text.replace(/\s+/g, " ").trim(),
    }))
  );
}

function readingSpeedReport(cues: SubtitleCue[]) {
  return cues
    .map((cue, index) => {
      const seconds = Math.max(0.1, (cue.endMs - cue.startMs) / 1000);
      const chars = cue.text.replace(/\s+/g, "").length;
      const words = cue.text.trim().split(/\s+/).filter(Boolean).length;
      return `Cue ${index + 1}: ${round(chars / seconds)} CPS, ${round(
        (words / seconds) * 60
      )} WPM`;
    })
    .join("\n");
}

function lineLengthReport(cues: SubtitleCue[]) {
  return cues
    .map((cue, index) => {
      const longest = Math.max(
        ...cue.text.split("\n").map((line) => line.length),
        0
      );
      const duration = round((cue.endMs - cue.startMs) / 1000);
      return `Cue ${
        index + 1
      }: longest line ${longest} chars, duration ${duration}s`;
    })
    .join("\n");
}

function removeHearingImpairedText(value: string) {
  return value
    .replace(/\[[^\]]+\]/g, "")
    .replace(/\([^)]*(?:music|applause|laugh|sigh|sound|noise)[^)]*\)/gi, "")
    .replace(/^[A-Z][A-Z0-9 _-]{1,24}:\s*/gm, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function shiftCue(cue: SubtitleCue, deltaMs: number) {
  return {
    ...cue,
    endMs: Math.max(0, Math.round(cue.endMs + deltaMs)),
    startMs: Math.max(0, Math.round(cue.startMs + deltaMs)),
  };
}

function scaleCue(cue: SubtitleCue, factor: number) {
  return {
    ...cue,
    endMs: Math.max(0, Math.round(cue.endMs * factor)),
    startMs: Math.max(0, Math.round(cue.startMs * factor)),
  };
}

function parseFpsPair(value: string) {
  const match = /([\d.]+)\s*(?:->|to|,|\s)\s*([\d.]+)/i.exec(value);
  if (!match)
    throw new Error("Enter source and target FPS, for example 23.976 -> 25.");
  const source = Number(match[1]);
  const target = Number(match[2]);
  if (
    !Number.isFinite(source) ||
    !Number.isFinite(target) ||
    source <= 0 ||
    target <= 0
  ) {
    throw new Error("FPS values must be positive numbers.");
  }
  return [source, target] as const;
}

function parseTimeToMs(value: string) {
  const match = /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})([,.](\d{1,3}))?/.exec(
    value.trim()
  );
  if (!match) throw new Error(`Invalid timestamp: ${value}`);
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const millis = Number((match[5] ?? "0").padEnd(3, "0"));
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + millis;
}

function formatSrtTime(ms: number) {
  const safeMs = Math.max(0, Math.round(ms));
  const hours = Math.floor(safeMs / 3_600_000);
  const minutes = Math.floor((safeMs % 3_600_000) / 60_000);
  const seconds = Math.floor((safeMs % 60_000) / 1000);
  const millis = safeMs % 1000;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)},${String(
    millis
  ).padStart(3, "0")}`;
}

function parseDimensionTarget(
  value: string
): Pick<ImageTarget, "height" | "width"> {
  const match = /(\d{2,5})\s*[xX]\s*(\d{2,5})/.exec(value);
  if (!match) return {};
  return {
    height: Number(match[2]),
    width: Number(match[1]),
  };
}

function parseByteTarget(value: string) {
  const match = /(\d+(?:\.\d+)?)\s*(kb|mb|gb|k|m|g)\b/i.exec(value);
  if (!match) return null;
  const amount = Number(match[1]);
  const unit = match[2]!.toLowerCase();
  const multiplier = unit.startsWith("g")
    ? 1024 * 1024 * 1024
    : unit.startsWith("m")
    ? 1024 * 1024
    : 1024;
  return Math.round(amount * multiplier);
}

function parseDurationSeconds(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const colon = /(?:(\d+):)?(\d{1,2})(?::(\d{1,2}))?/.exec(trimmed);
  if (colon && trimmed.includes(":")) {
    if (colon[3]) {
      return (
        Number(colon[1] ?? 0) * 3600 + Number(colon[2]) * 60 + Number(colon[3])
      );
    }
    return Number(colon[1] ?? 0) * 60 + Number(colon[2]);
  }
  const number = Number(trimmed.replace(/[^\d.]+/g, ""));
  return Number.isFinite(number) && number > 0 ? number : null;
}

function readUInt32(bytes: Uint8Array, offset: number) {
  return (
    ((bytes[offset]! << 24) >>> 0) +
    (bytes[offset + 1]! << 16) +
    (bytes[offset + 2]! << 8) +
    bytes[offset + 3]!
  );
}

function readInt32Le(bytes: Uint8Array, offset: number) {
  const value =
    bytes[offset]! |
    (bytes[offset + 1]! << 8) |
    (bytes[offset + 2]! << 16) |
    (bytes[offset + 3]! << 24);
  return value | 0;
}

function extensionOf(fileName: string) {
  return fileName.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? "";
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function textResult(
  label: string,
  value: string,
  text: string,
  sections: UtilitySection[]
): UtilityResult {
  return {
    copyText: `${label}: ${value}\n\n${text}`,
    isLarge: text.length > 800,
    sections,
    summaryLabel: label,
    summaryValue: value,
    textBlocks: [
      {
        text,
        title: "Result",
      },
    ],
  };
}

function downloadResult(
  label: string,
  value: string,
  fileName: string,
  bytes: Uint8Array,
  mimeType: string,
  sections: UtilitySection[]
): UtilityResult {
  return {
    copyText: `${label}: ${value}\nOutput filename: ${fileName}\nOutput size: ${formatBytes(
      bytes.length
    )}`,
    downloads: [
      {
        bytes,
        fileName,
        mimeType,
      },
    ],
    sections,
    summaryLabel: label,
    summaryValue: value,
  };
}

function rows(
  title: string,
  values: Record<string, string | number | boolean | null | undefined>
): UtilitySection {
  return { rows: values, title };
}

function rowsToText(
  values: Record<string, string | number | boolean | null | undefined>
) {
  return Object.entries(values)
    .map(([key, value]) => `${key}: ${String(value ?? "n/a")}`)
    .join("\n");
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Invalid JSON: ${error.message}`
        : "Invalid JSON."
    );
  }
}

function compareValues(
  left: unknown,
  right: unknown,
  path: string,
  diffs: string[]
) {
  if (Object.is(left, right)) return;
  if (valueType(left) !== valueType(right)) {
    diffs.push(
      `${path}: type changed from ${valueType(left)} to ${valueType(right)}`
    );
    return;
  }
  if (Array.isArray(left) && Array.isArray(right)) {
    const length = Math.max(left.length, right.length);
    for (let index = 0; index < length; index += 1) {
      if (index >= left.length) diffs.push(`${path}[${index}]: added`);
      else if (index >= right.length) diffs.push(`${path}[${index}]: removed`);
      else compareValues(left[index], right[index], `${path}[${index}]`, diffs);
    }
    return;
  }
  if (isPlainObject(left) && isPlainObject(right)) {
    const keys = Array.from(
      new Set([...Object.keys(left), ...Object.keys(right)])
    ).sort();
    for (const key of keys) {
      if (!(key in left)) diffs.push(`${path}.${key}: added`);
      else if (!(key in right)) diffs.push(`${path}.${key}: removed`);
      else compareValues(left[key], right[key], `${path}.${key}`, diffs);
    }
    return;
  }
  diffs.push(`${path}: value changed`);
}

function valueType(value: unknown) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function utf8ByteLength(value: string) {
  return textEncoder.encode(value).length;
}

function safeDecodeURIComponent(value: string) {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch {
    return value;
  }
}

function base64UrlDecodeToText(value: string) {
  return textDecoder.decode(base64UrlToBytes(value));
}

function base64UrlToBytes(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  return base64ToBytes(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
}

function parseBase64Input(text: string) {
  const trimmed = text.trim();
  const dataUriMatch = /^data:([^;,]+)?(?:;[^,]*)?;base64,([\s\S]+)$/i.exec(
    trimmed
  );
  const mimeType = dataUriMatch?.[1] || "application/octet-stream";
  const base64 = dataUriMatch?.[2] ?? trimmed;
  const bytes = base64ToBytes(base64.replace(/\s+/g, ""));
  const extension =
    mimeType.split("/")[1]?.replace(/[^a-z0-9]+/gi, "") || "bin";
  return {
    bytes,
    fileName: `decoded.${extension}`,
    mimeType,
  };
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const chunkSize = 8192;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.slice(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

function withSuffix(fileName: string, suffix: string, extension: string) {
  const baseName = fileName.replace(/\.[^.]+$/, "") || "file";
  return `${baseName}.${suffix}${extension}`;
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}
