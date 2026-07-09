import {
  imageColorPickerSupportedFileTypes,
  rgbToHex,
  rgbaToCssHsl,
  rgbaToCssRgb,
  rgbaToHsl,
  type ImageColorRgba,
} from "./image-color-picker";

export const dominantColorsExtractorSupportedFileTypes =
  imageColorPickerSupportedFileTypes;

export type DominantColorSwatch = {
  b: number;
  count: number;
  cssHsl: string;
  cssRgb: string;
  g: number;
  hex: string;
  hsl: {
    h: number;
    s: number;
    l: number;
  };
  percentage: number;
  r: number;
  textColor: "#111827" | "#FFFFFF";
};

export type DominantColorExtractionOptions = {
  maxColors?: number;
  minAlpha?: number;
  quantizationBits?: number;
};

type FileLike = {
  name: string;
  type?: string;
};

type ColorBin = {
  b: number;
  count: number;
  g: number;
  key: number;
  r: number;
};

export function getDominantColorsAcceptValue() {
  return dominantColorsExtractorSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectDominantColorsFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return dominantColorsExtractorSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.includes(lowerType)
  );
}

export function extractDominantColorsFromPixels(
  pixels: Uint8ClampedArray,
  options: DominantColorExtractionOptions = {}
): DominantColorSwatch[] {
  const maxColors = clampInteger(options.maxColors ?? 8, 1, 12);
  const minAlpha = clampInteger(options.minAlpha ?? 1, 0, 255);
  const quantizationBits = clampInteger(options.quantizationBits ?? 4, 1, 6);
  const shift = 8 - quantizationBits;
  const bins = new Map<number, ColorBin>();
  let totalCount = 0;

  for (let index = 0; index + 3 < pixels.length; index += 4) {
    const alpha = pixels[index + 3] ?? 0;
    if (alpha < minAlpha) {
      continue;
    }

    const r = pixels[index] ?? 0;
    const g = pixels[index + 1] ?? 0;
    const b = pixels[index + 2] ?? 0;
    const key =
      ((r >> shift) << (quantizationBits * 2)) |
      ((g >> shift) << quantizationBits) |
      (b >> shift);
    const bin = bins.get(key);

    if (bin) {
      bin.r += r;
      bin.g += g;
      bin.b += b;
      bin.count += 1;
    } else {
      bins.set(key, {
        b,
        count: 1,
        g,
        key,
        r,
      });
    }

    totalCount += 1;
  }

  if (totalCount === 0) {
    return [];
  }

  return Array.from(bins.values())
    .sort((left, right) => {
      if (right.count !== left.count) return right.count - left.count;
      return left.key - right.key;
    })
    .slice(0, maxColors)
    .map((bin) => {
      const color: ImageColorRgba = {
        a: 255,
        b: Math.round(bin.b / bin.count),
        g: Math.round(bin.g / bin.count),
        r: Math.round(bin.r / bin.count),
      };
      const hsl = rgbaToHsl(color);

      return {
        b: color.b,
        count: bin.count,
        cssHsl: rgbaToCssHsl(color),
        cssRgb: rgbaToCssRgb(color),
        g: color.g,
        hex: rgbToHex(color),
        hsl: {
          h: hsl.h,
          s: hsl.s,
          l: hsl.l,
        },
        percentage: Number(((bin.count / totalCount) * 100).toFixed(1)),
        r: color.r,
        textColor: getReadableTextColor(color),
      };
    });
}

function getReadableTextColor({ r, g, b }: ImageColorRgba) {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  const luminance =
    (linear[0] ?? 0) * 0.2126 +
    (linear[1] ?? 0) * 0.7152 +
    (linear[2] ?? 0) * 0.0722;

  return luminance > 0.45 ? "#111827" : "#FFFFFF";
}

function clampInteger(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(Math.max(Math.round(value), min), max);
}
