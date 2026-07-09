export type BarcodeCheckDigitStatus = "valid" | "invalid" | "not_applicable";

export type BarcodeReadResult = {
  format: string;
  text: string;
  confidence?: number;
  source: "BarcodeDetector" | "ZXing";
  checkDigitStatus: BarcodeCheckDigitStatus;
};

export const barcodeReaderSupportedFileTypes: {
  extension: string;
  inputMimeTypes: string[];
  label: string;
}[] = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg", "image/pjpeg"],
    label: "JPEG image",
  },
  { extension: ".jpeg", inputMimeTypes: ["image/jpeg"], label: "JPEG image" },
  { extension: ".png", inputMimeTypes: ["image/png"], label: "PNG image" },
  { extension: ".webp", inputMimeTypes: ["image/webp"], label: "WebP image" },
  { extension: ".gif", inputMimeTypes: ["image/gif"], label: "GIF image" },
  {
    extension: ".bmp",
    inputMimeTypes: ["image/bmp", "image/x-ms-bmp"],
    label: "BMP image",
  },
  { extension: ".avif", inputMimeTypes: ["image/avif"], label: "AVIF image" },
];

type FileLike = {
  name: string;
  type?: string;
};

export function getBarcodeReaderAcceptValue() {
  return barcodeReaderSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectBarcodeReaderFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return barcodeReaderSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function normalizeBarcodeFormatLabel(format: string) {
  const normalized = format.trim().toUpperCase().replace(/-/g, "_");
  const labels: Record<string, string> = {
    AZTEC: "Aztec",
    CODABAR: "Codabar",
    CODE_39: "Code 39",
    CODE_93: "Code 93",
    CODE_128: "Code 128",
    DATA_MATRIX: "Data Matrix",
    EAN_8: "EAN-8",
    EAN_13: "EAN-13",
    ITF: "ITF / Interleaved 2 of 5",
    PDF417: "PDF417",
    PDF_417: "PDF417",
    QR_CODE: "QR Code",
    UPC_A: "UPC-A",
    UPC_E: "UPC-E",
  };

  return labels[normalized] ?? format;
}

export function createBarcodeReadResult(input: {
  confidence?: number;
  format: string;
  source: BarcodeReadResult["source"];
  text: string;
}): BarcodeReadResult {
  return {
    confidence: input.confidence,
    format: normalizeBarcodeFormatLabel(input.format),
    text: input.text,
    source: input.source,
    checkDigitStatus: getBarcodeCheckDigitStatus(input.format, input.text),
  };
}

export function dedupeBarcodeResults(results: BarcodeReadResult[]) {
  const seen = new Set<string>();

  return results.filter((result) => {
    const key = `${result.format}\u0000${result.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getBarcodeCheckDigitStatus(
  format: string,
  text: string
): BarcodeCheckDigitStatus {
  const normalized = normalizeBarcodeFormatLabel(format);
  const digits = text.replace(/\s+/g, "");

  if (normalized === "EAN-13") {
    return validateModulo10CheckDigit(digits, 12, 13);
  }

  if (normalized === "UPC-A") {
    return validateModulo10CheckDigit(digits, 11, 12);
  }

  if (normalized === "EAN-8") {
    return validateModulo10CheckDigit(digits, 7, 8);
  }

  if (normalized === "UPC-E") {
    return /^\d{6,8}$/.test(digits) ? "valid" : "invalid";
  }

  return "not_applicable";
}

export function formatBarcodeCheckDigitStatus(status: BarcodeCheckDigitStatus) {
  if (status === "valid") return "Valid";
  if (status === "invalid") return "Invalid";
  return "Not applicable";
}

export function createBarcodeReaderCopyText(
  results: BarcodeReadResult[],
  file: {
    fileName: string;
    fileSize: number;
    fileType: string;
    imageWidth: number;
    imageHeight: number;
  }
) {
  const lines = [
    `Barcodes decoded: ${results.length}`,
    `Image size: ${file.imageWidth} x ${file.imageHeight}px`,
    `File: ${file.fileName}`,
    `File type: ${file.fileType || "Browser-decoded image"}`,
    `File size: ${formatBarcodeReaderFileSize(file.fileSize)}`,
  ];

  results.forEach((result, index) => {
    lines.push(
      `Barcode ${index + 1} format: ${result.format}`,
      `Barcode ${index + 1} value: ${result.text}`,
      `Barcode ${index + 1} confidence: ${
        typeof result.confidence === "number"
          ? formatBarcodeConfidence(result.confidence)
          : "Not reported"
      }`,
      `Barcode ${index + 1} check digit: ${formatBarcodeCheckDigitStatus(
        result.checkDigitStatus
      )}`,
      `Barcode ${index + 1} decoder: ${result.source}`
    );
  });

  return lines.join("\n");
}

export function formatBarcodeConfidence(confidence: number) {
  return `${formatNumber(confidence * 100)}%`;
}

export function formatBarcodeReaderFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024)} KB`;
  return `${formatNumber(bytes / (1024 * 1024))} MB`;
}

function validateModulo10CheckDigit(
  digits: string,
  payloadLength: number,
  fullLength: number
): BarcodeCheckDigitStatus {
  if (!new RegExp(`^\\d{${fullLength}}$`).test(digits)) return "invalid";

  const payload = digits.slice(0, payloadLength);
  const expected = Number(digits[fullLength - 1]);
  let sum = 0;

  for (let index = payload.length - 1, weight = 3; index >= 0; index -= 1) {
    sum += Number(payload[index]) * weight;
    weight = weight === 3 ? 1 : 3;
  }

  const actual = (10 - (sum % 10)) % 10;
  return actual === expected ? "valid" : "invalid";
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}
