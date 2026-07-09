export type PerceptualHashAlgorithm = "phash" | "ahash" | "dhash";

export type ImageHashValue = {
  algorithm: PerceptualHashAlgorithm;
  bitLength: number;
  description: string;
  hex: string;
  label: string;
};

export type PerceptualHashResult = {
  hashes: ImageHashValue[];
};

export type HammingDistanceResult =
  | {
      ok: true;
      bitLength: number;
      distance: number;
      percentDifferent: number;
      guidance: string;
    }
  | {
      ok: false;
      error: string;
    };

export const perceptualHashSupportedFileTypes: {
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

export function getPerceptualHashAcceptValue() {
  return perceptualHashSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectPerceptualHashFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return perceptualHashSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function generatePerceptualHashes(
  pixels: Uint8ClampedArray,
  width: number,
  height: number
): PerceptualHashResult {
  if (!Number.isInteger(width) || !Number.isInteger(height)) {
    throw new Error("Image dimensions must be whole pixels.");
  }

  if (width <= 0 || height <= 0) {
    throw new Error("Image dimensions must be greater than zero.");
  }

  if (pixels.length < width * height * 4) {
    throw new Error("Pixel data is shorter than the image dimensions require.");
  }

  return {
    hashes: [
      {
        algorithm: "phash",
        bitLength: 64,
        description: "DCT-style visual similarity hash",
        hex: bitsToHex(createPHashBits(pixels, width, height)),
        label: "pHash-style",
      },
      {
        algorithm: "ahash",
        bitLength: 64,
        description: "Average luminance hash",
        hex: bitsToHex(createAHashBits(pixels, width, height)),
        label: "Average hash",
      },
      {
        algorithm: "dhash",
        bitLength: 64,
        description: "Neighbor difference hash",
        hex: bitsToHex(createDHashBits(pixels, width, height)),
        label: "Difference hash",
      },
    ],
  };
}

export function compareHexHashes(
  firstHash: string,
  secondHash: string
): HammingDistanceResult {
  const first = normalizeHexHash(firstHash);
  const second = normalizeHexHash(secondHash);

  if (!first || !second) {
    return { ok: false, error: "Enter two hexadecimal hashes to compare." };
  }

  if (!isHex(first) || !isHex(second)) {
    return { ok: false, error: "Hashes can contain only 0-9 and A-F." };
  }

  if (first.length !== second.length) {
    return {
      ok: false,
      error: "Compare hashes from the same algorithm and bit length.",
    };
  }

  const distance = hammingDistanceHex(first, second);
  const bitLength = first.length * 4;
  const percentDifferent = (distance / bitLength) * 100;

  return {
    ok: true,
    bitLength,
    distance,
    guidance: getHammingGuidance(distance, bitLength),
    percentDifferent,
  };
}

export function createPerceptualHashCopyText(input: {
  compare?: HammingDistanceResult | null;
  fileName: string;
  fileSize: string;
  hashes: ImageHashValue[];
  height: number;
  mimeType: string;
  width: number;
}) {
  const lines = [
    `File: ${input.fileName}`,
    `Type: ${input.mimeType}`,
    `Size: ${input.fileSize}`,
    `Dimensions: ${input.width} x ${input.height}px`,
    ...input.hashes.flatMap((hash) => [
      `${hash.label} (${hash.bitLength}-bit): ${hash.hex}`,
      `${hash.label} use: ${hash.description}`,
    ]),
    "Compare guidance: Use Hamming distance only between hashes from the same algorithm and bit length.",
  ];

  if (input.compare?.ok) {
    lines.push(
      `Hamming distance: ${input.compare.distance} of ${input.compare.bitLength} bits`,
      `Percent different: ${input.compare.percentDifferent.toFixed(1)}%`,
      `Distance guidance: ${input.compare.guidance}`
    );
  }

  return lines.join("\n");
}

function createAHashBits(
  pixels: Uint8ClampedArray,
  width: number,
  height: number
) {
  const luminance = resizeToLuminance(pixels, width, height, 8, 8);
  const average =
    luminance.reduce((sum, value) => sum + value, 0) / luminance.length;
  return luminance.map((value) => value >= average);
}

function createDHashBits(
  pixels: Uint8ClampedArray,
  width: number,
  height: number
) {
  const luminance = resizeToLuminance(pixels, width, height, 9, 8);
  const bits: boolean[] = [];

  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      bits.push(luminance[y * 9 + x]! > luminance[y * 9 + x + 1]!);
    }
  }

  return bits;
}

