export type GrayscaleConversionMode = "luminance" | "average";

export type GrayscaleFileType = {
  extension: string;
  inputMimeTypes: string[];
  label: string;
  notes: string;
};

export type GrayscaleOutputFormat = {
  extension: ".jpg" | ".png" | ".webp";
  label: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  notes: string;
};

export type GrayscaleOutputInfo = {
  mode: GrayscaleConversionMode;
  outputExtension: GrayscaleOutputFormat["extension"];
  outputFileName: string;
  outputFormat: GrayscaleOutputFormat;
  outputMimeType: GrayscaleOutputFormat["mimeType"];
  supportedType: GrayscaleFileType;
};

type FileLike = Pick<File, "name" | "type">;

export const grayscaleConversionModes: {
  description: string;
  label: string;
  mode: GrayscaleConversionMode;
}[] = [
  {
    mode: "luminance",
    label: "Luminance",
    description:
      "Weighted RGB conversion that keeps perceived brightness more natural.",
  },
  {
    mode: "average",
    label: "Average",
    description:
      "Simple red, green, and blue channel average for a direct equal-channel result.",
  },
];

export const grayscaleSupportedFileTypes: GrayscaleFileType[] = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPG photo",
    notes: "Decoded locally and converted to a fresh grayscale output.",
  },
  {
    extension: ".jpeg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPEG photo",
    notes: "Common camera and phone photo format for grayscale conversion.",
  },
  {
    extension: ".jfif",
    inputMimeTypes: ["image/jpeg"],
    label: "JFIF JPEG",
    notes:
      "JPEG container variant exported through the selected output format.",
  },
  {
    extension: ".png",
    inputMimeTypes: ["image/png"],
    label: "PNG image",
    notes: "Transparency is preserved when exporting as PNG or WebP.",
  },
  {
    extension: ".webp",
    inputMimeTypes: ["image/webp"],
    label: "WebP image",
    notes: "Decoded locally and converted to JPEG, PNG, or WebP.",
  },
  {
    extension: ".avif",
    inputMimeTypes: ["image/avif"],
    label: "AVIF image",
    notes: "Accepted when the browser can decode AVIF through image APIs.",
  },
  {
    extension: ".bmp",
    inputMimeTypes: ["image/bmp"],
    label: "BMP image",
    notes: "Decoded locally and exported to a modern web image format.",
  },
];

export const grayscaleOutputFormats: GrayscaleOutputFormat[] = [
  {
    extension: ".jpg",
    label: "JPEG",
    mimeType: "image/jpeg",
    notes:
      "Best for photos and broad compatibility; transparent pixels become white.",
  },
  {
    extension: ".png",
    label: "PNG",
    mimeType: "image/png",
    notes: "Best for screenshots, graphics, text, and transparency.",
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeType: "image/webp",
    notes: "Useful for modern web output with transparency support.",
  },
];

const supportedByExtension = new Map(
  grayscaleSupportedFileTypes.map((fileType) => [fileType.extension, fileType])
);

const supportedByMimeType = new Map<string, GrayscaleFileType>();

for (const fileType of grayscaleSupportedFileTypes) {
  for (const mimeType of fileType.inputMimeTypes) {
    const key = mimeType.toLowerCase();
    if (!supportedByMimeType.has(key)) {
      supportedByMimeType.set(key, fileType);
    }
  }
}

const outputFormatByMimeType = new Map(
  grayscaleOutputFormats.map((format) => [format.mimeType, format])
);

export function getGrayscaleAcceptValue() {
  const extensions = grayscaleSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = grayscaleSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectGrayscaleFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getDefaultGrayscaleOutputMimeType(file: FileLike) {
  const supportedType = detectGrayscaleFileSupport(file);
  if (!supportedType) return "image/png" as const;

  if (supportedType.inputMimeTypes.includes("image/jpeg")) return "image/jpeg";
  if (supportedType.inputMimeTypes.includes("image/webp")) return "image/webp";
  return "image/png" as const;
}

export function getGrayscaleOutputInfo({
  file,
  mode,
  outputMimeType,
}: {
  file: FileLike;
  mode: string;
  outputMimeType: GrayscaleOutputFormat["mimeType"];
}): GrayscaleOutputInfo | null {
  const normalizedMode = normalizeGrayscaleConversionMode(mode);
  const supportedType = detectGrayscaleFileSupport(file);
  const outputFormat = outputFormatByMimeType.get(outputMimeType);

  if (!normalizedMode || !supportedType || !outputFormat) return null;

  const baseName = stripFileExtension(file.name) || "grayscale-image";

  return {
    mode: normalizedMode,
    outputExtension: outputFormat.extension,
    outputFileName: `${sanitizeFileBaseName(baseName)}-grayscale${
      outputFormat.extension
    }`,
    outputFormat,
    outputMimeType: outputFormat.mimeType,
    supportedType,
  };
}

export function normalizeGrayscaleConversionMode(value: string) {
  return grayscaleConversionModes.some((mode) => mode.mode === value)
    ? (value as GrayscaleConversionMode)
    : null;
}

export function getGrayscaleModeLabel(mode: GrayscaleConversionMode) {
  return (
    grayscaleConversionModes.find((option) => option.mode === mode)?.label ??
    mode
  );
}

export function calculateGrayscaleChannel({
  blue,
  green,
  mode,
  red,
}: {
  blue: number;
  green: number;
  mode: GrayscaleConversionMode;
  red: number;
}) {
  const value =
    mode === "average"
      ? (red + green + blue) / 3
      : 0.2126 * red + 0.7152 * green + 0.0722 * blue;

  return clampByte(Math.round(value));
}

export function grayscaleImageData(
  data: Uint8ClampedArray,
  mode: GrayscaleConversionMode
) {
  for (let index = 0; index < data.length; index += 4) {
    const gray = calculateGrayscaleChannel({
      red: data[index] ?? 0,
      green: data[index + 1] ?? 0,
      blue: data[index + 2] ?? 0,
      mode,
    });

    data[index] = gray;
    data[index + 1] = gray;
    data[index + 2] = gray;
  }

  return data;
}

function clampByte(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(255, Math.max(0, value));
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

  return sanitized || "grayscale-image";
}
