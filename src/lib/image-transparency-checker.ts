import {
  commonToolRepairRecommendations,
  type ToolRepairRecommendation,
  uniqueToolRepairRecommendations,
} from "./tool-repair-recommendations";

export type TransparencyAlphaEvidence = {
  label: string;
  value: string;
};

export type ImageTransparencyCounts = {
  totalPixels: number;
  fullyTransparentPixels: number;
  semiTransparentPixels: number;
  opaquePixels: number;
};

export type ImageTransparencyAnalysis = ImageTransparencyCounts & {
  hasTransparentPixels: boolean;
  hasSemiTransparentPixels: boolean;
  hasFullyTransparentPixels: boolean;
  transparentPercent: number;
  semiTransparentPercent: number;
  opaquePercent: number;
  transparencySummary: string;
};

export type ImageTransparencyContainerInfo = {
  hasAlphaChannel: boolean | null;
  evidence: TransparencyAlphaEvidence[];
  notes: string[];
};

export const imageTransparencySupportedFileTypes = [
  {
    extension: ".png",
    label: "PNG",
    notes: "Supports alpha channels and tRNS transparency.",
  },
  {
    extension: ".webp",
    label: "WebP",
    notes: "Can include optional alpha data.",
  },
  {
    extension: ".avif",
    label: "AVIF",
    notes: "Browser-decoded RGBA pixels are checked when supported.",
  },
  {
    extension: ".gif",
    label: "GIF",
    notes: "Browser decoding checks the displayed frame.",
  },
  {
    extension: ".jpg",
    label: "JPEG",
    notes: "Standard JPEG decodes as opaque.",
  },
  {
    extension: ".bmp",
    label: "BMP",
    notes: "Browser-decoded pixels are checked when supported.",
  },
] as const;

const supportedMimeTypes = new Set([
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/bmp",
]);

const supportedExtensions: Set<string> = new Set(
  imageTransparencySupportedFileTypes.map((type) => type.extension)
);

export function getImageTransparencyAcceptValue() {
  return [
    ...supportedMimeTypes,
    ...Array.from(supportedExtensions),
    ".jpeg",
  ].join(",");
}

export function detectImageTransparencyFileSupport(file: File) {
  const mimeType = file.type.toLowerCase();
  const fileName = file.name.toLowerCase();
  const extension = fileName.includes(".")
    ? `.${fileName.split(".").pop() ?? ""}`
    : "";

  return (
    supportedMimeTypes.has(mimeType) ||
    supportedExtensions.has(extension) ||
    extension === ".jpeg"
  );
}

export function analyzeImageTransparency(
  pixels: Uint8ClampedArray | Uint8Array,
  totalPixels?: number
): ImageTransparencyAnalysis {
  if (pixels.length % 4 !== 0) {
    throw new Error("Pixel data must be RGBA bytes.");
  }

  const expectedPixels = totalPixels ?? pixels.length / 4;
  if (expectedPixels <= 0) {
    throw new Error("Pixel data must contain at least one pixel.");
  }

  let fullyTransparentPixels = 0;
  let semiTransparentPixels = 0;
  let opaquePixels = 0;

  for (let index = 3; index < pixels.length; index += 4) {
    const alpha = pixels[index] ?? 255;

    if (alpha === 0) {
      fullyTransparentPixels += 1;
    } else if (alpha === 255) {
      opaquePixels += 1;
    } else {
      semiTransparentPixels += 1;
    }
  }

  const transparentPixels = fullyTransparentPixels + semiTransparentPixels;
  const transparentPercent = (transparentPixels / expectedPixels) * 100;
  const semiTransparentPercent = (semiTransparentPixels / expectedPixels) * 100;
  const opaquePercent = (opaquePixels / expectedPixels) * 100;

  return {
    totalPixels: expectedPixels,
    fullyTransparentPixels,
    semiTransparentPixels,
    opaquePixels,
    hasTransparentPixels: transparentPixels > 0,
    hasSemiTransparentPixels: semiTransparentPixels > 0,
    hasFullyTransparentPixels: fullyTransparentPixels > 0,
    transparentPercent,
    semiTransparentPercent,
    opaquePercent,
    transparencySummary: createTransparencySummary(
      fullyTransparentPixels,
      semiTransparentPixels
    ),
  };
}

export function createTransparencySummary(
  fullyTransparentPixels: number,
  semiTransparentPixels: number
) {
  if (fullyTransparentPixels > 0 && semiTransparentPixels > 0) {
    return "Transparent pixels found, including fully transparent areas and semi-transparent edge pixels.";
  }

  if (fullyTransparentPixels > 0) {
    return "Fully transparent pixels found.";
  }

  if (semiTransparentPixels > 0) {
    return "Semi-transparent pixels found.";
  }

  return "No transparent pixels found; every decoded pixel is fully opaque.";
}

export function formatTransparencyPercent(value: number) {
  if (!Number.isFinite(value)) return "0%";
  if (value === 0) return "0%";
  if (value < 0.01) return "<0.01%";
  if (value >= 99.995) return "100%";
  return `${value.toFixed(2)}%`;
}

export function formatTransparencyCount(value: number) {
  return value.toLocaleString("en-US");
}

export function getImageTransparencyRepairRecommendations(
  analysis: ImageTransparencyAnalysis
): ToolRepairRecommendation[] {
  if (!analysis.hasTransparentPixels) return [];

  return uniqueToolRepairRecommendations([
    commonToolRepairRecommendations.removeAlphaChannel,
    commonToolRepairRecommendations.transparentMarginTrimmer,
    commonToolRepairRecommendations.alphaChannelExtractor,
  ]);
}

