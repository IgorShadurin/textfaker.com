export type ImageFormatConverterTargetMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/avif";

export type ImageFormatConverterSourceType = {
  extension: string;
  inputMimeTypes: string[];
  label: string;
};

export type ImageFormatConverterTargetFormat = {
  extension: ".png" | ".jpg" | ".webp" | ".avif";
  label: string;
  mimeType: ImageFormatConverterTargetMimeType;
  supportsQuality: boolean;
  notes: string;
};

export type ImageFormatConverterOutputContract = {
  fileName: string;
  format: ImageFormatConverterTargetFormat;
  mimeType: ImageFormatConverterTargetMimeType;
};

export type ImageFormatConverterValidationInput = {
  blobSize: number;
  decodedHeight: number;
  decodedWidth: number;
  expectedExtension: string;
  expectedHeight: number;
  expectedMimeType: string;
  expectedWidth: number;
  fileName: string;
  outputMimeType: string;
};

export type ImageFormatConverterValidation = {
  extensionMatches: boolean;
  hasBlob: boolean;
  heightMatches: boolean;
  mimeMatches: boolean;
  ok: boolean;
  widthMatches: boolean;
};

export type ImageFormatConverterCopySummary = {
  blobGenerated: boolean;
  convertedSize: number;
  dimensions: {
    height: number;
    width: number;
  };
  fileName: string;
  matteColor?: string;
  originalFileName: string;
  originalSize: number;
  outputExtension: string;
  outputMimeType: string;
  quality?: number;
  targetFormat: string;
  toolName?: string;
};

type FileLike = Pick<File, "name" | "type" | "size">;

export const imageFormatConverterSourceTypes: ImageFormatConverterSourceType[] =
  [
    {
      extension: ".jpg",
      inputMimeTypes: ["image/jpeg"],
      label: "JPG image",
    },
    {
      extension: ".jpeg",
      inputMimeTypes: ["image/jpeg"],
      label: "JPEG image",
    },
    {
      extension: ".jfif",
      inputMimeTypes: ["image/jpeg"],
      label: "JFIF JPEG",
    },
    {
      extension: ".pjpeg",
      inputMimeTypes: ["image/jpeg"],
      label: "Progressive JPEG",
    },
    {
      extension: ".pjp",
      inputMimeTypes: ["image/jpeg"],
      label: "Progressive JPEG",
    },
    {
      extension: ".png",
      inputMimeTypes: ["image/png"],
      label: "PNG image",
    },
    {
      extension: ".webp",
      inputMimeTypes: ["image/webp"],
      label: "WebP image",
    },
    {
      extension: ".avif",
      inputMimeTypes: ["image/avif"],
      label: "AVIF image",
    },
    {
      extension: ".gif",
      inputMimeTypes: ["image/gif"],
      label: "GIF image",
    },
    {
      extension: ".bmp",
      inputMimeTypes: ["image/bmp"],
      label: "BMP image",
    },
  ];

export const imageFormatConverterTargetFormats: ImageFormatConverterTargetFormat[] =
  [
    {
      extension: ".png",
      label: "PNG",
      mimeType: "image/png",
      supportsQuality: false,
      notes:
        "Lossless browser canvas output for screenshots, UI graphics, and transparency.",
    },
    {
      extension: ".jpg",
      label: "JPG",
      mimeType: "image/jpeg",
      supportsQuality: true,
      notes:
        "Photo-friendly lossy output; transparent pixels are flattened over the selected matte color.",
    },
    {
      extension: ".webp",
      label: "WebP",
      mimeType: "image/webp",
      supportsQuality: true,
      notes:
        "Modern web image output with good compression and transparency support when the browser encoder is available.",
    },
    {
      extension: ".avif",
      label: "AVIF",
      mimeType: "image/avif",
      supportsQuality: true,
      notes:
        "High-compression image output when the current browser can encode AVIF from canvas.",
    },
  ];

export const jpgToPngConverterSourceTypes =
  imageFormatConverterSourceTypes.filter((sourceType) =>
    [".jpg", ".jpeg", ".jfif", ".pjpeg", ".pjp"].includes(sourceType.extension)
  );

export const jpgToPngConverterTargetMimeType = "image/png";

export const jpgToWebpConverterSourceTypes = jpgToPngConverterSourceTypes;

