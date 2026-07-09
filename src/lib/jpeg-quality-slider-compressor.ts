export type JpegQualitySliderFileType = {
  extension: string;
  inputMimeTypes: string[];
  label: string;
  notes: string;
};

export type JpegQualitySliderOutputInfo = {
  outputExtension: ".jpg";
  outputFileName: string;
  outputMimeType: "image/jpeg";
  quality: number;
  qualityPercent: number;
  supportedType: JpegQualitySliderFileType;
};

type FileLike = Pick<File, "name" | "type">;

export const jpegQualitySliderMinQuality = 5;
export const jpegQualitySliderMaxQuality = 95;
export const jpegQualitySliderDefaultQuality = 75;

export const jpegQualitySliderSupportedFileTypes: JpegQualitySliderFileType[] =
  [
    {
      extension: ".jpg",
      inputMimeTypes: ["image/jpeg"],
      label: "JPG photo",
      notes:
        "Decoded locally and recompressed as a new quality-controlled JPEG.",
    },
    {
      extension: ".jpeg",
      inputMimeTypes: ["image/jpeg"],
      label: "JPEG photo",
      notes: "Standard JPEG input for quality-slider recompression.",
    },
    {
      extension: ".jfif",
      inputMimeTypes: ["image/jpeg"],
      label: "JFIF JPEG",
      notes: "JPEG container variant exported as a normal .jpg file.",
    },
    {
      extension: ".png",
      inputMimeTypes: ["image/png"],
      label: "PNG image",
      notes:
        "Decoded locally and converted to JPEG; transparent pixels get a white background.",
    },
    {
      extension: ".webp",
      inputMimeTypes: ["image/webp"],
      label: "WebP image",
      notes: "Decoded locally and converted to a quality-controlled JPEG copy.",
    },
    {
      extension: ".avif",
      inputMimeTypes: ["image/avif"],
      label: "AVIF image",
      notes:
        "Accepted when the browser can decode AVIF through createImageBitmap.",
    },
  ];

const supportedByExtension = new Map(
  jpegQualitySliderSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map<string, JpegQualitySliderFileType>();

for (const fileType of jpegQualitySliderSupportedFileTypes) {
  for (const mimeType of fileType.inputMimeTypes) {
    const key = mimeType.toLowerCase();
    if (!supportedByMimeType.has(key)) {
      supportedByMimeType.set(key, fileType);
    }
  }
}

export function getJpegQualitySliderAcceptValue() {
  const extensions = jpegQualitySliderSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = jpegQualitySliderSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectJpegQualitySliderFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getJpegQualitySliderOutputInfo({
  file,
  qualityPercent,
}: {
  file: FileLike;
  qualityPercent: number;
}): JpegQualitySliderOutputInfo | null {
  const supportedType = detectJpegQualitySliderFileSupport(file);
  if (!supportedType) return null;

  const normalizedQuality = normalizeJpegQualityPercent(qualityPercent);
  const baseName = stripFileExtension(file.name) || "compressed-image";

  return {
    outputExtension: ".jpg",
    outputFileName: `${sanitizeFileBaseName(
      baseName
    )}-quality-${normalizedQuality}.jpg`,
    outputMimeType: "image/jpeg",
    quality: normalizedQuality / 100,
    qualityPercent: normalizedQuality,
    supportedType,
  };
}

export function normalizeJpegQualityPercent(value: number) {
  if (!Number.isFinite(value)) return jpegQualitySliderDefaultQuality;

  return Math.min(
    jpegQualitySliderMaxQuality,
    Math.max(jpegQualitySliderMinQuality, Math.round(value))
  );
}

export function calculateJpegQualitySavings({
  inputSize,
  outputSize,
}: {
  inputSize: number;
  outputSize: number;
}) {
  const savingsBytes = Math.max(0, inputSize - outputSize);
  const savingsPercent = inputSize > 0 ? (savingsBytes / inputSize) * 100 : 0;
  const grewBytes = Math.max(0, outputSize - inputSize);
  const grewPercent = inputSize > 0 ? (grewBytes / inputSize) * 100 : 0;

  return {
    grewBytes,
    grewPercent,
    isSmaller: outputSize < inputSize,
    savingsBytes,
    savingsPercent,
  };
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function stripFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(0, index) : fileName;
}

function sanitizeFileBaseName(fileName: string) {
  const sanitized = fileName
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return sanitized || "compressed-image";
}
