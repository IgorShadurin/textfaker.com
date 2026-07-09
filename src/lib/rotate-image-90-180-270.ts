export type RotateImageAngle = 90 | 180 | 270;

export type RotateImageFileType = {
  extension: string;
  inputMimeTypes: string[];
  label: string;
  notes: string;
};

export type RotateImageOutputFormat = {
  extension: ".jpg" | ".png" | ".webp";
  label: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  notes: string;
};

export type RotateImageOutputInfo = {
  angle: RotateImageAngle;
  outputExtension: RotateImageOutputFormat["extension"];
  outputFileName: string;
  outputFormat: RotateImageOutputFormat;
  outputMimeType: RotateImageOutputFormat["mimeType"];
  supportedType: RotateImageFileType;
};

type FileLike = Pick<File, "name" | "type">;

export const rotateImageAllowedAngles: RotateImageAngle[] = [90, 180, 270];

export const rotateImageSupportedFileTypes: RotateImageFileType[] = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPG photo",
    notes: "Decoded locally and rotated into a fresh image file.",
  },
  {
    extension: ".jpeg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPEG photo",
    notes: "Common camera and phone photo format for orientation fixes.",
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
    notes: "Decoded locally and rotated to JPEG, PNG, or WebP.",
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

export const rotateImageOutputFormats: RotateImageOutputFormat[] = [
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
  rotateImageSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map<string, RotateImageFileType>();

for (const fileType of rotateImageSupportedFileTypes) {
  for (const mimeType of fileType.inputMimeTypes) {
    const key = mimeType.toLowerCase();
    if (!supportedByMimeType.has(key)) {
      supportedByMimeType.set(key, fileType);
    }
  }
}

const outputFormatByMimeType = new Map(
  rotateImageOutputFormats.map((format) => [format.mimeType, format])
);

export function getRotateImageAcceptValue() {
  const extensions = rotateImageSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = rotateImageSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectRotateImageFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getDefaultRotateImageOutputMimeType(file: FileLike) {
  const supportedType = detectRotateImageFileSupport(file);
  if (!supportedType) return "image/png" as const;

  if (supportedType.inputMimeTypes.includes("image/jpeg")) return "image/jpeg";
  if (supportedType.inputMimeTypes.includes("image/webp")) return "image/webp";
  return "image/png" as const;
}

export function getRotateImageOutputInfo({
  angle,
  file,
  outputMimeType,
}: {
  angle: number;
  file: FileLike;
  outputMimeType: RotateImageOutputFormat["mimeType"];
}): RotateImageOutputInfo | null {
  const normalizedAngle = normalizeRotateImageAngle(angle);
  const supportedType = detectRotateImageFileSupport(file);
  const outputFormat = outputFormatByMimeType.get(outputMimeType);

  if (!normalizedAngle || !supportedType || !outputFormat) return null;

  const baseName = stripFileExtension(file.name) || "rotated-image";

  return {
    angle: normalizedAngle,
    outputExtension: outputFormat.extension,
    outputFileName: `${sanitizeFileBaseName(
      baseName
    )}-rotated-${normalizedAngle}${outputFormat.extension}`,
    outputFormat,
    outputMimeType: outputFormat.mimeType,
    supportedType,
  };
}

export function normalizeRotateImageAngle(value: number) {
  if (!Number.isFinite(value)) return null;
  const normalized = ((Math.round(value) % 360) + 360) % 360;
  return rotateImageAllowedAngles.includes(normalized as RotateImageAngle)
    ? (normalized as RotateImageAngle)
    : null;
}

export function getRotatedImageDimensions({
  angle,
  height,
  width,
}: {
  angle: RotateImageAngle;
  height: number;
  width: number;
}) {
  if (angle === 90 || angle === 270) {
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

  return sanitized || "rotated-image";
}
