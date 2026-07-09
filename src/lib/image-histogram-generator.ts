export type HistogramChannel = "red" | "green" | "blue" | "luminance";

export type HistogramStats = {
  clippingHigh: number;
  clippingLow: number;
  maxOccupiedBin: number | null;
  mean: number;
  median: number;
  minOccupiedBin: number | null;
  peakBin: number;
  peakCount: number;
};

export type ImageHistogramResult = {
  bins: Record<HistogramChannel, number[]>;
  stats: Record<HistogramChannel, HistogramStats>;
  totalPixels: number;
};

export const imageHistogramSupportedFileTypes: {
  extension: string;
  inputMimeTypes: string[];
  label: string;
}[] = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg", "image/pjpeg"],
    label: "JPEG image",
  },
  {
    extension: ".jpeg",
    inputMimeTypes: ["image/jpeg", "image/pjpeg"],
    label: "JPEG image",
  },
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

export function getImageHistogramAcceptValue() {
  return imageHistogramSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectImageHistogramFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return imageHistogramSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function calculateImageHistogram(
  pixels: Uint8ClampedArray
): ImageHistogramResult | null {
  const totalPixels = Math.floor(pixels.length / 4);
  if (totalPixels === 0) return null;

  const bins: Record<HistogramChannel, number[]> = {
    red: createBins(),
    green: createBins(),
    blue: createBins(),
    luminance: createBins(),
  };

  for (let index = 0; index + 3 < pixels.length; index += 4) {
    const red = pixels[index] ?? 0;
    const green = pixels[index + 1] ?? 0;
    const blue = pixels[index + 2] ?? 0;
    const luminance = calculateSrgbLuminanceByte(red, green, blue);

    bins.red[red] += 1;
    bins.green[green] += 1;
    bins.blue[blue] += 1;
    bins.luminance[luminance] += 1;
  }

  return {
    bins,
    stats: {
      red: calculateStats(bins.red, totalPixels),
      green: calculateStats(bins.green, totalPixels),
      blue: calculateStats(bins.blue, totalPixels),
      luminance: calculateStats(bins.luminance, totalPixels),
    },
    totalPixels,
  };
}

export function buildHistogramCsv(result: ImageHistogramResult) {
  const rows = [
    [
      "bin",
      "red_count",
      "green_count",
      "blue_count",
      "luminance_count",
      "red_percent",
      "green_percent",
      "blue_percent",
      "luminance_percent",
    ],
  ];

  for (let bin = 0; bin <= 255; bin += 1) {
    rows.push([
      String(bin),
      String(result.bins.red[bin] ?? 0),
      String(result.bins.green[bin] ?? 0),
      String(result.bins.blue[bin] ?? 0),
      String(result.bins.luminance[bin] ?? 0),
      formatPercent(result.bins.red[bin] ?? 0, result.totalPixels),
      formatPercent(result.bins.green[bin] ?? 0, result.totalPixels),
      formatPercent(result.bins.blue[bin] ?? 0, result.totalPixels),
      formatPercent(result.bins.luminance[bin] ?? 0, result.totalPixels),
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

export function buildHistogramCopyText(
  result: ImageHistogramResult,
  metadata: { fileName: string; height: number; width: number }
) {
  const lines = [
    `File: ${metadata.fileName}`,
    `Dimensions: ${metadata.width} x ${metadata.height} px`,
    `Total pixels: ${result.totalPixels}`,
    "Luminance: WCAG sRGB relative luminance mapped to 0-255",
    "",
    "Channel stats:",
    ...(["red", "green", "blue", "luminance"] as HistogramChannel[]).map(
      (channel) => {
        const stats = result.stats[channel];
        return `${formatChannelLabel(channel)}: mean ${stats.mean.toFixed(
          2
        )}, median ${stats.median}, peak bin ${stats.peakBin} (${
          stats.peakCount
        }), clipping low ${stats.clippingLow}, clipping high ${
          stats.clippingHigh
        }`;
      }
    ),
    "",
    buildHistogramCsv(result),
  ];

  return lines.join("\n");
}

export function formatHistogramDownloadName(fileName: string) {
  const base = fileName.replace(/\.[^.]+$/, "").trim() || "image";
  return `${base}-histogram.csv`;
}

function createBins() {
  return Array.from({ length: 256 }, () => 0);
}

function calculateStats(bins: number[], totalPixels: number): HistogramStats {
  let weightedSum = 0;
  let cumulative = 0;
  let median = 0;
  let minOccupiedBin: number | null = null;
  let maxOccupiedBin: number | null = null;
  let peakBin = 0;
  let peakCount = 0;
  const medianTarget = Math.ceil(totalPixels / 2);

  for (let bin = 0; bin <= 255; bin += 1) {
    const count = bins[bin] ?? 0;
    if (count === 0) continue;

    weightedSum += bin * count;
    cumulative += count;

    if (minOccupiedBin === null) minOccupiedBin = bin;
    maxOccupiedBin = bin;

    if (count > peakCount) {
      peakBin = bin;
      peakCount = count;
    }

    if (median === 0 && cumulative >= medianTarget) {
      median = bin;
    }
  }

  return {
    clippingHigh: bins[255] ?? 0,
    clippingLow: bins[0] ?? 0,
    maxOccupiedBin,
    mean: weightedSum / totalPixels,
    median,
    minOccupiedBin,
    peakBin,
    peakCount,
  };
}

function calculateSrgbLuminanceByte(red: number, green: number, blue: number) {
  const luminance =
    0.2126 * toLinearSrgb(red) +
    0.7152 * toLinearSrgb(green) +
    0.0722 * toLinearSrgb(blue);

  return Math.round(Math.min(Math.max(luminance, 0), 1) * 255);
}

function toLinearSrgb(value: number) {
  const normalized = value / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function formatPercent(count: number, totalPixels: number) {
  return ((count / totalPixels) * 100).toFixed(6);
}

function escapeCsvCell(value: string) {
  if (!/[",\n\r]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

function formatChannelLabel(channel: HistogramChannel) {
  return channel === "red"
    ? "Red"
    : channel === "green"
    ? "Green"
    : channel === "blue"
    ? "Blue"
    : "Luminance";
}