export const jpgToWebpConverterTargetMimeType = "image/webp";

export const pngToJpgConverterSourceTypes =
  imageFormatConverterSourceTypes.filter(
    (sourceType) => sourceType.extension === ".png"
  );

export const pngToJpgConverterTargetMimeType = "image/jpeg";

export const pngToWebpConverterSourceTypes = pngToJpgConverterSourceTypes;

export const pngToWebpConverterTargetMimeType = "image/webp";

export const webpToJpgConverterSourceTypes =
  imageFormatConverterSourceTypes.filter(
    (sourceType) => sourceType.extension === ".webp"
  );

export const webpToJpgConverterTargetMimeType = "image/jpeg";

export const webpToPngConverterSourceTypes = webpToJpgConverterSourceTypes;

export const webpToPngConverterTargetMimeType = "image/png";

export const avifToPngConverterSourceTypes =
  imageFormatConverterSourceTypes.filter(
    (sourceType) => sourceType.extension === ".avif"
  );

export const avifToPngConverterTargetMimeType = "image/png";

export const heicToJpgConverterSourceTypes: ImageFormatConverterSourceType[] =
  [
    {
      extension: ".heic",
      inputMimeTypes: ["image/heic", "image/heic-sequence"],
      label: "HEIC image",
    },
    {
      extension: ".heif",
      inputMimeTypes: ["image/heif", "image/heif-sequence"],
      label: "HEIF image",
    },
  ];

export const heicToJpgConverterTargetMimeType = "image/jpeg";

const targetByMimeType = new Map(
  imageFormatConverterTargetFormats.map((format) => [format.mimeType, format])
);

export function getImageFormatConverterAcceptValue(
  sourceTypes = imageFormatConverterSourceTypes
) {
  return Array.from(
    new Set([
      ...sourceTypes.map((sourceType) => sourceType.extension),
      ...sourceTypes.flatMap((sourceType) => sourceType.inputMimeTypes),
    ])
  ).join(",");
}

export function detectImageFormatConverterSourceType(
  file: FileLike,
  sourceTypes = imageFormatConverterSourceTypes
) {
  const sourceByExtensionForTypes = new Map(
    sourceTypes.map((sourceType) => [sourceType.extension, sourceType])
  );
  const sourceByMimeTypeForTypes = new Map<
    string,
    ImageFormatConverterSourceType
  >();

  for (const sourceType of sourceTypes) {
    for (const mimeType of sourceType.inputMimeTypes) {
      if (!sourceByMimeTypeForTypes.has(mimeType)) {
        sourceByMimeTypeForTypes.set(mimeType, sourceType);
      }
    }
  }

  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? sourceByExtensionForTypes.get(extension)
    : undefined;
  const byMimeType = file.type
    ? sourceByMimeTypeForTypes.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getImageFormatConverterTargetFormat(
  mimeType: string
): ImageFormatConverterTargetFormat | null {
  return (
    targetByMimeType.get(mimeType as ImageFormatConverterTargetMimeType) ?? null
  );
}

export function createImageFormatConverterOutputContract({
  allowedSourceTypes,
  file,
  targetMimeType,
}: {
  allowedSourceTypes?: ImageFormatConverterSourceType[];
  file: FileLike;
  targetMimeType: ImageFormatConverterTargetMimeType;
}): ImageFormatConverterOutputContract | null {
  if (!detectImageFormatConverterSourceType(file, allowedSourceTypes)) {
    return null;
  }

  const format = getImageFormatConverterTargetFormat(targetMimeType);
  if (!format) return null;

  const baseName = sanitizeImageFormatConverterBaseName(
    stripFileExtension(file.name) || "image"
  );

  return {
    fileName: `${baseName}.converted${format.extension}`,
    format,
    mimeType: format.mimeType,
  };
}

export function createJpgToPngConverterOutputContract(file: FileLike) {
  return createImageFormatConverterOutputContract({
    allowedSourceTypes: jpgToPngConverterSourceTypes,
    file,
    targetMimeType: jpgToPngConverterTargetMimeType,
  });
}

export function createJpgToWebpConverterOutputContract(file: FileLike) {
  return createImageFormatConverterOutputContract({
    allowedSourceTypes: jpgToWebpConverterSourceTypes,
    file,
    targetMimeType: jpgToWebpConverterTargetMimeType,
  });
}

export function createPngToJpgConverterOutputContract(file: FileLike) {
  return createImageFormatConverterOutputContract({
    allowedSourceTypes: pngToJpgConverterSourceTypes,
    file,
    targetMimeType: pngToJpgConverterTargetMimeType,
  });
}

export function createPngToWebpConverterOutputContract(file: FileLike) {
  return createImageFormatConverterOutputContract({
    allowedSourceTypes: pngToWebpConverterSourceTypes,
    file,
    targetMimeType: pngToWebpConverterTargetMimeType,
  });
}

export function createWebpToJpgConverterOutputContract(file: FileLike) {
  return createImageFormatConverterOutputContract({
    allowedSourceTypes: webpToJpgConverterSourceTypes,
    file,
    targetMimeType: webpToJpgConverterTargetMimeType,
  });
}

export function createWebpToPngConverterOutputContract(file: FileLike) {
  return createImageFormatConverterOutputContract({
    allowedSourceTypes: webpToPngConverterSourceTypes,
    file,
    targetMimeType: webpToPngConverterTargetMimeType,
  });
}

export function createAvifToPngConverterOutputContract(file: FileLike) {
  return createImageFormatConverterOutputContract({
    allowedSourceTypes: avifToPngConverterSourceTypes,
    file,
    targetMimeType: avifToPngConverterTargetMimeType,
  });
}

export function createHeicToJpgConverterOutputContract(file: FileLike) {
  return createImageFormatConverterOutputContract({
    allowedSourceTypes: heicToJpgConverterSourceTypes,
    file,
    targetMimeType: heicToJpgConverterTargetMimeType,
  });
}

export function sanitizeImageFormatConverterBaseName(fileName: string) {
  return (
    fileName
      .trim()
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "") || "image"
  );
}

