export type ScanBorderMode = "auto" | "dark" | "light" | "sampled";
export type ScanBorderOutputFormat = "jpeg" | "png";
export type ScanBorderStatus =
  | "cropped"
  | "empty"
  | "low-content"
  | "no-border-found";

export type ScanBorderSettings = {
  minimumContentPercent: number;
  mode: ScanBorderMode;
  outputFormat: ScanBorderOutputFormat;
  paddingPx: number;
  tolerance: number;
};

export type ScanBorderBox = {
  height: number;
  width: number;
  x: number;
  y: number;
};

export type ScanBorderEdges = {
  bottom: number;
  left: number;
  right: number;
  top: number;
};

export type ScanBorderDetection = {
  backgroundColor: string;
  borderEdges: ScanBorderEdges;
  contentPercent: number;
  cropBox: ScanBorderBox;
  detectedMode: Exclude<ScanBorderMode, "auto">;
  removedPixels: number;
  status: ScanBorderStatus;
};

export type ScanBorderResult = ScanBorderDetection & {
  copyText: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  originalHeight: number;
  originalWidth: number;
  outputFileName: string;
  outputFormat: ScanBorderOutputFormat;
  outputHeight: number;
  outputWidth: number;
  settings: ScanBorderSettings;
};

type ImageDataLike = {
  data: Uint8ClampedArray;
  height: number;
  width: number;
};

type ScanBorderInput = {
  fileName: string;
  fileSize: number;
  fileType: string;
  imageData: ImageDataLike;
  settings?: Partial<ScanBorderSettings>;
};

const supportedTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/avif",
]);

const supportedExtensions = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "bmp",
  "avif",
]);

export const defaultScanBorderSettings: ScanBorderSettings = {
  minimumContentPercent: 1,
  mode: "auto",
  outputFormat: "png",
  paddingPx: 0,
  tolerance: 24,
};

export function getScanBorderAcceptValue() {
  return [
    ...Array.from(supportedTypes),
    ...Array.from(supportedExtensions).map((extension) => `.${extension}`),
  ].join(",");
}

export function isSupportedScanBorderFile(
  file: Pick<File, "name" | "size" | "type">
) {
  if (file.size <= 0) return false;
  const mimeType = file.type.toLowerCase();
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  return supportedTypes.has(mimeType) || supportedExtensions.has(extension);
}

export function createScanBorderResult(
  input: ScanBorderInput
): ScanBorderResult | null {
  const { imageData } = input;
  if (
    !isPositiveInteger(imageData.width) ||
    !isPositiveInteger(imageData.height)
  ) {
    return null;
  }

  const settings = normalizeSettings(input.settings);
  const detection = detectScanBorder(imageData, settings);
  const outputFileName = buildScanBorderOutputName(
    input.fileName,
    settings.outputFormat
  );
  const result: ScanBorderResult = {
    ...detection,
    copyText: "",
    fileName: input.fileName,
    fileSize: formatBytes(input.fileSize),
    fileType: input.fileType || "image/*",
    originalHeight: imageData.height,
    originalWidth: imageData.width,
    outputFileName,
    outputFormat: settings.outputFormat,
    outputHeight: detection.cropBox.height,
    outputWidth: detection.cropBox.width,
    settings,
  };
  result.copyText = buildScanBorderCopyText(result);
  return result;
}

export function detectScanBorder(
  imageData: ImageDataLike,
  settings: ScanBorderSettings = defaultScanBorderSettings
): ScanBorderDetection {
  const width = imageData.width;
  const height = imageData.height;
  const mode = resolveMode(imageData, settings.mode);
  const background = sampleCornerColor(imageData);
  const minContentPercent = clamp(settings.minimumContentPercent, 0, 95);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let contentPixels = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (
        !isBorderPixel(imageData, x, y, mode, background, settings.tolerance)
      ) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        contentPixels += 1;
      }
    }
  }

  if (contentPixels === 0) {
    const cropBox = { height, width, x: 0, y: 0 };
    return {
      backgroundColor: rgbToHex(background),
      borderEdges: { bottom: 0, left: 0, right: 0, top: 0 },
      contentPercent: 0,
      cropBox,
      detectedMode: mode,
      removedPixels: 0,
      status: "empty",
    };
  }

  const paddingPx = Math.max(0, Math.floor(settings.paddingPx));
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
  const borderEdges = {
    bottom: height - (cropBox.y + cropBox.height),
    left: cropBox.x,
    right: width - (cropBox.x + cropBox.width),
    top: cropBox.y,
  };
  const removedPixels = width * height - cropBox.width * cropBox.height;
  const contentPercent = (contentPixels / (width * height)) * 100;
  const hasMeaningfulCrop = Object.values(borderEdges).some((edge) => edge > 1);
  const status: ScanBorderStatus =
    contentPercent < minContentPercent
      ? "low-content"
      : hasMeaningfulCrop
      ? "cropped"
      : "no-border-found";

  return {
    backgroundColor: rgbToHex(background),
    borderEdges,
    contentPercent: round(contentPercent, 2),
    cropBox,
    detectedMode: mode,
    removedPixels,
    status,
  };
}

