export type AutoOrientImageOrientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type AutoOrientImageFileType = {
  extension: string;
  inputMimeTypes: string[];
  label: string;
  notes: string;
};

export type AutoOrientImageOutputFormat = {
  extension: ".jpg" | ".png" | ".webp";
  label: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  notes: string;
};

export type AutoOrientImageOutputInfo = {
  orientation: AutoOrientImageOrientation;
  orientationLabel: string;
  outputExtension: AutoOrientImageOutputFormat["extension"];
  outputFileName: string;
  outputFormat: AutoOrientImageOutputFormat;
  outputMimeType: AutoOrientImageOutputFormat["mimeType"];
  supportedType: AutoOrientImageFileType;
};

type FileLike = Pick<File, "name" | "type">;

export const autoOrientImageSupportedFileTypes: AutoOrientImageFileType[] = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPG photo",
    notes: "Common EXIF Orientation source for phone and camera photos.",
  },
  {
    extension: ".jpeg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPEG photo",
    notes: "Decoded locally and auto-oriented from EXIF metadata when present.",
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
    notes: "Usually has no EXIF Orientation tag; treated as already upright.",
  },
  {
    extension: ".webp",
    inputMimeTypes: ["image/webp"],
    label: "WebP image",
    notes: "Decoded locally; orientation metadata support depends on the file.",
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
    notes: "Decoded locally and treated as already upright.",
  },
];

export const autoOrientImageOutputFormats: AutoOrientImageOutputFormat[] = [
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

const orientationLabels: Record<AutoOrientImageOrientation, string> = {
  1: "Already upright",
  2: "Mirror horizontal",
  3: "Rotate 180 degrees",
  4: "Mirror vertical",
  5: "Mirror horizontal and rotate 270 degrees",
  6: "Rotate 90 degrees clockwise",
  7: "Mirror horizontal and rotate 90 degrees",
  8: "Rotate 270 degrees clockwise",
};

const supportedByExtension = new Map(
  autoOrientImageSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map<string, AutoOrientImageFileType>();

for (const fileType of autoOrientImageSupportedFileTypes) {
  for (const mimeType of fileType.inputMimeTypes) {
    const key = mimeType.toLowerCase();
    if (!supportedByMimeType.has(key)) {
      supportedByMimeType.set(key, fileType);
    }
  }
}

const outputFormatByMimeType = new Map(
  autoOrientImageOutputFormats.map((format) => [format.mimeType, format])
);

export function getAutoOrientImageAcceptValue() {
  const extensions = autoOrientImageSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = autoOrientImageSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectAutoOrientImageFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getDefaultAutoOrientImageOutputMimeType(file: FileLike) {
  const supportedType = detectAutoOrientImageFileSupport(file);
  if (!supportedType) return "image/png" as const;

  if (supportedType.inputMimeTypes.includes("image/jpeg")) return "image/jpeg";
  if (supportedType.inputMimeTypes.includes("image/webp")) return "image/webp";
  return "image/png" as const;
}

export function getAutoOrientImageOutputInfo({
  file,
  orientation,
  outputMimeType,
}: {
  file: FileLike;
  orientation: number;
  outputMimeType: AutoOrientImageOutputFormat["mimeType"];
}): AutoOrientImageOutputInfo | null {
  const normalizedOrientation =
    normalizeAutoOrientImageOrientation(orientation);
  const supportedType = detectAutoOrientImageFileSupport(file);
  const outputFormat = outputFormatByMimeType.get(outputMimeType);

  if (!normalizedOrientation || !supportedType || !outputFormat) return null;

  const baseName = stripFileExtension(file.name) || "auto-oriented-image";

  return {
    orientation: normalizedOrientation,
    orientationLabel: getAutoOrientImageOrientationLabel(normalizedOrientation),
    outputExtension: outputFormat.extension,
    outputFileName: `${sanitizeFileBaseName(baseName)}-auto-oriented${
      outputFormat.extension
    }`,
    outputFormat,
    outputMimeType: outputFormat.mimeType,
    supportedType,
  };
}

export function normalizeAutoOrientImageOrientation(value: unknown) {
  const numericValue =
    typeof value === "number" ? value : Number.parseInt(String(value), 10);

  if (!Number.isInteger(numericValue)) return null;
  return numericValue >= 1 && numericValue <= 8
    ? (numericValue as AutoOrientImageOrientation)
    : null;
}

export function shouldAutoOrientImage(orientation: AutoOrientImageOrientation) {
  return orientation !== 1;
}

export function getAutoOrientImageOrientationLabel(
  orientation: AutoOrientImageOrientation
) {
  return orientationLabels[orientation];
}

export function getAutoOrientedImageDimensions({
  height,
  orientation,
  width,
}: {
  height: number;
  orientation: AutoOrientImageOrientation;
  width: number;
}) {
  if (orientation >= 5 && orientation <= 8) {
    return {
      height: width,
      width: height,
    };
  }

  return {
    height,
    width,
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

  return sanitized || "auto-oriented-image";
}
