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

export type AlphaChannelMask = {
  data: Uint8ClampedArray;
  hasUsefulAlpha: boolean;
};

export type AlphaChannelExtraction = {
  analysis: ImageTransparencyAnalysis;
  containerInfo: ImageTransparencyContainerInfo;
  mask: AlphaChannelMask;
};

export const alphaChannelSupportedFileTypes =
  imageTransparencySupportedFileTypes;

export function getAlphaChannelAcceptValue() {
  return getImageTransparencyAcceptValue();
}

export function detectAlphaChannelFileSupport(file: File) {
  return detectImageTransparencyFileSupport(file);
}

export function extractAlphaChannel(
  pixels: Uint8ClampedArray | Uint8Array,
  totalPixels?: number
): Pick<AlphaChannelExtraction, "analysis" | "mask"> {
  const analysis = analyzeImageTransparency(pixels, totalPixels);
  const mask = createAlphaMaskImageData(pixels);

  return {
    analysis,
    mask,
  };
}

export function extractAlphaChannelWithContainerInfo(input: {
  buffer: ArrayBuffer;
  fileName: string;
  fileType: string;
  pixels: Uint8ClampedArray | Uint8Array;
  totalPixels?: number;
}): AlphaChannelExtraction {
  const extracted = extractAlphaChannel(input.pixels, input.totalPixels);

  return {
    ...extracted,
    containerInfo: parseTransparencyContainerInfo(
      input.buffer,
      input.fileType,
      input.fileName
    ),
  };
}

export function createAlphaMaskImageData(
  pixels: Uint8ClampedArray | Uint8Array
): AlphaChannelMask {
  if (pixels.length % 4 !== 0) {
    throw new Error("Pixel data must be RGBA bytes.");
  }

  const mask = new Uint8ClampedArray(pixels.length);
  let hasUsefulAlpha = false;

  for (let index = 0; index < pixels.length; index += 4) {
    const alpha = pixels[index + 3] ?? 255;
    mask[index] = alpha;
    mask[index + 1] = alpha;
    mask[index + 2] = alpha;
    mask[index + 3] = 255;

    if (alpha !== 255) {
      hasUsefulAlpha = true;
    }
  }

  return {
    data: mask,
    hasUsefulAlpha,
  };
}

export function formatAlphaChannelPercent(value: number) {
  return formatTransparencyPercent(value);
}

export function formatAlphaChannelCount(value: number) {
  return formatTransparencyCount(value);
}
