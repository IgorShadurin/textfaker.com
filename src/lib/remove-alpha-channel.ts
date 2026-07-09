import {
  analyzeImageTransparency,
  detectImageTransparencyFileSupport,
  formatTransparencyCount,
  formatTransparencyPercent,
  getImageTransparencyAcceptValue,
  imageTransparencySupportedFileTypes,
  parseTransparencyContainerInfo,
  type ImageTransparencyAnalysis,
  type ImageTransparencyContainerInfo,
} from "./image-transparency-checker";

export type RemoveAlphaOutputFormat = "image/png" | "image/jpeg";

export type RemoveAlphaMatteColor = {
  b: number;
  g: number;
  hex: string;
  r: number;
};

export type RemoveAlphaFlattenedImage = {
  data: Uint8ClampedArray;
  hasUsefulAlpha: boolean;
  matte: RemoveAlphaMatteColor;
};

export type RemoveAlphaResult = {
  analysis: ImageTransparencyAnalysis;
  containerInfo: ImageTransparencyContainerInfo;
  flattened: RemoveAlphaFlattenedImage;
};

export const removeAlphaSupportedFileTypes =
  imageTransparencySupportedFileTypes;

export function getRemoveAlphaAcceptValue() {
  return getImageTransparencyAcceptValue();
}

export function detectRemoveAlphaFileSupport(file: File) {
  return detectImageTransparencyFileSupport(file);
}

export function removeAlphaChannel(input: {
  buffer: ArrayBuffer;
  fileName: string;
  fileType: string;
  matteColor: string;
  pixels: Uint8ClampedArray | Uint8Array;
  totalPixels?: number;
}): RemoveAlphaResult {
  const analysis = analyzeImageTransparency(input.pixels, input.totalPixels);
  const flattened = compositeAlphaOverMatte(input.pixels, input.matteColor);

  return {
    analysis,
    containerInfo: parseTransparencyContainerInfo(
      input.buffer,
      input.fileType,
      input.fileName
    ),
    flattened,
  };
}

export function compositeAlphaOverMatte(
  pixels: Uint8ClampedArray | Uint8Array,
  matteColor: string
): RemoveAlphaFlattenedImage {
  if (pixels.length % 4 !== 0) {
    throw new Error("Pixel data must be RGBA bytes.");
  }

  const matte = parseRemoveAlphaMatteColor(matteColor);
  const data = new Uint8ClampedArray(pixels.length);
  let hasUsefulAlpha = false;

  for (let index = 0; index < pixels.length; index += 4) {
    const alpha = pixels[index + 3] ?? 255;
    const alphaRatio = alpha / 255;
    const inverseAlpha = 1 - alphaRatio;

    data[index] = Math.round(
      (pixels[index] ?? 0) * alphaRatio + matte.r * inverseAlpha
    );
    data[index + 1] = Math.round(
      (pixels[index + 1] ?? 0) * alphaRatio + matte.g * inverseAlpha
    );
    data[index + 2] = Math.round(
      (pixels[index + 2] ?? 0) * alphaRatio + matte.b * inverseAlpha
    );
    data[index + 3] = 255;

    if (alpha !== 255) {
      hasUsefulAlpha = true;
    }
  }

  return {
    data,
    hasUsefulAlpha,
    matte,
  };
}

export function parseRemoveAlphaMatteColor(
  value: string
): RemoveAlphaMatteColor {
  const trimmed = value.trim();
  const match = trimmed.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);

  if (!match) {
    throw new Error("Use a valid HEX matte color such as #ffffff.");
  }

  const raw = match[1]!;
  const expanded =
    raw.length === 3
      ? raw
          .split("")
          .map((character) => character + character)
          .join("")
      : raw;
  const hex = `#${expanded.toLowerCase()}`;

  return {
    b: Number.parseInt(expanded.slice(4, 6), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    hex,
    r: Number.parseInt(expanded.slice(0, 2), 16),
  };
}

export function createRemoveAlphaDownloadName(
  fileName: string,
  outputFormat: RemoveAlphaOutputFormat
) {
  const extension = outputFormat === "image/jpeg" ? "jpg" : "png";
  const cleanName = fileName.trim() || "image";
  const dotIndex = cleanName.lastIndexOf(".");
  const stem = dotIndex > 0 ? cleanName.slice(0, dotIndex) : cleanName;
  return `${stem}-opaque.${extension}`;
}

export function formatRemoveAlphaOutputFormat(format: RemoveAlphaOutputFormat) {
  return format === "image/jpeg" ? "JPEG" : "PNG";
}

export function formatRemoveAlphaCount(value: number) {
  return formatTransparencyCount(value);
}

export function formatRemoveAlphaPercent(value: number) {
  return formatTransparencyPercent(value);
}
