export type TargetImageCompressorFileType = {
  extension: string;
  inputMimeTypes: string[];
  label: string;
  notes: string;
};

export type TargetImageOutputFormat = {
  extension: string;
  label: string;
  mimeType: "image/jpeg" | "image/webp";
  notes: string;
};

export type TargetImageCompressorOutputInfo = {
  outputExtension: string;
  outputFileName: string;
  outputFormat: TargetImageOutputFormat;
  outputMimeType: TargetImageOutputFormat["mimeType"];
  supportedType: TargetImageCompressorFileType;
  targetBytes: number;
  targetKb: number;
};

export type TargetImageCompressionPreset = {
  slug: string;
  targetKb: number;
  toolName: string;
};

type FileLike = Pick<File, "name" | "type">;

export const targetImageCompressionPresets: TargetImageCompressionPreset[] = [
  {
    slug: "compress-image-to-50kb",
    targetKb: 50,
    toolName: "Compress Image to 50KB",
  },
  {
    slug: "compress-image-to-100kb",
    targetKb: 100,
    toolName: "Compress Image to 100KB",
  },
];

export const targetImageCompressorOutputFormats: TargetImageOutputFormat[] = [
  {
    extension: ".jpg",
    label: "JPEG",
    mimeType: "image/jpeg",
    notes:
      "Best compatibility for forms, portals, documents, and photo uploads.",
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeType: "image/webp",
    notes:
      "Usually smaller for web use, with transparency support in modern browsers.",
  },
];

export const targetImageCompressorSupportedFileTypes: TargetImageCompressorFileType[] =
  [
    {
      extension: ".jpg",
      inputMimeTypes: ["image/jpeg"],
      label: "JPG photo",
      notes: "Decoded locally and recompressed to the selected target size.",
    },
    {
      extension: ".jpeg",
      inputMimeTypes: ["image/jpeg"],
      label: "JPEG photo",
      notes: "Same target-size workflow as JPG images.",
    },
    {
      extension: ".png",
      inputMimeTypes: ["image/png"],
      label: "PNG image",
      notes:
        "Decoded locally and exported as JPEG or WebP for smaller target sizes.",
    },
    {
      extension: ".webp",
      inputMimeTypes: ["image/webp"],
      label: "WebP image",
      notes: "Decoded locally and recompressed to the selected output format.",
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
  targetImageCompressorSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map(
  targetImageCompressorSupportedFileTypes.flatMap((fileType) =>
    fileType.inputMimeTypes.map(
      (mimeType) => [mimeType.toLowerCase(), fileType] as const
    )
  )
);

const outputFormatByMimeType = new Map(
  targetImageCompressorOutputFormats.map((format) => [format.mimeType, format])
);

export function getTargetImageCompressorAcceptValue() {
  const extensions = targetImageCompressorSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = targetImageCompressorSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectTargetImageCompressorFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getTargetImageCompressorOutputInfo({
  file,
  outputMimeType,
  targetKb,
}: {
  file: FileLike;
  outputMimeType: TargetImageOutputFormat["mimeType"];
  targetKb: number;
}): TargetImageCompressorOutputInfo | null {
  const supportedType = detectTargetImageCompressorFileSupport(file);
  const outputFormat = outputFormatByMimeType.get(outputMimeType);
  if (!supportedType || !outputFormat) return null;

  const baseName = stripFileExtension(file.name) || "compressed-image";
  const targetBytes = targetKb * 1024;

  return {
    outputExtension: outputFormat.extension,
    outputFileName: `${sanitizeFileBaseName(baseName)}-${targetKb}kb${
      outputFormat.extension
    }`,
    outputFormat,
    outputMimeType: outputFormat.mimeType,
    supportedType,
    targetBytes,
    targetKb,
  };
}

export function getTargetImageCompressionPresetBySlug(slug: string) {
  return targetImageCompressionPresets.find((preset) => preset.slug === slug);
}

export function calculateImageSizeSavings({
  inputSize,
  outputSize,
}: {
  inputSize: number;
  outputSize: number;
}) {
  const savingsBytes = Math.max(0, inputSize - outputSize);
  const savingsPercent = inputSize > 0 ? (savingsBytes / inputSize) * 100 : 0;

  return {
    savingsBytes,
    savingsPercent,
  };
}

export function isTargetImageCompressed({
  outputSize,
  targetBytes,
}: {
  outputSize: number;
  targetBytes: number;
}) {
  return outputSize <= targetBytes;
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
