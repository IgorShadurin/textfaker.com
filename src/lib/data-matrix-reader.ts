export type DataMatrixDecoderSource = "BarcodeDetector" | "ZXing";

export type DataMatrixGs1Hint = {
  label: string;
  value: string;
};

export type DataMatrixPoint = {
  x: number;
  y: number;
};

export type DataMatrixReadResult = {
  confidence?: number;
  decoderSource: DataMatrixDecoderSource;
  format: "DATA_MATRIX";
  gs1Hints: DataMatrixGs1Hint[];
  points?: DataMatrixPoint[];
  rawByteLength?: number;
  value: string;
};

export const dataMatrixReaderSupportedFileTypes: {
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

export function getDataMatrixReaderAcceptValue() {
  return dataMatrixReaderSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectDataMatrixReaderFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return dataMatrixReaderSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function createDataMatrixReadResult(input: {
  confidence?: number;
  decoderSource: DataMatrixDecoderSource;
  points?: DataMatrixPoint[];
  rawByteLength?: number;
  value: string;
}): DataMatrixReadResult {
  return {
    confidence: input.confidence,
    decoderSource: input.decoderSource,
    format: "DATA_MATRIX",
    gs1Hints: getGs1DataMatrixHints(input.value),
    points: input.points,
    rawByteLength: input.rawByteLength,
    value: input.value,
  };
}

export function dedupeDataMatrixResults(results: DataMatrixReadResult[]) {
  const seen = new Set<string>();

  return results.filter((result) => {
    const key = `${result.format}\u0000${result.value}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getGs1DataMatrixHints(value: string): DataMatrixGs1Hint[] {
  const hints: DataMatrixGs1Hint[] = [];

  if (value.startsWith("]d2")) {
    hints.push({
      label: "Symbology identifier",
      value:
        "]d2 indicates a GS1 DataMatrix reader context when preserved by the decoder.",
    });
  }

  if (value.includes("\u001d")) {
    hints.push({
      label: "FNC1 separator",
      value:
        "ASCII group separator characters are present, which often separate variable-length GS1 fields.",
    });
  }

  const payload = value.startsWith("]d2") ? value.slice(3) : value;
  const aiHints = detectCommonGs1ApplicationIdentifiers(payload);

  if (aiHints.length > 0) {
    hints.push({
      label: "Application identifier pattern",
      value: aiHints.join("; "),
    });
  }

  if (hints.length === 0) {
    hints.push({
      label: "GS1 hint",
      value:
        "No GS1/FNC1 marker was visible in the decoded text. This may still be a plain Data Matrix value.",
    });
  }

  return hints;
}

export function formatDataMatrixVisibleValue(value: string) {
  return value
    .replace(/\u001d/g, "<GS>")
    .replace(/\r/g, "<CR>")
    .replace(/\n/g, "<LF>")
    .replace(/\t/g, "<TAB>");
}

export function createDataMatrixReaderCopyText(
  results: DataMatrixReadResult[],
  file: {
    fileName: string;
    fileSize: number;
    fileType: string;
    imageWidth: number;
    imageHeight: number;
  }
) {
  const lines = [
    `Data Matrix codes decoded: ${results.length}`,
    `Image size: ${file.imageWidth} x ${file.imageHeight}px`,
    `File: ${file.fileName}`,
    `File type: ${file.fileType || "Browser-decoded image"}`,
    `File size: ${formatDataMatrixReaderFileSize(file.fileSize)}`,
  ];

  results.forEach((result, index) => {
    lines.push(
      `Data Matrix ${index + 1} value: ${formatDataMatrixVisibleValue(
        result.value
      )}`,
      `Data Matrix ${index + 1} format: ${result.format}`,
      `Data Matrix ${index + 1} decoder: ${result.decoderSource}`,
      `Data Matrix ${index + 1} confidence: ${
        typeof result.confidence === "number"
          ? formatDataMatrixConfidence(result.confidence)
          : "Not reported"
      }`,
      `Data Matrix ${index + 1} raw bytes: ${
        typeof result.rawByteLength === "number"
          ? `${result.rawByteLength} bytes`
          : "Not reported"
      }`,
      `Data Matrix ${index + 1} points: ${formatDataMatrixPoints(
        result.points
      )}`,
      `Data Matrix ${index + 1} GS1 hints: ${result.gs1Hints
        .map((hint) => `${hint.label}: ${hint.value}`)
        .join(" | ")}`
    );
  });

  return lines.join("\n");
}

export function formatDataMatrixConfidence(confidence: number) {
  return `${formatNumber(confidence * 100)}%`;
}

export function formatDataMatrixPoints(points?: DataMatrixPoint[]) {
  if (!points || points.length === 0) return "Not reported";

  return points
    .map((point) => `${formatNumber(point.x)},${formatNumber(point.y)}`)
    .join(" | ");
}

export function formatDataMatrixReaderFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024)} KB`;
  return `${formatNumber(bytes / (1024 * 1024))} MB`;
}

function detectCommonGs1ApplicationIdentifiers(payload: string) {
  const hints: string[] = [];
  const normalized = payload.replace(/\u001d/g, "");

  if (/^\(?01\)?\d{14}/.test(normalized)) {
    hints.push("01 GTIN-like field at the start");
  }
  if (/\(?17\)?\d{6}/.test(normalized)) {
    hints.push("17 expiration-date-like field");
  }
  if (/\(?10\)?[A-Z0-9!"%&'()*+,\-./:;<=>?_ ]{1,20}/i.test(payload)) {
    hints.push("10 batch or lot-like field");
  }
  if (/\(?21\)?[A-Z0-9!"%&'()*+,\-./:;<=>?_ ]{1,20}/i.test(payload)) {
    hints.push("21 serial-number-like field");
  }

  return hints;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}
