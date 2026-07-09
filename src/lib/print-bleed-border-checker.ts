export type PrintBleedUnit = "in" | "mm";

export type PrintBleedPreset = {
  bleed: number;
  height: number;
  label: string;
  safeMargin: number;
  slug: string;
  unit: PrintBleedUnit;
  width: number;
};

export type PrintBleedSettings = {
  borderTolerance: number;
  bleed: number;
  dpi: number;
  height: number;
  safeMargin: number;
  unit: PrintBleedUnit;
  width: number;
};

export type PrintBleedInput = {
  fileName: string;
  fileSize: number;
  fileType: string;
  imageHeight: number;
  imageWidth: number;
  settings: PrintBleedSettings;
};

export type PrintBleedBox = {
  height: number;
  width: number;
  x: number;
  y: number;
};

export type PrintBleedStatus = "pass" | "warning" | "fail";

export type PrintBleedIssue = {
  code: string;
  message: string;
  status: PrintBleedStatus;
};

export type EdgeMeasurements = {
  bottom: number;
  left: number;
  right: number;
  top: number;
};

export type PrintBleedResult = {
  aspectDeltaPercent: number;
  bleedPx: number;
  border: {
    edgePx: EdgeMeasurements;
    tolerance: number;
    unevennessPx: number;
  };
  bleedStatus: PrintBleedStatus;
  copyText: string;
  expectedFullBleedHeightPx: number;
  expectedFullBleedWidthPx: number;
  fileName: string;
  fileSize: string;
  fileType: string;
  imageHeight: number;
  imageWidth: number;
  issues: PrintBleedIssue[];
  overallStatus: PrintBleedStatus;
  printHeight: string;
  printWidth: string;
  recommendedCanvasChangePx: {
    height: number;
    width: number;
  };
  safeMarginPx: number;
  safeZoneBox: PrintBleedBox;
  settings: PrintBleedSettings;
  trimBox: PrintBleedBox;
  trimHeightPx: number;
  trimWidthPx: number;
};

const inchPerMillimeter = 1 / 25.4;
const maxEdgeScanPx = 240;

export const printBleedPresets: PrintBleedPreset[] = [
  {
    slug: "business-card-us",
    label: "Business card 3.5 x 2 in",
    width: 3.5,
    height: 2,
    unit: "in",
    bleed: 0.125,
    safeMargin: 0.125,
  },
  {
    slug: "postcard-6x4",
    label: "Postcard 6 x 4 in",
    width: 6,
    height: 4,
    unit: "in",
    bleed: 0.125,
    safeMargin: 0.125,
  },
  {
    slug: "letter-flyer",
    label: "US Letter flyer 8.5 x 11 in",
    width: 8.5,
    height: 11,
    unit: "in",
    bleed: 0.125,
    safeMargin: 0.25,
  },
  {
    slug: "a4-flyer",
    label: "A4 flyer 210 x 297 mm",
    width: 210,
    height: 297,
    unit: "mm",
    bleed: 3,
    safeMargin: 5,
  },
  {
    slug: "square-sticker",
    label: "Square 3 x 3 in",
    width: 3,
    height: 3,
    unit: "in",
    bleed: 0.125,
    safeMargin: 0.125,
  },
];

export const defaultPrintBleedSettings: PrintBleedSettings = {
  ...printBleedPresets[0]!,
  borderTolerance: 245,
  dpi: 300,
};

export function getPrintBleedPreset(slug: string) {
  return printBleedPresets.find((preset) => preset.slug === slug);
}

export function getPrintBleedAcceptValue() {
  return [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/bmp",
    "image/avif",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".gif",
    ".bmp",
    ".avif",
  ].join(",");
}

export function isSupportedPrintBleedFile(
  file: Pick<File, "name" | "size" | "type">
) {
  if (file.size <= 0) return false;
  const mimeType = file.type.toLowerCase();
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  return (
    [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
      "image/bmp",
      "image/avif",
    ].includes(mimeType) ||
    ["png", "jpg", "jpeg", "webp", "gif", "bmp", "avif"].includes(extension)
  );
}