function createPHashBits(
  pixels: Uint8ClampedArray,
  width: number,
  height: number
) {
  const size = 32;
  const lowFrequencySize = 8;
  const luminance = resizeToLuminance(pixels, width, height, size, size);
  const coefficients: number[] = [];

  for (let v = 0; v < lowFrequencySize; v += 1) {
    for (let u = 0; u < lowFrequencySize; u += 1) {
      coefficients.push(dctCoefficient(luminance, size, u, v));
    }
  }

  const median = medianNumber(coefficients.slice(1));
  return coefficients.map((coefficient) => coefficient >= median);
}

function resizeToLuminance(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  targetWidth: number,
  targetHeight: number
) {
  const values: number[] = [];

  for (let y = 0; y < targetHeight; y += 1) {
    const sourceY = Math.min(
      height - 1,
      Math.floor(((y + 0.5) * height) / targetHeight)
    );

    for (let x = 0; x < targetWidth; x += 1) {
      const sourceX = Math.min(
        width - 1,
        Math.floor(((x + 0.5) * width) / targetWidth)
      );
      const index = (sourceY * width + sourceX) * 4;
      const alpha = (pixels[index + 3] ?? 255) / 255;
      const red = blendOnWhite(pixels[index] ?? 0, alpha);
      const green = blendOnWhite(pixels[index + 1] ?? 0, alpha);
      const blue = blendOnWhite(pixels[index + 2] ?? 0, alpha);
      values.push(0.299 * red + 0.587 * green + 0.114 * blue);
    }
  }

  return values;
}

function blendOnWhite(channel: number, alpha: number) {
  return channel * alpha + 255 * (1 - alpha);
}

function dctCoefficient(values: number[], size: number, u: number, v: number) {
  let sum = 0;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      sum +=
        values[y * size + x]! *
        Math.cos(((2 * x + 1) * u * Math.PI) / (2 * size)) *
        Math.cos(((2 * y + 1) * v * Math.PI) / (2 * size));
    }
  }

  const cu = u === 0 ? 1 / Math.sqrt(2) : 1;
  const cv = v === 0 ? 1 / Math.sqrt(2) : 1;
  return 0.25 * cu * cv * sum;
}

function bitsToHex(bits: boolean[]) {
  let output = "";

  for (let index = 0; index < bits.length; index += 4) {
    const value =
      (bits[index] ? 8 : 0) +
      (bits[index + 1] ? 4 : 0) +
      (bits[index + 2] ? 2 : 0) +
      (bits[index + 3] ? 1 : 0);
    output += value.toString(16);
  }

  return output.toUpperCase();
}

function medianNumber(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 1) {
    return sorted[middle] ?? 0;
  }

  return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

function normalizeHexHash(value: string) {
  return value.trim().replace(/^0x/i, "").replace(/\s+/g, "").toUpperCase();
}

function isHex(value: string) {
  return /^[0-9A-F]+$/.test(value);
}

function hammingDistanceHex(first: string, second: string) {
  let distance = 0;

  for (let index = 0; index < first.length; index += 1) {
    const xor =
      Number.parseInt(first[index]!, 16) ^ Number.parseInt(second[index]!, 16);
    distance += bitCount4(xor);
  }

  return distance;
}

function bitCount4(value: number) {
  return (
    ((value >> 3) & 1) + ((value >> 2) & 1) + ((value >> 1) & 1) + (value & 1)
  );
}

function getHammingGuidance(distance: number, bitLength: number) {
  const normalized = distance / bitLength;

  if (distance === 0) {
    return "Identical hash values for this algorithm and size.";
  }

  if (bitLength === 64 && distance <= 5) {
    return "Very close for a 64-bit perceptual hash; review as a likely near-duplicate.";
  }

  if (normalized <= 0.15) {
    return "Relatively close, but confirm visually and tune thresholds with your own images.";
  }

  if (normalized <= 0.35) {
    return "Possibly related after edits, crops, or filters, but not a near-duplicate by default.";
  }

  return "Far apart for this hash size; treat as visually different unless your dataset proves otherwise.";
}
