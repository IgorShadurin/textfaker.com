import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";

export type EtsyPrintPpiStatus = "caution" | "fail" | "good" | "pass";
export type EtsyRatioStatus =
  | "crop-needed"
  | "exact"
  | "near"
  | "padding-needed";
export type EtsyFileStatus = "fail" | "pass" | "warn";
export type EtsySourceKind = "image" | "manual" | "pdf" | "zip";

export type EtsyDigitalPrintTarget = {
  group: string;
  heightIn: number;
  label: string;
  widthIn: number;
};

export type EtsyDigitalPrintInput = {
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  height: number;
  sourceKind?: EtsySourceKind;
  width: number;
};

export type EtsyPrintSizeCheck = {
  effectivePpi: number;
  fitAdvice: string;
  group: string;
  heightPpi: number;
  orientation: "landscape" | "portrait";
  ppiStatus: EtsyPrintPpiStatus;
  ratioDeltaPercent: number;
  ratioStatus: EtsyRatioStatus;
  targetHeightIn: number;
  targetLabel: string;
  targetWidthIn: number;
  widthPpi: number;
};

export type EtsyDigitalPrintAnalysis = {
  aspectRatio: string;
  bestMatches: EtsyPrintSizeCheck[];
  copyText: string;
  fileName: string;
  fileSizeLabel: string;
  fileStatus: EtsyFileStatus;
  fileStatusMessage: string;
  fileType: string;
  height: number;
  megapixels: number;
  overallStatus: EtsyFileStatus;
  printChecks: EtsyPrintSizeCheck[];
  recommendedFilesNote: string;
  sourceKind: EtsySourceKind;
  summary: string;
  width: number;
};

export type EtsyPdfPageSummary = {
  aspectRatio: string;
  heightIn: number;
  heightPt: number;
  index: number;
  widthIn: number;
  widthPt: number;
};

export type EtsyPdfAnalysis = {
  copyText: string;
  fileName: string;
  fileSizeLabel: string;
  fileStatus: EtsyFileStatus;
  fileStatusMessage: string;
  pageCount: number;
  pages: EtsyPdfPageSummary[];
  summary: string;
};

export type EtsyZipEntrySummary = {
  extension: string;
  name: string;
  sizeLabel: string;
  supported: boolean;
};

export type EtsyZipAnalysis = {
  allowedEntryCount: number;
  copyText: string;
  entryCount: number;
  fileName: string;
  fileSizeLabel: string;
  fileStatus: EtsyFileStatus;
  fileStatusMessage: string;
  largestEntryLabel: string;
  summary: string;
  unsupportedEntries: EtsyZipEntrySummary[];
  visibleEntries: EtsyZipEntrySummary[];
};

export const etsyDigitalPrintToolSlug = "etsy-digital-print-size-checker";
export const etsyInstantDownloadMaxBytes = 20 * 1024 * 1024;
export const etsyInstantDownloadMaxFiles = 5;

const supportedImageMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const supportedMimeTypes = new Set([
  ...Array.from(supportedImageMimeTypes),
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
]);

const supportedExtensions = new Set([
  ".avif",
  ".jpeg",
  ".jpg",
  ".pdf",
  ".png",
  ".webp",
  ".zip",
]);

const zipAllowedExtensions = new Set([
  ".avif",
  ".jpeg",
  ".jpg",
  ".pdf",
  ".png",
  ".txt",
  ".webp",
]);