export function createPrintBleedResult(
  input: PrintBleedInput,
  edgePx: EdgeMeasurements = { top: 0, right: 0, bottom: 0, left: 0 }
): PrintBleedResult | null {
  const { imageHeight, imageWidth, settings } = input;
  if (!isPositiveInteger(imageWidth) || !isPositiveInteger(imageHeight)) {
    return null;
  }

  const trimWidthPx = measurementToPixels(
    settings.width,
    settings.unit,
    settings.dpi
  );
  const trimHeightPx = measurementToPixels(
    settings.height,
    settings.unit,
    settings.dpi
  );
  const bleedPx = measurementToPixels(
    settings.bleed,
    settings.unit,
    settings.dpi
  );
  const safeMarginPx = measurementToPixels(
    settings.safeMargin,
    settings.unit,
    settings.dpi
  );
  const expectedFullBleedWidthPx = trimWidthPx + bleedPx * 2;
  const expectedFullBleedHeightPx = trimHeightPx + bleedPx * 2;
  const recommendedCanvasChangePx = {
    width: expectedFullBleedWidthPx - imageWidth,
    height: expectedFullBleedHeightPx - imageHeight,
  };
  const targetRatio = expectedFullBleedWidthPx / expectedFullBleedHeightPx;
  const sourceRatio = imageWidth / imageHeight;
  const aspectDeltaPercent =
    (Math.abs(sourceRatio - targetRatio) / targetRatio) * 100;

  const trimBox = centerBox(imageWidth, imageHeight, trimWidthPx, trimHeightPx);
  const safeZoneBox = {
    x: trimBox.x + safeMarginPx,
    y: trimBox.y + safeMarginPx,
    width: Math.max(0, trimBox.width - safeMarginPx * 2),
    height: Math.max(0, trimBox.height - safeMarginPx * 2),
  };
  const edgeValues = [edgePx.top, edgePx.right, edgePx.bottom, edgePx.left];
  const unevennessPx = Math.max(...edgeValues) - Math.min(...edgeValues);

  const issues = buildIssues({
    aspectDeltaPercent,
    edgePx,
    expectedFullBleedHeightPx,
    expectedFullBleedWidthPx,
    imageHeight,
    imageWidth,
    recommendedCanvasChangePx,
    safeZoneBox,
    settings,
    trimHeightPx,
    trimWidthPx,
    unevennessPx,
  });
  const overallStatus = getWorstStatus(issues);
  const bleedStatus: PrintBleedStatus =
    recommendedCanvasChangePx.width <= 0 &&
    recommendedCanvasChangePx.height <= 0 &&
    aspectDeltaPercent <= 1
      ? "pass"
      : "fail";
  const resultWithoutCopy = {
    aspectDeltaPercent,
    bleedPx,
    border: {
      edgePx,
      tolerance: settings.borderTolerance,
      unevennessPx,
    },
    bleedStatus,
    copyText: "",
    expectedFullBleedHeightPx,
    expectedFullBleedWidthPx,
    fileName: input.fileName || "Unnamed image",
    fileSize: formatBytes(input.fileSize),
    fileType: input.fileType || "Unknown image type",
    imageHeight,
    imageWidth,
    issues,
    overallStatus,
    printHeight: formatMeasurement(settings.height, settings.unit),
    printWidth: formatMeasurement(settings.width, settings.unit),
    recommendedCanvasChangePx,
    safeMarginPx,
    safeZoneBox,
    settings,
    trimBox,
    trimHeightPx,
    trimWidthPx,
  };

  return {
    ...resultWithoutCopy,
    copyText: buildPrintBleedCopyText(resultWithoutCopy),
  };
}

export function measureLightBorderFromImageData(
  imageData: ImageData,
  tolerance = defaultPrintBleedSettings.borderTolerance
): EdgeMeasurements {
  const { data, height, width } = imageData;
  const sampleDepth = Math.min(
    maxEdgeScanPx,
    Math.floor(Math.min(width, height) / 2)
  );

  return {
    top: scanRows(data, width, height, sampleDepth, tolerance, "top"),
    right: scanColumns(data, width, height, sampleDepth, tolerance, "right"),
    bottom: scanRows(data, width, height, sampleDepth, tolerance, "bottom"),
    left: scanColumns(data, width, height, sampleDepth, tolerance, "left"),
  };
}

