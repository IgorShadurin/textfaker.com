import {
  commonToolRepairRecommendations,
  type ToolRepairRecommendation,
} from "./tool-repair-recommendations";

export type ImageDimensionsSupportedFileType = {
  extension: string;
  label: string;
  mimeTypes: string[];
  notes: string;
};

export type ImageDimensionsFileSupport = {
  extension: string;
  isEmpty: boolean;
  isSupported: boolean;
  matchedBy: "mime" | "extension" | "none";
  mimeType: string;
};

export type ImageDimensionsFacts = {
  aspectRatio: string;
  decimalRatio: string;
  dimensions: string;
  extension: string;
  fileName: string;
  fileSize: string;
  height: number;
  megapixels: string;
  mimeType: string;
  orientation: string;
  totalPixels: string;
  width: number;
};

export const imageDimensionsSupportedFileTypes: ImageDimensionsSupportedFileType[] =
  [
    {
      extension: ".png",
      label: "PNG",
      mimeTypes: ["image/png"],
      notes: "Browser-decoded PNG dimensions.",
    },
    {
      extension: ".jpg",
      label: "JPG/JPEG",
      mimeTypes: ["image/jpeg"],
      notes: "Browser-decoded JPEG dimensions.",
    },
    {
      extension: ".webp",
      label: "WebP",
      mimeTypes: ["image/webp"],
      notes: "Browser-decoded WebP dimensions.",
    },
    {
      extension: ".gif",
      label: "GIF",
      mimeTypes: ["image/gif"],
      notes: "Decoded image dimensions, not animation timing.",
    },
    {
      extension: ".avif",
      label: "AVIF",
      mimeTypes: ["image/avif"],
      notes: "Browser support depends on the current browser.",
    },
    {
      extension: ".bmp",
      label: "BMP",
      mimeTypes: ["image/bmp", "image/x-ms-bmp"],
      notes: "Browser-decoded bitmap dimensions.",
    },
    {
      extension: ".svg",
      label: "SVG",
      mimeTypes: ["image/svg+xml"],
      notes: "Decoded SVG viewport dimensions when the browser can load it.",
    },
  ];

const supportedMimeTypes = new Set(
  imageDimensionsSupportedFileTypes.flatMap((type) => type.mimeTypes)
);

const supportedExtensions = new Set([
  ...imageDimensionsSupportedFileTypes.map((type) => type.extension),
  ".jpeg",
]);

export function getImageDimensionsAcceptValue() {
  return [
    ...Array.from(supportedMimeTypes),
    ...Array.from(supportedExtensions),
  ].join(",");
}

export function getImageFileExtension(fileName: string) {
  const trimmed = fileName.trim().toLowerCase();
  if (!trimmed.includes(".")) return "";
  const extension = trimmed.split(".").pop();
  return extension ? `.${extension}` : "";
}

export function detectImageDimensionsFileSupport(
  file: Pick<File, "name" | "size" | "type">
): ImageDimensionsFileSupport {
  const mimeType = file.type.toLowerCase();
  const extension = getImageFileExtension(file.name);
  const matchedBy = supportedMimeTypes.has(mimeType)
    ? "mime"
    : supportedExtensions.has(extension)
      ? "extension"
      : "none";

  return {
    extension,
    isEmpty: file.size <= 0,
    isSupported: matchedBy !== "none" && file.size > 0,
    matchedBy,
    mimeType,
  };
}

export function formatImageDimensions(width: number, height: number) {
  if (!hasValidDimensions(width, height)) return "Unknown dimensions";
  return `${formatInteger(width)} x ${formatInteger(height)} px`;
}

export function reduceAspectRatio(width: number, height: number) {
  if (!hasValidDimensions(width, height)) return "Unknown";
  const divisor = greatestCommonDivisor(width, height);
  return `${width / divisor}:${height / divisor}`;
}

export function formatDecimalAspectRatio(width: number, height: number) {
  if (!hasValidDimensions(width, height)) return "Unknown";
  return `${(width / height).toFixed(3)}:1`;
}

export function calculateMegapixels(width: number, height: number) {
  if (!hasValidDimensions(width, height)) return 0;
  return (width * height) / 1_000_000;
}

export function formatMegapixels(width: number, height: number) {
  const megapixels = calculateMegapixels(width, height);
  if (megapixels === 0) return "0 MP";
  if (megapixels < 0.01) return "<0.01 MP";
  if (megapixels < 10) return `${megapixels.toFixed(2)} MP`;
  return `${megapixels.toFixed(1)} MP`;
}

export function getImageOrientationLabel(width: number, height: number) {
  if (!hasValidDimensions(width, height)) return "Unknown";
  if (width === height) return "Square";
  return width > height ? "Landscape" : "Portrait";
}

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"] as const;
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const precision = unitIndex === 0 || value >= 10 ? 0 : 1;
  return `${value.toFixed(precision)} ${units[unitIndex]}`;
}

export function createImageDimensionsFacts({
  fileName,
  fileSize,
  fileType,
  height,
  width,
}: {
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  width: number;
}): ImageDimensionsFacts | null {
  if (!hasValidDimensions(width, height)) return null;

  return {
    aspectRatio: reduceAspectRatio(width, height),
    decimalRatio: formatDecimalAspectRatio(width, height),
    dimensions: formatImageDimensions(width, height),
    extension: getImageFileExtension(fileName) || "Unknown",
    fileName: fileName || "Unnamed image",
    fileSize: formatBytes(fileSize),
    height,
    megapixels: formatMegapixels(width, height),
    mimeType: fileType || "Unknown image type",
    orientation: getImageOrientationLabel(width, height),
    totalPixels: formatInteger(width * height),
    width,
  };
}

export function buildImageDimensionsCopyText(
  facts: ImageDimensionsFacts | null
) {
  if (!facts) return "";

  return [
    `File: ${facts.fileName}`,
    `Dimensions: ${facts.dimensions}`,
    `Width: ${formatInteger(facts.width)} px`,
    `Height: ${formatInteger(facts.height)} px`,
    `Aspect ratio: ${facts.aspectRatio}`,
    `Decimal ratio: ${facts.decimalRatio}`,
    `Megapixels: ${facts.megapixels}`,
    `Orientation: ${facts.orientation}`,
    `Total pixels: ${facts.totalPixels}`,
    `MIME type: ${facts.mimeType}`,
    `Extension: ${facts.extension}`,
    `File size: ${facts.fileSize}`,
  ].join("\n");
}

export function getImageDimensionsRepairRecommendations(
  facts: ImageDimensionsFacts
): ToolRepairRecommendation[] {
  if (!facts.width || !facts.height) return [];

  return [
    commonToolRepairRecommendations.resizeImageByPixels,
    commonToolRepairRecommendations.cropImageByPixels,
    commonToolRepairRecommendations.addPaddingToImage,
  ];
}

function hasValidDimensions(width: number, height: number) {
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width > 0 &&
    height > 0
  );
}

function greatestCommonDivisor(first: number, second: number) {
  let a = Math.abs(first);
  let b = Math.abs(second);

  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }

  return a || 1;
}

function formatInteger(value: number) {
  return value.toLocaleString("en-US");
}
