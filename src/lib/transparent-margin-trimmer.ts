export type TransparentMarginStatus =
  | "all-transparent"
  | "no-alpha-channel"
  | "no-transparent-margin"
  | "trimmed";

export type TransparentMarginSettings = {
  alphaThreshold: number;
  paddingPx: number;
};

export type TransparentMarginBox = {
  height: number;
  width: number;
  x: number;
  y: number;
};

export type TransparentMarginEdges = {
  bottom: number;
  left: number;
  right: number;
  top: number;
};

export type TransparentMarginDetection = {
  cropBox: TransparentMarginBox;
  hasAlphaChannel: boolean;
  outputHeight: number;
  outputWidth: number;
  removedPixels: number;
  status: TransparentMarginStatus;
  transparentEdges: TransparentMarginEdges;
  transparentPixelPercent: number;
  visiblePixelPercent: number;
};

export type TransparentMarginResult = TransparentMarginDetection & {
  copyText: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  originalHeight: number;
  originalWidth: number;
  outputFileName: string;
  outputMime: "image/png";
  settings: TransparentMarginSettings;
};

type ImageDataLike = {
  data: Uint8ClampedArray;
  height: number;
  width: number;
};

type TransparentMarginInput = {
  fileName: string;
  fileSize: number;
  fileType: string;
  imageData: ImageDataLike;
  settings?: Partial<TransparentMarginSettings>;
};

const supportedTypes = new Set([
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/avif",
]);

const supportedExtensions = new Set(["png", "webp", "gif", "bmp", "avif"]);

export const defaultTransparentMarginSettings: TransparentMarginSettings = {
  alphaThreshold: 1,
  paddingPx: 0,
};

export function getTransparentMarginAcceptValue() {
  return [
    ...Array.from(supportedTypes),
    ...Array.from(supportedExtensions).map((extension) => `.${extension}`),
  ].join(",");
}

export function isSupportedTransparentMarginFile(
  file: Pick<File, "name" | "size" | "type">
) {
  if (file.size <= 0) return false;
  const mimeType = file.type.toLowerCase();
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  return supportedTypes.has(mimeType) || supportedExtensions.has(extension);
}

export function createTransparentMarginResult(
  input: TransparentMarginInput
): TransparentMarginResult | null {
  const { imageData } = input;
  if (
    !isPositiveInteger(imageData.width) ||
    !isPositiveInteger(imageData.height)
  ) {
    return null;
  }

  const settings = normalizeSettings(input.settings);
  const detection = detectTransparentMargins(imageData, settings);
  const result: TransparentMarginResult = {
    ...detection,
    copyText: "",
    fileName: input.fileName,
    fileSize: formatBytes(input.fileSize),
    fileType: input.fileType || "image/*",
    originalHeight: imageData.height,
    originalWidth: imageData.width,
    outputFileName: buildTransparentMarginOutputName(input.fileName),
    outputMime: "image/png",
    settings,
  };
  result.copyText = buildTransparentMarginCopyText(result);
  return result;
}

export function detectTransparentMargins(
  imageData: ImageDataLike,
  settings: TransparentMarginSettings = defaultTransparentMarginSettings
): TransparentMarginDetection {
  const normalized = normalizeSettings(settings);
  const width = imageData.width;
  const height = imageData.height;
  const totalPixels = width * height;
  let hasAlphaChannel = false;
  let transparentPixels = 0;
  let visiblePixels = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = imageData.data[(y * width + x) * 4 + 3] ?? 255;
      if (alpha < 255) hasAlphaChannel = true;
      if (alpha < normalized.alphaThreshold) {
        transparentPixels += 1;
        continue;
      }

      visiblePixels += 1;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (visiblePixels === 0) {
    const cropBox = { height, width, x: 0, y: 0 };
    return {
      cropBox,
      hasAlphaChannel,
      outputHeight: height,
      outputWidth: width,
      removedPixels: 0,
      status: "all-transparent",
      transparentEdges: { bottom: 0, left: 0, right: 0, top: 0 },
      transparentPixelPercent: 100,
      visiblePixelPercent: 0,
    };
  }

  const paddingPx = Math.max(0, Math.floor(normalized.paddingPx));
  minX = Math.max(0, minX - paddingPx);
  minY = Math.max(0, minY - paddingPx);
  maxX = Math.min(width - 1, maxX + paddingPx);
  maxY = Math.min(height - 1, maxY + paddingPx);

  const cropBox = {
    height: maxY - minY + 1,
    width: maxX - minX + 1,
    x: minX,
    y: minY,
  };
  const transparentEdges = {
    bottom: height - (cropBox.y + cropBox.height),
    left: cropBox.x,
    right: width - (cropBox.x + cropBox.width),
    top: cropBox.y,
  };
  const removedPixels = totalPixels - cropBox.width * cropBox.height;
  const hasTransparentMargin = Object.values(transparentEdges).some(
    (edge) => edge > 0
  );
  const status: TransparentMarginStatus = !hasAlphaChannel
    ? "no-alpha-channel"
    : hasTransparentMargin
    ? "trimmed"
    : "no-transparent-margin";

  return {
    cropBox,
    hasAlphaChannel,
    outputHeight: cropBox.height,
    outputWidth: cropBox.width,
    removedPixels,
    status,
    transparentEdges,
    transparentPixelPercent: round((transparentPixels / totalPixels) * 100, 2),
    visiblePixelPercent: round((visiblePixels / totalPixels) * 100, 2),
  };
}