export function validateImageFormatConverterOutput(
  input: ImageFormatConverterValidationInput
): ImageFormatConverterValidation {
  const mimeMatches =
    input.outputMimeType.toLowerCase() === input.expectedMimeType.toLowerCase();
  const extensionMatches = input.fileName
    .toLowerCase()
    .endsWith(input.expectedExtension.toLowerCase());
  const widthMatches = input.decodedWidth === input.expectedWidth;
  const heightMatches = input.decodedHeight === input.expectedHeight;
  const hasBlob = input.blobSize > 0;

  return {
    extensionMatches,
    hasBlob,
    heightMatches,
    mimeMatches,
    ok:
      mimeMatches &&
      extensionMatches &&
      widthMatches &&
      heightMatches &&
      hasBlob,
    widthMatches,
  };
}

export function createImageFormatConverterCopyText(
  summary: ImageFormatConverterCopySummary
) {
  const lines = [
    `Tool: ${summary.toolName ?? "Image Format Converter"}`,
    `Source file: ${summary.originalFileName}`,
    `Target format: ${summary.targetFormat}`,
    `Output MIME: ${summary.outputMimeType}`,
    `Output extension: ${summary.outputExtension}`,
    `Dimensions: ${summary.dimensions.width} x ${summary.dimensions.height} px`,
    `Original size: ${formatImageFormatConverterBytes(summary.originalSize)}`,
    `Converted size: ${formatImageFormatConverterBytes(summary.convertedSize)}`,
    `Output filename: ${summary.fileName}`,
    `Blob generated: ${summary.blobGenerated ? "Yes" : "No"}`,
  ];

  if (typeof summary.quality === "number") {
    lines.push(`Quality: ${Math.round(summary.quality * 100)}%`);
  }

  if (summary.matteColor) {
    lines.push(`JPEG matte: ${summary.matteColor}`);
  }

  return lines.join("\n");
}

export function formatImageFormatConverterBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

export function formatImageFormatConverterSizeDelta({
  originalSize,
  convertedSize,
}: {
  convertedSize: number;
  originalSize: number;
}) {
  if (originalSize <= 0) return "n/a";
  const difference = convertedSize - originalSize;
  const percent = Math.abs((difference / originalSize) * 100);
  if (difference === 0) return "No size change";
  return `${difference < 0 ? "Smaller" : "Larger"} by ${percent.toFixed(
    percent >= 10 ? 0 : 1
  )}%`;
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function stripFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(0, index) : fileName;
}
