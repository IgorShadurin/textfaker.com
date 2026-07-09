import {
  detectImageDimensionsFileSupport,
  getImageDimensionsAcceptValue,
  imageDimensionsSupportedFileTypes,
  type ImageDimensionsFileSupport,
  type ImageDimensionsSupportedFileType,
} from "./image-dimensions-checker";

export type ImageAspectRatioOrientation = "Landscape" | "Portrait" | "Square";

export type ImageAspectRatioCommonMatch = {
  differencePercent: number;
  isExact: boolean;
  label: string;
  ratio: string;
};

export type ImageAspectRatioResult = {
  commonMatch: ImageAspectRatioCommonMatch | null;
  commonMatchLabel: string;
  decimalRatio: string;
  height: number;
  orientation: ImageAspectRatioOrientation;
  ratio: string;
  sourceLabel: string;
  width: number;
};

export type ManualDimensionValidationResult =
  | {
      height: number;
      ok: true;
      width: number;
    }
  | {
      error: string;
      ok: false;
    };

type CommonRatioPreset = {
  decimal: number;
  label: string;
  ratio: string;
};

const commonRatioTolerance = 0.015;

const commonRatios: CommonRatioPreset[] = [
  { decimal: 1, label: "1:1 square", ratio: "1:1" },
  { decimal: 5 / 4, label: "5:4 classic photo", ratio: "5:4" },
  { decimal: 4 / 3, label: "4:3 classic", ratio: "4:3" },
  { decimal: 3 / 2, label: "3:2 photo", ratio: "3:2" },
  { decimal: 16 / 10, label: "16:10 wide", ratio: "16:10" },
  { decimal: 16 / 9, label: "16:9 widescreen", ratio: "16:9" },
  { decimal: 1.91, label: "1.91:1 Open Graph", ratio: "1.91:1" },
  { decimal: 2, label: "2:1 wide", ratio: "2:1" },
  { decimal: 21 / 9, label: "21:9 ultrawide", ratio: "21:9" },
  { decimal: 9 / 16, label: "9:16 vertical", ratio: "9:16" },
  { decimal: 4 / 5, label: "4:5 portrait", ratio: "4:5" },
  { decimal: 2 / 3, label: "2:3 portrait", ratio: "2:3" },
];

export const imageAspectRatioSupportedFileTypes: ImageDimensionsSupportedFileType[] =
  imageDimensionsSupportedFileTypes;

export function getImageAspectRatioAcceptValue() {
  return getImageDimensionsAcceptValue();
}

export function detectImageAspectRatioFileSupport(
  file: Pick<File, "name" | "size" | "type">
): ImageDimensionsFileSupport {
  return detectImageDimensionsFileSupport(file);
}

export function validateManualImageDimensions(
  widthValue: string,
  heightValue: string
): ManualDimensionValidationResult {
  const width = Number(widthValue);
  const height = Number(heightValue);

  if (!widthValue.trim() || !heightValue.trim()) {
    return { ok: false, error: "Enter both width and height." };
  }

  if (!Number.isInteger(width) || !Number.isInteger(height)) {
    return { ok: false, error: "Width and height must be whole pixels." };
  }

  if (width <= 0 || height <= 0) {
    return { ok: false, error: "Width and height must be greater than zero." };
  }

  return { ok: true, width, height };
}

export function createImageAspectRatioResult({
  height,
  sourceLabel = "Manual dimensions",
  width,
}: {
  height: number;
  sourceLabel?: string;
  width: number;
}): ImageAspectRatioResult | null {
  if (!hasValidDimensions(width, height)) return null;

  const ratio = reduceImageAspectRatio(width, height);
  const commonMatch = findCommonAspectRatioMatch(width, height);

  return {
    commonMatch,
    commonMatchLabel: formatCommonAspectRatioMatch(commonMatch),
    decimalRatio: formatImageAspectDecimalRatio(width, height),
    height,
    orientation: getImageAspectRatioOrientation(width, height),
    ratio,
    sourceLabel,
    width,
  };
}

export function reduceImageAspectRatio(width: number, height: number) {
  if (!hasValidDimensions(width, height)) return "Unknown";
  const divisor = greatestCommonDivisor(width, height);
  return `${width / divisor}:${height / divisor}`;
}

export function formatImageAspectDecimalRatio(width: number, height: number) {
  if (!hasValidDimensions(width, height)) return "Unknown";
  const formatted = (width / height)
    .toFixed(4)
    .replace(/0+$/g, "")
    .replace(/\.$/g, "");
  return `${formatted}:1`;
}

export function getImageAspectRatioOrientation(
  width: number,
  height: number
): ImageAspectRatioOrientation {
  if (width === height) return "Square";
  return width > height ? "Landscape" : "Portrait";
}

export function findCommonAspectRatioMatch(
  width: number,
  height: number
): ImageAspectRatioCommonMatch | null {
  if (!hasValidDimensions(width, height)) return null;

  const decimal = width / height;
  const reduced = reduceImageAspectRatio(width, height);
  let closest: (CommonRatioPreset & { difference: number }) | null = null;

  for (const preset of commonRatios) {
    const difference = Math.abs(decimal - preset.decimal);
    if (!closest || difference < closest.difference) {
      closest = { ...preset, difference };
    }
  }

  if (!closest || closest.difference > commonRatioTolerance) return null;

  const differencePercent = (closest.difference / closest.decimal) * 100;

  return {
    differencePercent,
    isExact: reduced === closest.ratio || differencePercent < 0.0001,
    label: closest.label,
    ratio: closest.ratio,
  };
}

export function formatCommonAspectRatioMatch(
  match: ImageAspectRatioCommonMatch | null
) {
  if (!match) return "No close common ratio";
  if (match.isExact) return `Exact ${match.label}`;
  return `Near ${match.label} (${match.differencePercent.toFixed(2)}% difference)`;
}

export function buildImageAspectRatioCopyText(
  result: ImageAspectRatioResult | null
) {
  if (!result) return "";

  return [
    `Aspect ratio: ${result.ratio}`,
    `Width: ${formatInteger(result.width)} px`,
    `Height: ${formatInteger(result.height)} px`,
    `Decimal ratio: ${result.decimalRatio}`,
    `Orientation: ${result.orientation}`,
    `Common ratio match: ${result.commonMatchLabel}`,
    `Source: ${result.sourceLabel}`,
  ].join("\n");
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
