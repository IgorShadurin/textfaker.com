export type FlipImageMode = "horizontal" | "vertical" | "both";

export type FlipImageFileType = {
  extension: string;
  inputMimeTypes: string[];
  label: string;
  notes: string;
};

export type FlipImageOutputFormat = {
  extension: ".jpg" | ".png" | ".webp";
  label: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  notes: string;
};

export type FlipImageOutputInfo = {
  mode: FlipImageMode;
  outputExtension: FlipImageOutputFormat["extension"];
  outputFileName: string;
  outputFormat: FlipImageOutputFormat;
  outputMimeType: FlipImageOutputFormat["mimeType"];
  supportedType: FlipImageFileType;
};

type FileLike = Pick<File, "name" | "type">;

export const flipImageModes: {
  label: string;
  mode: FlipImageMode;
  notes: string;
}[] = [
  {
    label: "Horizontal",
    mode: "horizontal",
    notes: "Mirror left to right across the vertical axis.",
  },
  {
    label: "Vertical",
    mode: "vertical",
    notes: "Mirror top to bottom across the horizontal axis.",
  },
  {
    label: "Both",
    mode: "both",
    notes: "Mirror horizontally and vertically in one export.",
  },
];

export const flipImageSupportedFileTypes: FlipImageFileType[] = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPG photo",
    notes: "Decoded locally and mirrored into a fresh image file.",
  },
  {
    extension: ".jpeg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPEG photo",
    notes: "Common camera and phone photo format for mirror fixes.",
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
    notes: "Decoded locally and flipped to JPEG, PNG, or WebP.",
  },
  {
    extension: ".avif",
    inputMimeTypes: ["image/avif"],
    label: "AVIF image",
    notes:
      "Accepted when the browser can decode AVIF through createImageBitmap.",
  },
  {
    extension: ".bmp",
    inputMimeTypes: ["image/bmp"],
    label: "BMP image",
    notes: "Decoded locally and exported to a modern web image format.",
  },
];

export const flipImageOutputFormats: FlipImageOutputFormat[] = [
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
    notes: "Best for screenshots, text, graphics, and transparency.",
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeType: "image/webp",
    notes: "Useful for web output with smaller files and transparency support.",
  },
];

const supportedByExtension = new Map(
  flipImageSupportedFileTypes.map((fileType) => [fileType.extension, fileType])
);

const supportedByMimeType = new Map<string, FlipImageFileType>();

for (const fileType of flipImageSupportedFileTypes) {
  for (const mimeType of fileType.inputMimeTypes) {
    const key = mimeType.toLowerCase();
    if (!supportedByMimeType.has(key)) {
      supportedByMimeType.set(key, fileType);
    }
  }
}

const outputFormatByMimeType = new Map(
  flipImageOutputFormats.map((format) => [format.mimeType, format])
);

export function getFlipImageAcceptValue() {
  const extensions = flipImageSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = flipImageSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectFlipImageFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getDefaultFlipImageOutputMimeType(file: FileLike) {
  const supportedType = detectFlipImageFileSupport(file);
  if (!supportedType) return "image/png" as const;

  if (supportedType.inputMimeTypes.includes("image/jpeg")) return "image/jpeg";
  if (supportedType.inputMimeTypes.includes("image/webp")) return "image/webp";
  return "image/png" as const;
}

export function getFlipImageOutputInfo({
  file,
  mode,
  outputMimeType,
}: {
  file: FileLike;
  mode: string;
  outputMimeType: FlipImageOutputFormat["mimeType"];
}): FlipImageOutputInfo | null {
  const normalizedMode = normalizeFlipImageMode(mode);
  const supportedType = detectFlipImageFileSupport(file);
  const outputFormat = outputFormatByMimeType.get(outputMimeType);

  if (!normalizedMode || !supportedType || !outputFormat) return null;

  const baseName = stripFileExtension(file.name) || "flipped-image";

  return {
    mode: normalizedMode,
    outputExtension: outputFormat.extension,
    outputFileName: `${sanitizeFileBaseName(baseName)}-flip-${normalizedMode}${
      outputFormat.extension
    }`,
    outputFormat,
    outputMimeType: outputFormat.mimeType,
    supportedType,
  };
}

export function normalizeFlipImageMode(value: string) {
  return flipImageModes.some((mode) => mode.mode === value)
    ? (value as FlipImageMode)
    : null;
}

export function getFlipImageModeLabel(mode: FlipImageMode) {
  return flipImageModes.find((entry) => entry.mode === mode)?.label ?? mode;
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

  return sanitized || "flipped-image";
}
