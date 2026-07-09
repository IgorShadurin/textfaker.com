export type ImageToBase64MimeSource = "file" | "extension" | "data-url";

export type ImageToBase64EncodedResult = {
  base64: string;
  base64Length: number;
  dataUri: string;
  dataUriLength: number;
  estimatedCssHtmlBytes: number;
  fileName: string;
  fileSize: number;
  mimeSource: ImageToBase64MimeSource;
  mimeType: string;
  sizeImpactPercent: number;
};

type FileLike = {
  name: string;
  size: number;
  type?: string;
};

export const imageToBase64SupportedFileTypes: {
  extension: string;
  inputMimeTypes: string[];
  label: string;
}[] = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg", "image/pjpeg"],
    label: "JPEG image",
  },
  { extension: ".jpeg", inputMimeTypes: ["image/jpeg"], label: "JPEG image" },
  { extension: ".png", inputMimeTypes: ["image/png"], label: "PNG image" },
  { extension: ".webp", inputMimeTypes: ["image/webp"], label: "WebP image" },
  { extension: ".gif", inputMimeTypes: ["image/gif"], label: "GIF image" },
  { extension: ".svg", inputMimeTypes: ["image/svg+xml"], label: "SVG image" },
  {
    extension: ".bmp",
    inputMimeTypes: ["image/bmp", "image/x-ms-bmp"],
    label: "BMP image",
  },
  { extension: ".avif", inputMimeTypes: ["image/avif"], label: "AVIF image" },
];

const dataUriPattern = /^data:([^;,]+)?;base64,([\s\S]*)$/;

export function getImageToBase64AcceptValue() {
  return imageToBase64SupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectImageToBase64FileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return imageToBase64SupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function getImageToBase64MimeType(file: FileLike): {
  mimeSource: ImageToBase64MimeSource;
  mimeType: string;
} {
  const fileType = file.type?.trim().toLowerCase();

  if (fileType?.startsWith("image/")) {
    return { mimeSource: "file", mimeType: normalizeMimeType(fileType) };
  }

  const support = detectImageToBase64FileSupport(file);
  const inferredType = support?.inputMimeTypes[0];

  return {
    mimeSource: "extension",
    mimeType: inferredType ? normalizeMimeType(inferredType) : "image/*",
  };
}

export function createImageToBase64EncodedResult(
  file: FileLike,
  dataUrl: string
): ImageToBase64EncodedResult {
  const match = dataUriPattern.exec(dataUrl);

  if (!match) {
    throw new Error("The browser did not return a Base64 data URI.");
  }

  const [, dataUrlMimeType, base64] = match;
  const fallbackMime = getImageToBase64MimeType(file);
  const mimeType = normalizeMimeType(dataUrlMimeType || fallbackMime.mimeType);
  const mimeSource: ImageToBase64MimeSource = dataUrlMimeType
    ? "data-url"
    : fallbackMime.mimeSource;

  if (!base64) {
    throw new Error("The encoded Base64 output was empty.");
  }

  const dataUri = dataUrlMimeType
    ? dataUrl
    : `data:${mimeType};base64,${base64}`;

  return {
    base64,
    base64Length: base64.length,
    dataUri,
    dataUriLength: dataUri.length,
    estimatedCssHtmlBytes: new TextEncoder().encode(dataUri).length,
    fileName: file.name,
    fileSize: file.size,
    mimeSource,
    mimeType,
    sizeImpactPercent:
      file.size > 0 ? ((dataUrl.length - file.size) / file.size) * 100 : 0,
  };
}

export function createImageToBase64CopyText(
  result: ImageToBase64EncodedResult
) {
  return [
    `File: ${result.fileName}`,
    `MIME type: ${formatImageToBase64MimeType(result)}`,
    `Original file size: ${formatImageToBase64Bytes(result.fileSize)}`,
    `Raw Base64 length: ${formatImageToBase64Integer(
      result.base64Length
    )} characters`,
    `Data URI length: ${formatImageToBase64Integer(
      result.dataUriLength
    )} characters`,
    `Estimated HTML/CSS size: ${formatImageToBase64Bytes(
      result.estimatedCssHtmlBytes
    )}`,
    `Estimated size impact: ${formatImageToBase64Percent(
      result.sizeImpactPercent
    )}`,
    `Base64: ${result.base64}`,
    `Data URI: ${result.dataUri}`,
  ].join("\n");
}

export function formatImageToBase64MimeType(
  result: Pick<ImageToBase64EncodedResult, "mimeSource" | "mimeType">
) {
  if (result.mimeSource === "extension") {
    return `${result.mimeType} (inferred from extension)`;
  }

  if (result.mimeSource === "data-url") {
    return `${result.mimeType} (from data URI)`;
  }

  return result.mimeType;
}

export function formatImageToBase64Bytes(bytes: number) {
  if (bytes < 1024) return `${formatImageToBase64Integer(bytes)} B`;
  if (bytes < 1024 * 1024) return `${formatCompactNumber(bytes / 1024)} KB`;
  return `${formatCompactNumber(bytes / (1024 * 1024))} MB`;
}

export function formatImageToBase64Integer(value: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(
    value
  );
}

export function formatImageToBase64Percent(value: number) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${formatCompactNumber(value)}%`;
}

function normalizeMimeType(mimeType: string) {
  return mimeType.toLowerCase() === "image/pjpeg" ? "image/jpeg" : mimeType;
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}