export function buildTransparentMarginCopyText(
  result: TransparentMarginResult
) {
  return [
    `Status: ${formatTransparentMarginStatus(result.status)}`,
    `File: ${result.fileName}`,
    `Original size: ${formatDimensions(
      result.originalWidth,
      result.originalHeight
    )}`,
    `Output size: ${formatDimensions(result.outputWidth, result.outputHeight)}`,
    `Crop box: x ${result.cropBox.x}, y ${result.cropBox.y}, ${formatDimensions(
      result.cropBox.width,
      result.cropBox.height
    )}`,
    `Transparent margins removed: top ${result.transparentEdges.top}px, right ${result.transparentEdges.right}px, bottom ${result.transparentEdges.bottom}px, left ${result.transparentEdges.left}px`,
    `Removed pixels: ${formatNumber(result.removedPixels)}`,
    `Visible pixels: ${result.visiblePixelPercent.toFixed(2)}%`,
    `Transparent pixels: ${result.transparentPixelPercent.toFixed(2)}%`,
    `Alpha channel detected: ${result.hasAlphaChannel ? "Yes" : "No"}`,
    `Alpha threshold: ${result.settings.alphaThreshold}`,
    `Padding kept: ${result.settings.paddingPx}px`,
    `Output file: ${result.outputFileName}`,
  ].join("\n");
}

export function createTransparentMarginJsonReport(
  result: TransparentMarginResult
) {
  return JSON.stringify(
    {
      alphaThreshold: result.settings.alphaThreshold,
      cropBoxPx: result.cropBox,
      fileName: result.fileName,
      hasAlphaChannel: result.hasAlphaChannel,
      originalSizePx: {
        height: result.originalHeight,
        width: result.originalWidth,
      },
      outputFileName: result.outputFileName,
      outputMime: result.outputMime,
      outputSizePx: {
        height: result.outputHeight,
        width: result.outputWidth,
      },
      paddingPx: result.settings.paddingPx,
      removedPixels: result.removedPixels,
      status: result.status,
      transparentEdgesPx: result.transparentEdges,
      transparentPixelPercent: result.transparentPixelPercent,
      visiblePixelPercent: result.visiblePixelPercent,
    },
    null,
    2
  );
}

export function formatTransparentMarginStatus(status: TransparentMarginStatus) {
  return status
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatDimensions(width: number, height: number) {
  return `${formatNumber(width)} x ${formatNumber(height)} px`;
}

export function buildTransparentMarginOutputName(fileName: string) {
  const baseName =
    fileName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9._-]+/gi, "-")
      .replace(/^-+|-+$/g, "") || "image";
  return `${baseName}-trimmed.png`;
}

function normalizeSettings(
  settings: Partial<TransparentMarginSettings> = {}
): TransparentMarginSettings {
  return {
    alphaThreshold: clamp(Math.round(settings.alphaThreshold ?? 1), 1, 255),
    paddingPx: clamp(Math.round(settings.paddingPx ?? 0), 0, 500),
  };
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

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits: number) {
  const multiplier = 10 ** digits;
  return Math.round(value * multiplier) / multiplier;
}