export const etsyDigitalPrintTargets: EtsyDigitalPrintTarget[] = [
  { group: "Popular frame", heightIn: 7, label: "5 x 7 in", widthIn: 5 },
  { group: "Popular frame", heightIn: 10, label: "8 x 10 in", widthIn: 8 },
  { group: "Popular frame", heightIn: 14, label: "11 x 14 in", widthIn: 11 },
  { group: "Poster", heightIn: 18, label: "12 x 18 in", widthIn: 12 },
  { group: "Popular frame", heightIn: 20, label: "16 x 20 in", widthIn: 16 },
  { group: "Poster", heightIn: 24, label: "18 x 24 in", widthIn: 18 },
  { group: "Poster", heightIn: 36, label: "24 x 36 in", widthIn: 24 },
  { group: "International", heightIn: 11.69, label: "A4", widthIn: 8.27 },
  { group: "International", heightIn: 16.54, label: "A3", widthIn: 11.69 },
];

export function getEtsyDigitalPrintAcceptValue() {
  return [
    ...Array.from(supportedMimeTypes),
    ...Array.from(supportedExtensions),
  ].join(",");
}

export function getEtsyDigitalPrintExtension(fileName: string) {
  const normalized = fileName.trim().toLowerCase();
  if (!normalized.includes(".")) return "";
  const extension = normalized.split(".").pop();
  return extension ? `.${extension}` : "";
}

export function detectEtsyDigitalPrintFileSupport(
  file: Pick<File, "name" | "size" | "type">
) {
  const extension = getEtsyDigitalPrintExtension(file.name);
  const mimeType = file.type.toLowerCase();
  const isImage =
    supportedImageMimeTypes.has(mimeType) ||
    [".avif", ".jpeg", ".jpg", ".png", ".webp"].includes(extension);
  const isPdf = mimeType === "application/pdf" || extension === ".pdf";
  const isZip =
    mimeType === "application/zip" ||
    mimeType === "application/x-zip-compressed" ||
    extension === ".zip";
  const isSupported = file.size > 0 && (isImage || isPdf || isZip);

  return {
    extension,
    isEmpty: file.size <= 0,
    isImage,
    isPdf,
    isSupported,
    isZip,
    mimeType,
  };
}

export function analyzeEtsyDigitalPrintDimensions(
  input: EtsyDigitalPrintInput
): EtsyDigitalPrintAnalysis | null {
  if (!isPositiveInteger(input.width) || !isPositiveInteger(input.height)) {
    return null;
  }

  const printChecks = etsyDigitalPrintTargets
    .map((target) => createPrintSizeCheck(input.width, input.height, target))
    .sort((left, right) => {
      const statusRank =
        ppiStatusRank(right.ppiStatus) - ppiStatusRank(left.ppiStatus);
      if (statusRank !== 0) return statusRank;
      return left.ratioDeltaPercent - right.ratioDeltaPercent;
    });
  const bestMatches = printChecks
    .filter((check) => check.ppiStatus !== "fail")
    .slice(0, 4);
  const fileFacts = getFileStatus(input.fileSize);
  const hasReadyPrint = printChecks.some(
    (check) =>
      (check.ppiStatus === "pass" || check.ppiStatus === "good") &&
      (check.ratioStatus === "exact" || check.ratioStatus === "near")
  );
  const overallStatus: EtsyFileStatus =
    fileFacts.status === "fail"
      ? "fail"
      : hasReadyPrint
      ? "pass"
      : bestMatches.length > 0
      ? "warn"
      : "fail";
  const result: EtsyDigitalPrintAnalysis = {
    aspectRatio: formatAspectRatio(input.width, input.height),
    bestMatches,
    copyText: "",
    fileName: input.fileName || "manual dimensions",
    fileSizeLabel:
      typeof input.fileSize === "number"
        ? formatBytes(input.fileSize)
        : "Not checked",
    fileStatus: fileFacts.status,
    fileStatusMessage: fileFacts.message,
    fileType: input.fileType || "manual dimensions",
    height: input.height,
    megapixels: round((input.width * input.height) / 1_000_000, 2),
    overallStatus,
    printChecks,
    recommendedFilesNote:
      "Etsy instant digital listings allow up to five uploaded files, and each uploaded file must be 20 MB or smaller.",
    sourceKind: input.sourceKind ?? "image",
    summary:
      overallStatus === "pass"
        ? "Print sizing looks ready for at least one common Etsy printable size."
        : overallStatus === "warn"
        ? "The file is usable for some print sizes, but review the warnings before listing it."
        : "The file needs a larger export, a different ratio, or a smaller delivery file before listing.",
    width: input.width,
  };
  result.copyText = buildEtsyDigitalPrintCopyText(result);
  return result;
}

