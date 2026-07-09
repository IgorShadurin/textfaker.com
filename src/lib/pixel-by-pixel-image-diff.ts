export type PixelImageFileLike = {
  name: string;
  type?: string;
};

export type PixelImageDimensions = {
  height: number;
  width: number;
};

export type PixelDimensionComparison = {
  baseline: PixelImageDimensions;
  changed: PixelImageDimensions;
  heightDelta: number;
  matches: boolean;
  widthDelta: number;
};

export type PixelDiffInput = {
  baselinePixels: Uint8ClampedArray | Uint8Array;
  changedPixels: Uint8ClampedArray | Uint8Array;
  height: number;
  tolerance: number;
  width: number;
};

export type PixelDiffResult = {
  averageChannelDelta: number;
  diffImageData: Uint8ClampedArray;
  exactDifferentPixels: number;
  exactDifferencePercent: number;
  exactIdenticalPixels: number;
  height: number;
  maxChannelDelta: number;
  meanAbsoluteError: number;
  rmse: number;
  tolerance: number;
  toleranceDifferentPixels: number;
  toleranceDifferencePercent: number;
  toleranceIdenticalPixels: number;
  totalPixels: number;
  width: number;
};

export const pixelDiffSupportedFileTypes: {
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

export function getPixelDiffAcceptValue() {
  return pixelDiffSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectPixelDiffFileSupport(file: PixelImageFileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return pixelDiffSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function comparePixelImageDimensions(
  baseline: PixelImageDimensions,
  changed: PixelImageDimensions
): PixelDimensionComparison {
  const widthDelta = changed.width - baseline.width;
  const heightDelta = changed.height - baseline.height;

  return {
    baseline,
    changed,
    heightDelta,
    matches: widthDelta === 0 && heightDelta === 0,
    widthDelta,
  };
}

export function comparePixelImages(input: PixelDiffInput): PixelDiffResult {
  const tolerance = normalizePixelTolerance(input.tolerance);
  const totalPixels = input.width * input.height;
  const expectedLength = totalPixels * 4;

  if (input.width <= 0 || input.height <= 0 || totalPixels <= 0) {
    throw new Error("Image dimensions must contain at least one pixel.");
  }

  if (
    input.baselinePixels.length !== expectedLength ||
    input.changedPixels.length !== expectedLength
  ) {
    throw new Error("Pixel buffers must match the supplied dimensions.");
  }

  let exactDifferentPixels = 0;
  let toleranceDifferentPixels = 0;
  let maxChannelDelta = 0;
  let channelDeltaSum = 0;
  let channelSquareDeltaSum = 0;
  const diffImageData = new Uint8ClampedArray(expectedLength);

  for (let pixelIndex = 0; pixelIndex < totalPixels; pixelIndex += 1) {
    const offset = pixelIndex * 4;
    let pixelExactDifferent = false;
    let pixelToleranceDifferent = false;
    let pixelMaxDelta = 0;

    for (let channel = 0; channel < 4; channel += 1) {
      const baseline = input.baselinePixels[offset + channel] ?? 0;
      const changed = input.changedPixels[offset + channel] ?? 0;
      const delta = Math.abs(changed - baseline);

      if (delta > 0) pixelExactDifferent = true;
      if (delta > tolerance) pixelToleranceDifferent = true;

      pixelMaxDelta = Math.max(pixelMaxDelta, delta);
      maxChannelDelta = Math.max(maxChannelDelta, delta);
      channelDeltaSum += delta;
      channelSquareDeltaSum += delta * delta;
    }

    if (pixelExactDifferent) exactDifferentPixels += 1;
    if (pixelToleranceDifferent) toleranceDifferentPixels += 1;

    writeHeatmapPixel(
      diffImageData,
      offset,
      pixelToleranceDifferent,
      pixelMaxDelta
    );
  }

  const channelCount = totalPixels * 4;
  const exactIdenticalPixels = totalPixels - exactDifferentPixels;
  const toleranceIdenticalPixels = totalPixels - toleranceDifferentPixels;
  const meanAbsoluteError = channelDeltaSum / channelCount;

  return {
    averageChannelDelta: meanAbsoluteError,
    diffImageData,
    exactDifferentPixels,
    exactDifferencePercent: percentage(exactDifferentPixels, totalPixels),
    exactIdenticalPixels,
    height: input.height,
    maxChannelDelta,
    meanAbsoluteError,
    rmse: Math.sqrt(channelSquareDeltaSum / channelCount),
    tolerance,
    toleranceDifferentPixels,
    toleranceDifferencePercent: percentage(
      toleranceDifferentPixels,
      totalPixels
    ),
    toleranceIdenticalPixels,
    totalPixels,
    width: input.width,
  };
}

export function normalizePixelTolerance(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(255, Math.max(0, Math.round(value)));
}

export function formatPixelDiffPercent(value: number) {
  if (!Number.isFinite(value) || value === 0) return "0%";
  if (value < 0.01) return "<0.01%";
  if (value >= 99.995) return "100%";
  return `${value.toFixed(2)}%`;
}

export function formatPixelDiffCount(value: number) {
  return value.toLocaleString("en-US");
}

export function createPixelDiffDownloadName(
  baselineFileName: string,
  changedFileName: string
) {
  const baselineStem = getFileStem(baselineFileName) || "baseline";
  const changedStem = getFileStem(changedFileName) || "changed";
  return `${baselineStem}-vs-${changedStem}-pixel-diff.png`;
}

function writeHeatmapPixel(
  output: Uint8ClampedArray,
  offset: number,
  different: boolean,
  maxDelta: number
) {
  if (!different) {
    output[offset] = 245;
    output[offset + 1] = 245;
    output[offset + 2] = 245;
    output[offset + 3] = 255;
    return;
  }

  const intensity = Math.max(96, Math.min(255, maxDelta));
  output[offset] = 255;
  output[offset + 1] = 255 - intensity;
  output[offset + 2] = 0;
  output[offset + 3] = 255;
}

function percentage(count: number, total: number) {
  return total > 0 ? (count / total) * 100 : 0;
}

function getFileStem(fileName: string) {
  return fileName
    .trim()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}
