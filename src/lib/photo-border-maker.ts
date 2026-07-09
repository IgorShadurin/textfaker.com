export type PhotoBorderUnit = "px" | "percent" | "in" | "mm" | "cm";

export type PhotoBorderExportMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export type PhotoBorderSideInput = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type PhotoBorderLayoutOptions = {
  sourceWidth: number;
  sourceHeight: number;
  borders: PhotoBorderSideInput;
  unit: PhotoBorderUnit;
  dpi: number;
  borderColor: string;
  outputMimeType: PhotoBorderExportMimeType;
};

export type PhotoBorderLayout = {
  borderColor: string;
  borders: PhotoBorderSideInput;
  dpi: number;
  imageRectangle: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  outputHeight: number;
  outputMimeType: PhotoBorderExportMimeType;
  outputWidth: number;
  printSize: {
    widthInches: number;
    heightInches: number;
  };
  sourceHeight: number;
  sourceWidth: number;
  status: "ready" | "warning";
  unit: PhotoBorderUnit;
  warnings: string[];
};

export type PhotoBorderOutputSummary = {
  blobGenerated: boolean;
  borderColor: string;
  borders: PhotoBorderSideInput;
  dpi: number;
  fileName: string;
  imageRectangle: PhotoBorderLayout["imageRectangle"];
  outputHeight: number;
  outputMimeType: string;
  outputSize: number;
  outputWidth: number;
  sourceHeight: number;
  sourceWidth: number;
  toolName?: string;
  unit: PhotoBorderUnit;
  warnings: string[];
};

export const photoBorderOutputFormats = [
  {
    extension: ".png",
    label: "PNG",
    mimeType: "image/png",
    supportsQuality: false,
  },
  {
    extension: ".jpg",
    label: "JPG",
    mimeType: "image/jpeg",
    supportsQuality: true,
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeType: "image/webp",
    supportsQuality: true,
  },
] as const;

export function createPhotoBorderLayout(
  options: PhotoBorderLayoutOptions
): PhotoBorderLayout {
  const sourceWidth = clampWholeNumber(options.sourceWidth, 1, 12000);
  const sourceHeight = clampWholeNumber(options.sourceHeight, 1, 12000);
  const dpi = clampWholeNumber(options.dpi, 1, 1200);
  const borders = convertBordersToPixels(
    options.borders,
    options.unit,
    sourceWidth,
    dpi
  );
  const outputWidth = sourceWidth + borders.left + borders.right;
  const outputHeight = sourceHeight + borders.top + borders.bottom;
  const warnings: string[] = [];

  if (outputWidth * outputHeight > 64_000_000) {
    warnings.push(
      "Output is above 64 megapixels and may fail in some browsers."
    );
  }
  if (
    borders.top === 0 &&
    borders.right === 0 &&
    borders.bottom === 0 &&
    borders.left === 0
  ) {
    warnings.push("No border pixels will be added with the current settings.");
  }
  if (options.outputMimeType === "image/jpeg") {
    warnings.push("JPEG exports are flattened over the selected border color.");
  }

  return {
    borderColor: normalizeHexColor(options.borderColor),
    borders,
    dpi,
    imageRectangle: {
      x: borders.left,
      y: borders.top,
      width: sourceWidth,
      height: sourceHeight,
    },
    outputHeight,
    outputMimeType: getPhotoBorderOutputFormat(options.outputMimeType).mimeType,
    outputWidth,
    printSize: {
      widthInches: roundLayoutNumber(outputWidth / dpi),
      heightInches: roundLayoutNumber(outputHeight / dpi),
    },
    sourceHeight,
    sourceWidth,
    status: warnings.length ? "warning" : "ready",
    unit: options.unit,
    warnings,
  };
}

export function getPhotoBorderOutputFormat(
  mimeType: PhotoBorderExportMimeType
) {
  return (
    photoBorderOutputFormats.find((format) => format.mimeType === mimeType) ??
    photoBorderOutputFormats[0]
  );
}

export function buildPhotoBorderFileName(
  originalName: string,
  mimeType: PhotoBorderExportMimeType
) {
  const extension = getPhotoBorderOutputFormat(mimeType).extension;
  const baseName =
    originalName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "photo";
  return `${baseName}-border${extension}`;
}

export function buildPhotoBorderCopyText(summary: PhotoBorderOutputSummary) {
  return [
    `${summary.toolName ?? "Photo Border Maker"} result: ready`,
    `File name: ${summary.fileName}`,
    `Output MIME type: ${summary.outputMimeType}`,
    `Output size: ${formatPhotoBorderBytes(summary.outputSize)}`,
    `Source width: ${summary.sourceWidth}px`,
    `Source height: ${summary.sourceHeight}px`,
    `Canvas width: ${summary.outputWidth}px`,
    `Canvas height: ${summary.outputHeight}px`,
    `Border top: ${summary.borders.top}px`,
    `Border right: ${summary.borders.right}px`,
    `Border bottom: ${summary.borders.bottom}px`,
    `Border left: ${summary.borders.left}px`,
    `Border color: ${summary.borderColor}`,
    `Input unit: ${summary.unit}`,
    `DPI: ${summary.dpi}`,
    `Image rectangle: ${summary.imageRectangle.x},${summary.imageRectangle.y},${summary.imageRectangle.width}x${summary.imageRectangle.height}`,
    `Blob generated: ${summary.blobGenerated ? "yes" : "no"}`,
    `Validation: ${
      summary.warnings.length ? summary.warnings.join("; ") : "ready"
    }`,
  ].join("\n");
}

export function formatPhotoBorderBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  return `${
    value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)
  } ${units[exponent]}`;
}

function convertBordersToPixels(
  borders: PhotoBorderSideInput,
  unit: PhotoBorderUnit,
  sourceWidth: number,
  dpi: number
): PhotoBorderSideInput {
  return {
    top: convertBorderToPixels(borders.top, unit, sourceWidth, dpi),
    right: convertBorderToPixels(borders.right, unit, sourceWidth, dpi),
    bottom: convertBorderToPixels(borders.bottom, unit, sourceWidth, dpi),
    left: convertBorderToPixels(borders.left, unit, sourceWidth, dpi),
  };
}

function convertBorderToPixels(
  value: number,
  unit: PhotoBorderUnit,
  sourceWidth: number,
  dpi: number
) {
  const safeValue = Math.max(0, Number.isFinite(value) ? value : 0);
  if (unit === "percent") return Math.round((safeValue / 100) * sourceWidth);
  if (unit === "in") return Math.round(safeValue * dpi);
  if (unit === "mm") return Math.round((safeValue / 25.4) * dpi);
  if (unit === "cm") return Math.round((safeValue / 2.54) * dpi);
  return Math.round(safeValue);
}

function normalizeHexColor(value: string) {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
  return "#ffffff";
}

function clampWholeNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function roundLayoutNumber(value: number) {
  return Math.round(value * 100) / 100;
}