export function parseTransparencyContainerInfo(
  buffer: ArrayBuffer,
  mimeType: string,
  fileName: string
): ImageTransparencyContainerInfo {
  const lowerName = fileName.toLowerCase();
  const lowerMime = mimeType.toLowerCase();
  const bytes = new Uint8Array(buffer);

  if (lowerMime === "image/png" || lowerName.endsWith(".png")) {
    return parsePngTransparencyInfo(bytes);
  }

  if (lowerMime === "image/webp" || lowerName.endsWith(".webp")) {
    return parseWebpTransparencyInfo(bytes);
  }

  if (
    lowerMime === "image/jpeg" ||
    lowerName.endsWith(".jpg") ||
    lowerName.endsWith(".jpeg")
  ) {
    return {
      hasAlphaChannel: false,
      evidence: [{ label: "Container", value: "Standard JPEG has no alpha." }],
      notes: [
        "If this file was expected to have a transparent background, export it as PNG, WebP, or AVIF with transparency.",
      ],
    };
  }

  return {
    hasAlphaChannel: null,
    evidence: [
      {
        label: "Container",
        value: "Alpha support is inferred from decoded pixels for this format.",
      },
    ],
    notes: [
      "Browser decoding exposes the rendered RGBA pixels, but this tool does not parse alpha-support metadata for this container.",
    ],
  };
}

function parsePngTransparencyInfo(
  bytes: Uint8Array
): ImageTransparencyContainerInfo {
  if (
    bytes.length < 33 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47
  ) {
    return unknownContainer("PNG signature was not readable.");
  }

  const colorType = bytes[25];
  const evidence: TransparencyAlphaEvidence[] = [
    { label: "PNG color type", value: describePngColorType(colorType) },
  ];
  let hasTransparencyChunk = false;
  let offset = 8;

  while (offset + 12 <= bytes.length) {
    const length = readUint32(bytes, offset);
    const type = readAscii(bytes, offset + 4, 4);
    if (type === "tRNS") {
      hasTransparencyChunk = true;
      break;
    }
    offset += 12 + length;
  }

  if (hasTransparencyChunk) {
    evidence.push({
      label: "PNG transparency chunk",
      value: "tRNS chunk present.",
    });
  }

  const hasAlphaChannel = colorType === 4 || colorType === 6;

  return {
    hasAlphaChannel: hasAlphaChannel || hasTransparencyChunk,
    evidence,
    notes: hasTransparencyChunk
      ? [
          "PNG tRNS transparency can decode into alpha even without a full RGBA color type.",
        ]
      : [],
  };
}

function parseWebpTransparencyInfo(
  bytes: Uint8Array
): ImageTransparencyContainerInfo {
  if (
    bytes.length < 16 ||
    readAscii(bytes, 0, 4) !== "RIFF" ||
    readAscii(bytes, 8, 4) !== "WEBP"
  ) {
    return unknownContainer("WebP RIFF signature was not readable.");
  }

  const evidence: TransparencyAlphaEvidence[] = [];
  let hasAlphaChannel = false;
  let offset = 12;

  while (offset + 8 <= bytes.length) {
    const chunkType = readAscii(bytes, offset, 4);
    const chunkLength = readUint32LE(bytes, offset + 4);

    if (chunkType === "VP8X" && offset + 9 < bytes.length) {
      const featureFlags = bytes[offset + 8] ?? 0;
      const hasAlphaFlag = (featureFlags & 0x10) !== 0;
      hasAlphaChannel = hasAlphaChannel || hasAlphaFlag;
      evidence.push({
        label: "WebP VP8X alpha flag",
        value: hasAlphaFlag ? "Present." : "Not present.",
      });
    }

    if (chunkType === "ALPH") {
      hasAlphaChannel = true;
      evidence.push({ label: "WebP ALPH chunk", value: "Present." });
    }

    offset += 8 + chunkLength + (chunkLength % 2);
  }

  if (evidence.length === 0) {
    evidence.push({
      label: "WebP container",
      value: "No alpha-specific chunk was found in the lightweight scan.",
    });
  }

  return {
    hasAlphaChannel,
    evidence,
    notes: [],
  };
}

function unknownContainer(value: string): ImageTransparencyContainerInfo {
  return {
    hasAlphaChannel: null,
    evidence: [{ label: "Container", value }],
    notes: [],
  };
}

function describePngColorType(colorType: number | undefined) {
  switch (colorType) {
    case 0:
      return "0 - grayscale, no full alpha channel.";
    case 2:
      return "2 - truecolor RGB, no full alpha channel.";
    case 3:
      return "3 - indexed color, no full alpha channel.";
    case 4:
      return "4 - grayscale with alpha.";
    case 6:
      return "6 - truecolor RGB with alpha.";
    default:
      return `${colorType ?? "Unknown"} - unrecognized PNG color type.`;
  }
}

function readUint32(bytes: Uint8Array, offset: number) {
  return (
    ((bytes[offset] ?? 0) * 0x1000000 +
      ((bytes[offset + 1] ?? 0) << 16) +
      ((bytes[offset + 2] ?? 0) << 8) +
      (bytes[offset + 3] ?? 0)) >>>
    0
  );
}

function readUint32LE(bytes: Uint8Array, offset: number) {
  return (
    ((bytes[offset] ?? 0) |
      ((bytes[offset + 1] ?? 0) << 8) |
      ((bytes[offset + 2] ?? 0) << 16) |
      ((bytes[offset + 3] ?? 0) << 24)) >>>
    0
  );
}

function readAscii(bytes: Uint8Array, offset: number, length: number) {
  let value = "";
  for (let index = 0; index < length; index += 1) {
    value += String.fromCharCode(bytes[offset + index] ?? 0);
  }
  return value;
}