export function buildPrintBleedCopyText(
  result: Omit<PrintBleedResult, "copyText">
) {
  return [
    `Status: ${formatStatus(result.overallStatus)}`,
    `File: ${result.fileName}`,
    `Source size: ${formatInteger(result.imageWidth)} x ${formatInteger(
      result.imageHeight
    )} px`,
    `Trim size: ${result.printWidth} x ${result.printHeight}`,
    `DPI basis: ${result.settings.dpi} PPI`,
    `Expected full bleed canvas: ${formatInteger(
      result.expectedFullBleedWidthPx
    )} x ${formatInteger(result.expectedFullBleedHeightPx)} px`,
    `Trim box: x ${formatInteger(result.trimBox.x)}, y ${formatInteger(
      result.trimBox.y
    )}, ${formatInteger(result.trimBox.width)} x ${formatInteger(
      result.trimBox.height
    )} px`,
    `Safe zone box: x ${formatInteger(result.safeZoneBox.x)}, y ${formatInteger(
      result.safeZoneBox.y
    )}, ${formatInteger(result.safeZoneBox.width)} x ${formatInteger(
      result.safeZoneBox.height
    )} px`,
    `Bleed per side: ${formatInteger(result.bleedPx)} px`,
    `Safe margin: ${formatInteger(result.safeMarginPx)} px`,
    `Aspect difference: ${result.aspectDeltaPercent.toFixed(2)}%`,
    `Likely light border: top ${formatInteger(
      result.border.edgePx.top
    )} px, right ${formatInteger(
      result.border.edgePx.right
    )} px, bottom ${formatInteger(
      result.border.edgePx.bottom
    )} px, left ${formatInteger(result.border.edgePx.left)} px`,
    `Canvas change needed: width ${formatSignedInteger(
      result.recommendedCanvasChangePx.width
    )} px, height ${formatSignedInteger(
      result.recommendedCanvasChangePx.height
    )} px`,
    `Issues: ${
      result.issues.length > 0
        ? result.issues.map((issue) => issue.message).join("; ")
        : "No blocking bleed or border issues detected"
    }`,
  ].join("\n");
}

export function createPrintBleedJsonReport(result: PrintBleedResult) {
  return JSON.stringify(
    {
      status: result.overallStatus,
      file: {
        name: result.fileName,
        type: result.fileType,
        size: result.fileSize,
        widthPx: result.imageWidth,
        heightPx: result.imageHeight,
      },
      settings: result.settings,
      expectedFullBleedCanvasPx: {
        width: result.expectedFullBleedWidthPx,
        height: result.expectedFullBleedHeightPx,
      },
      boxesPx: {
        trim: result.trimBox,
        safeZone: result.safeZoneBox,
      },
      borderPx: result.border.edgePx,
      recommendedCanvasChangePx: result.recommendedCanvasChangePx,
      issues: result.issues,
    },
    null,
    2
  );
}

export function formatStatus(status: PrintBleedStatus) {
  if (status === "pass") return "Pass";
  if (status === "warning") return "Warning";
  return "Fail";
}

function buildIssues({
  aspectDeltaPercent,
  edgePx,
  expectedFullBleedHeightPx,
  expectedFullBleedWidthPx,
  imageHeight,
  imageWidth,
  recommendedCanvasChangePx,
  safeZoneBox,
  settings,
  trimHeightPx,
  trimWidthPx,
  unevennessPx,
}: {
  aspectDeltaPercent: number;
  edgePx: EdgeMeasurements;
  expectedFullBleedHeightPx: number;
  expectedFullBleedWidthPx: number;
  imageHeight: number;
  imageWidth: number;
  recommendedCanvasChangePx: { height: number; width: number };
  safeZoneBox: PrintBleedBox;
  settings: PrintBleedSettings;
  trimHeightPx: number;
  trimWidthPx: number;
  unevennessPx: number;
}) {
  const issues: PrintBleedIssue[] = [];

  if (
    recommendedCanvasChangePx.width > 0 ||
    recommendedCanvasChangePx.height > 0
  ) {
    issues.push({
      code: "missing-bleed-canvas",
      status: "fail",
      message: `Image is smaller than the full-bleed target of ${formatInteger(
        expectedFullBleedWidthPx
      )} x ${formatInteger(expectedFullBleedHeightPx)} px.`,
    });
  }

  if (aspectDeltaPercent > 1) {
    issues.push({
      code: "aspect-ratio-mismatch",
      status: "fail",
      message: `Image aspect ratio differs from the selected print canvas by ${aspectDeltaPercent.toFixed(
        2
      )}%.`,
    });
  }

  if (imageWidth < trimWidthPx || imageHeight < trimHeightPx) {
    issues.push({
      code: "low-trim-resolution",
      status: "warning",
      message: "Image pixels are below the selected trim size and DPI basis.",
    });
  }

  if (safeZoneBox.width <= 0 || safeZoneBox.height <= 0) {
    issues.push({
      code: "safe-zone-too-large",
      status: "fail",
      message: "Safe-zone margin is larger than the selected trim size.",
    });
  }

  const maxBorderPx = Math.max(
    edgePx.top,
    edgePx.right,
    edgePx.bottom,
    edgePx.left
  );
  if (maxBorderPx > 0) {
    issues.push({
      code: "light-edge-border",
      status:
        maxBorderPx >= Math.max(2, Math.round(settings.dpi * 0.02))
          ? "warning"
          : "pass",
      message: `Likely light or transparent edge border detected up to ${formatInteger(
        maxBorderPx
      )} px.`,
    });
  }

  if (unevennessPx > Math.max(4, Math.round(settings.dpi * 0.015))) {
    issues.push({
      code: "uneven-border",
      status: "warning",
      message: `Likely border is uneven by ${formatInteger(
        unevennessPx
      )} px between edges.`,
    });
  }

  return issues.filter((issue) => issue.status !== "pass");
}