export function buildScanBorderCopyText(result: ScanBorderResult) {
  return [
    `Status: ${formatScanBorderStatus(result.status)}`,
    `File: ${result.fileName}`,
    `Original size: ${formatDimensions(
      result.originalWidth,
      result.originalHeight
    )}`,
    `Crop box: x ${result.cropBox.x}, y ${result.cropBox.y}, ${formatDimensions(
      result.cropBox.width,
      result.cropBox.height
    )}`,
    `Output size: ${formatDimensions(result.outputWidth, result.outputHeight)}`,
    `Removed pixels: ${formatNumber(result.removedPixels)}`,
    `Borders removed: top ${result.borderEdges.top}px, right ${result.borderEdges.right}px, bottom ${result.borderEdges.bottom}px, left ${result.borderEdges.left}px`,
    `Detection mode: ${result.detectedMode}`,
    `Background sample: ${result.backgroundColor}`,
    `Tolerance: ${result.settings.tolerance}`,
    `Padding: ${result.settings.paddingPx}px`,
    `Output file: ${result.outputFileName}`,
  ].join("\n");
}

export function createScanBorderJsonReport(result: ScanBorderResult) {
  return JSON.stringify(
    {
      backgroundColor: result.backgroundColor,
      borderEdgesPx: result.borderEdges,
      contentPercent: result.contentPercent,
      cropBoxPx: result.cropBox,
      detectedMode: result.detectedMode,
      fileName: result.fileName,
      originalSizePx: {
        height: result.originalHeight,
        width: result.originalWidth,
      },
      outputFileName: result.outputFileName,
      outputFormat: result.outputFormat,
      outputSizePx: {
        height: result.outputHeight,
        width: result.outputWidth,
      },
      removedPixels: result.removedPixels,
      settings: result.settings,
      status: result.status,
    },
    null,
    2
  );
}

export function formatScanBorderStatus(status: ScanBorderStatus) {
  return status
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatDimensions(width: number, height: number) {
  return `${formatNumber(width)} x ${formatNumber(height)} px`;
}

export function buildScanBorderOutputName(
  fileName: string,
  outputFormat: ScanBorderOutputFormat
) {
  const baseName =
    fileName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9._-]+/gi, "-")
      .replace(/^-+|-+$/g, "") || "scan";
  const extension = outputFormat === "jpeg" ? "jpg" : "png";
  return `${baseName}-cropped.${extension}`;
}

function normalizeSettings(
  settings: Partial<ScanBorderSettings> = {}
): ScanBorderSettings {
  return {
    minimumContentPercent: clamp(
      Math.round(settings.minimumContentPercent ?? 1),
      0,
      95
    ),
    mode: settings.mode ?? defaultScanBorderSettings.mode,
    outputFormat:
      settings.outputFormat ?? defaultScanBorderSettings.outputFormat,
    paddingPx: clamp(Math.round(settings.paddingPx ?? 0), 0, 500),
    tolerance: clamp(Math.round(settings.tolerance ?? 24), 1, 120),
  };
}

function resolveMode(
  imageData: ImageDataLike,
  mode: ScanBorderMode
): Exclude<ScanBorderMode, "auto"> {
  if (mode !== "auto") return mode;
  const sample = sampleCornerColor(imageData);
  const luminanceValue = luminance(sample.r, sample.g, sample.b);
  if (luminanceValue >= 200) return "light";
  if (luminanceValue <= 55) return "dark";
  return "sampled";
}

function isBorderPixel(
  imageData: ImageDataLike,
  x: number,
  y: number,
  mode: Exclude<ScanBorderMode, "auto">,
  background: RgbColor,
  tolerance: number
) {
  const pixel = readPixel(imageData, x, y);
  if (pixel.a < 16) return true;

  if (mode === "light") {
    return luminance(pixel.r, pixel.g, pixel.b) >= 255 - tolerance;
  }

  if (mode === "dark") {
    return luminance(pixel.r, pixel.g, pixel.b) <= tolerance;
  }

  return colorDistance(pixel, background) <= tolerance;
}

type RgbColor = {
  a: number;
  b: number;
  g: number;
  r: number;
};

function sampleCornerColor(imageData: ImageDataLike): RgbColor {
  const sampleSize = Math.max(
    1,
    Math.min(12, Math.floor(Math.min(imageData.width, imageData.height) / 12))
  );
  let a = 0;
  let b = 0;
  let g = 0;
  let r = 0;
  let count = 0;
  const starts = [
    [0, 0],
    [imageData.width - sampleSize, 0],
    [0, imageData.height - sampleSize],
    [imageData.width - sampleSize, imageData.height - sampleSize],
  ];

  for (const [startX, startY] of starts) {
    for (let y = startY; y < startY + sampleSize; y += 1) {
      for (let x = startX; x < startX + sampleSize; x += 1) {
        const pixel = readPixel(imageData, x, y);
        r += pixel.r;
        g += pixel.g;
        b += pixel.b;
        a += pixel.a;
        count += 1;
      }
    }
  }

  return {
    a: Math.round(a / count),
    b: Math.round(b / count),
    g: Math.round(g / count),
    r: Math.round(r / count),
  };
}

function readPixel(imageData: ImageDataLike, x: number, y: number): RgbColor {
  const index = (y * imageData.width + x) * 4;
  return {
    a: imageData.data[index + 3] ?? 255,
    b: imageData.data[index + 2] ?? 0,
    g: imageData.data[index + 1] ?? 0,
    r: imageData.data[index] ?? 0,
  };
}

function luminance(r: number, g: number, b: number) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function colorDistance(a: RgbColor, b: RgbColor) {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

function rgbToHex(color: RgbColor) {
  return `#${[color.r, color.g, color.b]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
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