export async function analyzeEtsyPdfFile(file: {
  bytes: ArrayBuffer | Uint8Array;
  name: string;
  size: number;
}) {
  const bytes = toUint8Array(file.bytes);
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = pdf.getPages().map((page, index) => {
    const size = page.getSize();
    return {
      aspectRatio: formatAspectRatio(
        Math.round(size.width),
        Math.round(size.height)
      ),
      heightIn: round(size.height / 72, 2),
      heightPt: round(size.height, 2),
      index: index + 1,
      widthIn: round(size.width / 72, 2),
      widthPt: round(size.width, 2),
    };
  });
  const fileFacts = getFileStatus(file.size);
  const result: EtsyPdfAnalysis = {
    copyText: "",
    fileName: file.name,
    fileSizeLabel: formatBytes(file.size),
    fileStatus: fileFacts.status,
    fileStatusMessage: fileFacts.message,
    pageCount: pages.length,
    pages,
    summary:
      pages.length > 0
        ? "PDF page sizes were read locally. Raster image PPI inside the PDF is not extracted by this checker."
        : "The PDF opened, but no pages were found.",
  };
  result.copyText = buildEtsyPdfCopyText(result);
  return result;
}

export function analyzeEtsyZipFile(file: {
  bytes: ArrayBuffer | Uint8Array;
  name: string;
  size: number;
}) {
  const entries = unzipSync(toUint8Array(file.bytes));
  const visibleEntries = Object.entries(entries)
    .filter(([name]) => !name.endsWith("/"))
    .map(([name, bytes]) => {
      const extension = getEtsyDigitalPrintExtension(name);
      return {
        extension: extension || "none",
        name,
        sizeLabel: formatBytes(bytes.length),
        supported: zipAllowedExtensions.has(extension),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
  const unsupportedEntries = visibleEntries.filter((entry) => !entry.supported);
  const largestEntry = visibleEntries.reduce(
    (largest, entry) =>
      parseSizeLabel(entry.sizeLabel) > parseSizeLabel(largest.sizeLabel)
        ? entry
        : largest,
    { extension: "", name: "", sizeLabel: "0 B", supported: true }
  );
  const fileFacts = getFileStatus(file.size);
  const result: EtsyZipAnalysis = {
    allowedEntryCount: visibleEntries.length - unsupportedEntries.length,
    copyText: "",
    entryCount: visibleEntries.length,
    fileName: file.name,
    fileSizeLabel: formatBytes(file.size),
    fileStatus: fileFacts.status,
    fileStatusMessage: fileFacts.message,
    largestEntryLabel: largestEntry.name
      ? `${largestEntry.name} (${largestEntry.sizeLabel})`
      : "No file entries",
    summary:
      unsupportedEntries.length === 0
        ? "ZIP contents look delivery-friendly, but Etsy still treats the ZIP as one uploaded file with a 20 MB limit."
        : "ZIP contents include entries that may confuse buyers or need a cleaner delivery package.",
    unsupportedEntries,
    visibleEntries: visibleEntries.slice(0, 12),
  };
  result.copyText = buildEtsyZipCopyText(result);
  return result;
}

export function getEtsyPrintStatusLabel(status: EtsyPrintPpiStatus) {
  if (status === "pass") return "300+ PPI";
  if (status === "good") return "240-299 PPI";
  if (status === "caution") return "150-239 PPI";
  return "Below 150 PPI";
}

export function getEtsyOverallStatusLabel(status: EtsyFileStatus) {
  if (status === "pass") return "Ready";
  if (status === "warn") return "Review warnings";
  return "Needs changes";
}

function createPrintSizeCheck(
  width: number,
  height: number,
  target: EtsyDigitalPrintTarget
): EtsyPrintSizeCheck {
  const portrait = createOrientedPrintSizeCheck(
    width,
    height,
    target,
    "portrait",
    target.widthIn,
    target.heightIn
  );
  const landscape = createOrientedPrintSizeCheck(
    width,
    height,
    target,
    "landscape",
    target.heightIn,
    target.widthIn
  );

  return portrait.ratioDeltaPercent <= landscape.ratioDeltaPercent
    ? portrait
    : landscape;
}

function createOrientedPrintSizeCheck(
  width: number,
  height: number,
  target: EtsyDigitalPrintTarget,
  orientation: "landscape" | "portrait",
  targetWidthIn: number,
  targetHeightIn: number
): EtsyPrintSizeCheck {
  const widthPpi = width / targetWidthIn;
  const heightPpi = height / targetHeightIn;
  const effectivePpi = Math.min(widthPpi, heightPpi);
  const imageRatio = width / height;
  const targetRatio = targetWidthIn / targetHeightIn;
  const ratioDeltaPercent =
    Math.abs((imageRatio - targetRatio) / targetRatio) * 100;
  const ratioStatus = getRatioStatus(
    imageRatio,
    targetRatio,
    ratioDeltaPercent
  );

  return {
    effectivePpi: round(effectivePpi, 1),
    fitAdvice: createFitAdvice(imageRatio, targetRatio, ratioStatus),
    group: target.group,
    heightPpi: round(heightPpi, 1),
    orientation,
    ppiStatus: getPpiStatus(effectivePpi),
    ratioDeltaPercent: round(ratioDeltaPercent, 2),
    ratioStatus,
    targetHeightIn,
    targetLabel: target.label,
    targetWidthIn,
    widthPpi: round(widthPpi, 1),
  };
}

function getFileStatus(fileSize?: number) {
  if (typeof fileSize !== "number") {
    return {
      message: "Manual dimensions do not include Etsy file-size validation.",
      status: "warn" as const,
    };
  }
  if (fileSize <= etsyInstantDownloadMaxBytes) {
    return {
      message: "File is within Etsy's 20 MB instant-download limit.",
      status: "pass" as const,
    };
  }
  return {
    message:
      "File is over Etsy's 20 MB instant-download limit. Use a smaller export, split files, or a ZIP/link delivery workflow that still respects Etsy rules.",
    status: "fail" as const,
  };
}

function getPpiStatus(ppi: number): EtsyPrintPpiStatus {
  if (ppi >= 300) return "pass";
  if (ppi >= 240) return "good";
  if (ppi >= 150) return "caution";
  return "fail";
}

function getRatioStatus(
  imageRatio: number,
  targetRatio: number,
  ratioDeltaPercent: number
): EtsyRatioStatus {
  if (ratioDeltaPercent <= 0.5) return "exact";
  if (ratioDeltaPercent <= 2.5) return "near";
  return imageRatio > targetRatio ? "crop-needed" : "padding-needed";
}

function createFitAdvice(
  imageRatio: number,
  targetRatio: number,
  status: EtsyRatioStatus
) {
  if (status === "exact") return "Aspect ratio matches this print size.";
  if (status === "near") {
    return "Aspect ratio is close; check borders and safe margins before selling.";
  }
  if (imageRatio > targetRatio) {
    return "Image is wider than this size; crop side edges or add vertical padding.";
  }
  return "Image is taller than this size; crop top/bottom edges or add side padding.";
}

function buildEtsyDigitalPrintCopyText(result: EtsyDigitalPrintAnalysis) {
  const topMatches = result.printChecks
    .slice(0, 6)
    .map((check) =>
      [
        `${check.targetLabel}: ${getEtsyPrintStatusLabel(check.ppiStatus)}`,
        `${check.effectivePpi.toFixed(1)} effective PPI`,
        `${formatEtsyDigitalPrintRatioStatus(check.ratioStatus)} ratio`,
        `${check.fitAdvice}`,
      ].join(" - ")
    );

  return [
    `Status: ${getEtsyOverallStatusLabel(result.overallStatus)}`,
    `File: ${result.fileName}`,
    `File size: ${result.fileSizeLabel}`,
    `File check: ${result.fileStatusMessage}`,
    `Dimensions: ${formatNumber(result.width)} x ${formatNumber(
      result.height
    )} px`,
    `Aspect ratio: ${result.aspectRatio}`,
    `Megapixels: ${result.megapixels}`,
    `Best matches: ${
      result.bestMatches.length > 0
        ? result.bestMatches.map((match) => match.targetLabel).join(", ")
        : "No 150+ PPI target matches"
    }`,
    ...topMatches,
  ].join("\n");
}

function buildEtsyPdfCopyText(result: EtsyPdfAnalysis) {
  return [
    `Status: ${getEtsyOverallStatusLabel(result.fileStatus)}`,
    `File: ${result.fileName}`,
    `File size: ${result.fileSizeLabel}`,
    `File check: ${result.fileStatusMessage}`,
    `Pages: ${result.pageCount}`,
    ...result.pages
      .slice(0, 6)
      .map(
        (page) =>
          `Page ${page.index}: ${page.widthIn} x ${page.heightIn} in (${page.widthPt} x ${page.heightPt} pt), ratio ${page.aspectRatio}`
      ),
    "Note: PDF raster image PPI is not extracted by this checker.",
  ].join("\n");
}

function buildEtsyZipCopyText(result: EtsyZipAnalysis) {
  return [
    `Status: ${getEtsyOverallStatusLabel(result.fileStatus)}`,
    `File: ${result.fileName}`,
    `ZIP size: ${result.fileSizeLabel}`,
    `File check: ${result.fileStatusMessage}`,
    `Entries: ${result.entryCount}`,
    `Allowed entries: ${result.allowedEntryCount}`,
    `Unsupported entries: ${result.unsupportedEntries.length}`,
    `Largest entry: ${result.largestEntryLabel}`,
    ...result.visibleEntries
      .slice(0, 8)
      .map(
        (entry) =>
          `${entry.name}: ${entry.sizeLabel}, ${
            entry.supported ? "delivery-friendly" : "review extension"
          }`
      ),
  ].join("\n");
}

export function formatEtsyDigitalPrintRatioStatus(status: EtsyRatioStatus) {
  return status
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatAspectRatio(width: number, height: number) {
  const divisor = gcd(width, height);
  return `${formatNumber(width / divisor)}:${formatNumber(height / divisor)}`;
}

function ppiStatusRank(status: EtsyPrintPpiStatus) {
  if (status === "pass") return 4;
  if (status === "good") return 3;
  if (status === "caution") return 2;
  return 1;
}

function toUint8Array(bytes: ArrayBuffer | Uint8Array) {
  return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
}

function parseSizeLabel(value: string) {
  const [rawNumber, unit = "B"] = value.split(" ");
  const amount = Number(rawNumber);
  if (!Number.isFinite(amount)) return 0;
  const multiplier =
    unit === "GB"
      ? 1024 ** 3
      : unit === "MB"
      ? 1024 ** 2
      : unit === "KB"
      ? 1024
      : 1;
  return amount * multiplier;
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${round(value, value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function isPositiveInteger(value: number) {
  return Number.isInteger(value) && value > 0;
}

function gcd(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b !== 0) {
    const next = a % b;
    a = b;
    b = next;
  }
  return a || 1;
}

function round(value: number, digits: number) {
  const multiplier = 10 ** digits;
  return Math.round(value * multiplier) / multiplier;
}