function getWorstStatus(issues: PrintBleedIssue[]): PrintBleedStatus {
  if (issues.some((issue) => issue.status === "fail")) return "fail";
  if (issues.some((issue) => issue.status === "warning")) return "warning";
  return "pass";
}

function centerBox(
  imageWidth: number,
  imageHeight: number,
  width: number,
  height: number
): PrintBleedBox {
  return {
    x: Math.round((imageWidth - width) / 2),
    y: Math.round((imageHeight - height) / 2),
    width,
    height,
  };
}

function measurementToPixels(value: number, unit: PrintBleedUnit, dpi: number) {
  const inches = unit === "mm" ? value * inchPerMillimeter : value;
  return Math.round(inches * dpi);
}

function formatMeasurement(value: number, unit: PrintBleedUnit) {
  return `${formatNumber(value)} ${unit}`;
}

function formatBytes(bytes: number) {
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

function formatInteger(value: number) {
  return value.toLocaleString("en-US");
}

function formatSignedInteger(value: number) {
  return `${value > 0 ? "+" : ""}${formatInteger(value)}`;
}

function formatNumber(value: number) {
  return Number.isInteger(value)
    ? String(value)
    : String(value).replace(/0+$/, "").replace(/\.$/, "");
}

function isPositiveInteger(value: number) {
  return Number.isInteger(value) && value > 0;
}

function scanRows(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  sampleDepth: number,
  tolerance: number,
  side: "top" | "bottom"
) {
  for (let offset = 0; offset < sampleDepth; offset += 1) {
    const y = side === "top" ? offset : height - 1 - offset;
    if (!isLightRow(data, width, y, tolerance)) return offset;
  }
  return sampleDepth;
}

function scanColumns(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  sampleDepth: number,
  tolerance: number,
  side: "left" | "right"
) {
  for (let offset = 0; offset < sampleDepth; offset += 1) {
    const x = side === "left" ? offset : width - 1 - offset;
    if (!isLightColumn(data, width, height, x, tolerance)) return offset;
  }
  return sampleDepth;
}

function isLightRow(
  data: Uint8ClampedArray,
  width: number,
  y: number,
  tolerance: number
) {
  for (let x = 0; x < width; x += 1) {
    if (!isLightPixel(data, (y * width + x) * 4, tolerance)) return false;
  }
  return true;
}

function isLightColumn(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  tolerance: number
) {
  for (let y = 0; y < height; y += 1) {
    if (!isLightPixel(data, (y * width + x) * 4, tolerance)) return false;
  }
  return true;
}

function isLightPixel(
  data: Uint8ClampedArray,
  index: number,
  tolerance: number
) {
  const alpha = data[index + 3] ?? 255;
  if (alpha < 10) return true;
  return (
    (data[index] ?? 0) >= tolerance &&
    (data[index + 1] ?? 0) >= tolerance &&
    (data[index + 2] ?? 0) >= tolerance
  );
}
