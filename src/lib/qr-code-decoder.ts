export type QrCodeDecodedType =
  | "url"
  | "email"
  | "phone"
  | "sms"
  | "wifi"
  | "vcard"
  | "geo"
  | "text";

export type QrCodeDecodeResult = {
  type: QrCodeDecodedType;
  typeLabel: string;
  decodedText: string;
  characterCount: number;
  byteCount: number;
  qrVersion?: number;
  location?: QrCodeDecodeLocation;
};

export type QrCodeDecodeLocationPoint = {
  x: number;
  y: number;
};

export type QrCodeDecodeLocation = {
  bottomLeft: QrCodeDecodeLocationPoint;
  bottomRight: QrCodeDecodeLocationPoint;
  topLeft: QrCodeDecodeLocationPoint;
  topRight: QrCodeDecodeLocationPoint;
};

export const qrCodeDecoderSupportedFileTypes: {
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

export function getQrCodeDecoderAcceptValue() {
  return qrCodeDecoderSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectQrCodeDecoderFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return qrCodeDecoderSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function createQrCodeDecodeResult(input: {
  decodedText: string;
  location?: QrCodeDecodeLocation;
  qrVersion?: number;
}): QrCodeDecodeResult {
  const type = classifyQrCodeDecodedText(input.decodedText);

  return {
    decodedText: input.decodedText,
    type,
    typeLabel: formatQrCodeDecodedType(type),
    characterCount: input.decodedText.length,
    byteCount: new TextEncoder().encode(input.decodedText).length,
    location: input.location,
    qrVersion: input.qrVersion,
  };
}

export function classifyQrCodeDecodedText(
  decodedText: string
): QrCodeDecodedType {
  const trimmed = decodedText.trim();
  const lower = trimmed.toLowerCase();

  if (/^https?:\/\/[^\s]+$/i.test(trimmed)) return "url";
  if (/^mailto:/i.test(trimmed)) return "email";
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "email";
  if (/^tel:/i.test(trimmed)) return "phone";
  if (/^\+?[0-9][0-9\s().-]{6,}$/.test(trimmed)) return "phone";
  if (/^sms:/i.test(trimmed) || /^smsto:/i.test(trimmed)) return "sms";
  if (/^wifi:/i.test(trimmed)) return "wifi";
  if (/^begin:vcard/i.test(trimmed) || lower.includes("\nbegin:vcard")) {
    return "vcard";
  }
  if (/^geo:/i.test(trimmed)) return "geo";

  return "text";
}

export function getSafeQrCodeDecodedUrl(decodedText: string) {
  try {
    const url = new URL(decodedText.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function formatQrCodeDecodedType(type: QrCodeDecodedType) {
  const labels: Record<QrCodeDecodedType, string> = {
    email: "Email",
    geo: "Geo URI",
    phone: "Phone",
    sms: "SMS",
    text: "Text",
    url: "URL",
    vcard: "vCard",
    wifi: "Wi-Fi",
  };

  return labels[type];
}

export function createQrCodeDecoderCopyText(
  result: QrCodeDecodeResult,
  file: {
    fileName: string;
    fileSize: number;
    fileType: string;
    imageWidth: number;
    imageHeight: number;
  }
) {
  return [
    `Decoded data: ${result.decodedText}`,
    `Type: ${result.typeLabel}`,
    `Characters: ${result.characterCount}`,
    `Bytes: ${result.byteCount}`,
    `QR version: ${result.qrVersion ?? "Not reported"}`,
    `QR location: ${
      result.location
        ? [
            `top-left ${formatPoint(result.location.topLeft)}`,
            `top-right ${formatPoint(result.location.topRight)}`,
            `bottom-right ${formatPoint(result.location.bottomRight)}`,
            `bottom-left ${formatPoint(result.location.bottomLeft)}`,
          ].join("; ")
        : "Not reported"
    }`,
    `Image size: ${file.imageWidth} x ${file.imageHeight}px`,
    `File: ${file.fileName}`,
    `File type: ${file.fileType || "Browser-decoded image"}`,
    `File size: ${formatQrCodeDecoderFileSize(file.fileSize)}`,
  ].join("\n");
}

export function formatQrCodeDecoderFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024)} KB`;
  return `${formatNumber(bytes / (1024 * 1024))} MB`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}

function formatPoint(point: QrCodeDecodeLocationPoint) {
  return `${formatNumber(point.x)},${formatNumber(point.y)}`;
}
