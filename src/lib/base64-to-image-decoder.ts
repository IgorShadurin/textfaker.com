export type Base64ToImageMimeSource = "data-uri" | "signature" | "selected";

export type Base64ToImageInputKind = "data-uri" | "raw-base64";

export type Base64ToImageDecodedResult = {
  base64: string;
  dataUri: string;
  decodedByteSize: number;
  downloadFileName: string;
  extension: string;
  inputKind: Base64ToImageInputKind;
  mimeSource: Base64ToImageMimeSource;
  mimeType: Base64ToImageSupportedMimeType;
  rawBase64Length: number;
};

export type Base64ToImageSupportedMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/gif"
  | "image/svg+xml"
  | "image/bmp"
  | "image/avif";

export const base64ToImageSupportedMimeTypes: {
  extension: string;
  label: string;
  mimeType: Base64ToImageSupportedMimeType;
}[] = [
  { extension: "png", label: "PNG image", mimeType: "image/png" },
  { extension: "jpg", label: "JPEG image", mimeType: "image/jpeg" },
  { extension: "webp", label: "WebP image", mimeType: "image/webp" },
  { extension: "gif", label: "GIF image", mimeType: "image/gif" },
  { extension: "svg", label: "SVG image", mimeType: "image/svg+xml" },
  { extension: "bmp", label: "BMP image", mimeType: "image/bmp" },
  { extension: "avif", label: "AVIF image", mimeType: "image/avif" },
];

const dataUriPattern = /^data:([^;,]+);base64,([\s\S]*)$/i;
const base64AlphabetPattern = /^[A-Za-z0-9+/]*={0,2}$/;

export function decodeBase64ImageInput(
  input: string,
  selectedMimeType: Base64ToImageSupportedMimeType
): { bytes: Uint8Array; result: Base64ToImageDecodedResult } {
  const parsed = parseBase64ImageInput(input, selectedMimeType);
  const bytes = decodeBase64ToBytes(parsed.base64);

  if (bytes.byteLength === 0) {
    throw new Error("The decoded image bytes are empty.");
  }

  const signatureMimeType = detectImageMimeTypeFromBytes(bytes);
  const mimeType =
    parsed.inputKind === "data-uri"
      ? parsed.mimeType
      : signatureMimeType ?? selectedMimeType;
  const mimeSource: Base64ToImageMimeSource =
    parsed.inputKind === "data-uri"
      ? "data-uri"
      : signatureMimeType
      ? "signature"
      : "selected";
  const extension = getBase64ToImageExtension(mimeType);
  const dataUri = `data:${mimeType};base64,${parsed.base64}`;

  return {
    bytes,
    result: {
      base64: parsed.base64,
      dataUri,
      decodedByteSize: bytes.byteLength,
      downloadFileName: `decoded-image.${extension}`,
      extension,
      inputKind: parsed.inputKind,
      mimeSource,
      mimeType,
      rawBase64Length: parsed.base64.length,
    },
  };
}

export function parseBase64ImageInput(
  input: string,
  selectedMimeType: Base64ToImageSupportedMimeType
) {
  const trimmed = input.trim();

  if (!trimmed) {
    throw new Error("Paste raw Base64 or a full data:image/...;base64 URI.");
  }

  if (/^data:/i.test(trimmed)) {
    const match = dataUriPattern.exec(trimmed);

    if (!match) {
      throw new Error(
        "Use a data:image/...;base64 URI with a comma before the Base64 payload."
      );
    }

    const mimeType = normalizeBase64ToImageMimeType(match[1] ?? "");

    if (!isBase64ToImageSupportedMimeType(mimeType)) {
      throw new Error(
        "This Data URI MIME type is not supported. Use PNG, JPEG, WebP, GIF, SVG, BMP, or AVIF."
      );
    }

    return {
      base64: cleanAndValidateBase64(match[2] ?? ""),
      inputKind: "data-uri" as const,
      mimeType,
    };
  }

  return {
    base64: cleanAndValidateBase64(trimmed),
    inputKind: "raw-base64" as const,
    mimeType: selectedMimeType,
  };
}

export function cleanAndValidateBase64(value: string) {
  const cleaned = value.replace(/\s+/g, "");

  if (!cleaned) {
    throw new Error("The Base64 payload is empty.");
  }

  if (cleaned.length % 4 === 1) {
    throw new Error("The Base64 payload has invalid padding or length.");
  }

  if (!base64AlphabetPattern.test(cleaned)) {
    throw new Error("The Base64 payload contains invalid characters.");
  }

  const firstPadding = cleaned.indexOf("=");
  if (firstPadding !== -1 && !/^=+$/.test(cleaned.slice(firstPadding))) {
    throw new Error("The Base64 payload has padding in the wrong position.");
  }

  return cleaned;
}

export function decodeBase64ToBytes(base64: string) {
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    "="
  );

  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }

    return bytes;
  } catch {
    throw new Error("The browser could not decode this Base64 payload.");
  }
}

export function detectImageMimeTypeFromBytes(
  bytes: Uint8Array
): Base64ToImageSupportedMimeType | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 12 &&
    ascii(bytes, 0, 4) === "RIFF" &&
    ascii(bytes, 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  if (
    bytes.length >= 6 &&
    (ascii(bytes, 0, 6) === "GIF87a" || ascii(bytes, 0, 6) === "GIF89a")
  ) {
    return "image/gif";
  }

  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return "image/bmp";
  }

  if (bytes.length >= 12 && ascii(bytes, 4, 12) === "ftypavif") {
    return "image/avif";
  }

  const textPrefix = new TextDecoder()
    .decode(bytes.slice(0, Math.min(bytes.length, 256)))
    .trimStart()
    .toLowerCase();
  if (textPrefix.startsWith("<svg") || textPrefix.startsWith("<?xml")) {
    return "image/svg+xml";
  }

  return null;
}

export function createBase64ToImageCopyText(
  result: Base64ToImageDecodedResult,
  previewStatus: "Preview rendered" | "Preview unavailable"
) {
  return [
    `Status: Decoded image ready`,
    `Input type: ${
      result.inputKind === "data-uri" ? "Data URI" : "Raw Base64"
    }`,
    `MIME type: ${formatBase64ToImageMimeType(result)}`,
    `Raw Base64 length: ${formatBase64ToImageInteger(
      result.rawBase64Length
    )} characters`,
    `Decoded byte size: ${formatBase64ToImageBytes(result.decodedByteSize)}`,
    `Download file: ${result.downloadFileName}`,
    `Preview: ${previewStatus}`,
    `Data URI: ${result.dataUri}`,
  ].join("\n");
}

export function formatBase64ToImageMimeType(
  result: Pick<Base64ToImageDecodedResult, "mimeSource" | "mimeType">
) {
  if (result.mimeSource === "data-uri")
    return `${result.mimeType} (from Data URI)`;
  if (result.mimeSource === "signature")
    return `${result.mimeType} (detected from bytes)`;
  return `${result.mimeType} (selected)`;
}

export function formatBase64ToImageBytes(bytes: number) {
  if (bytes < 1024) return `${formatBase64ToImageInteger(bytes)} B`;
  if (bytes < 1024 * 1024) return `${formatCompactNumber(bytes / 1024)} KB`;
  return `${formatCompactNumber(bytes / (1024 * 1024))} MB`;
}

export function formatBase64ToImageInteger(value: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(
    value
  );
}

export function getBase64ToImageExtension(
  mimeType: Base64ToImageSupportedMimeType
) {
  return (
    base64ToImageSupportedMimeTypes.find((entry) => entry.mimeType === mimeType)
      ?.extension ?? "img"
  );
}

export function isBase64ToImageSupportedMimeType(
  value: string
): value is Base64ToImageSupportedMimeType {
  return base64ToImageSupportedMimeTypes.some(
    (entry) => entry.mimeType === value
  );
}

function normalizeBase64ToImageMimeType(mimeType: string) {
  const normalized = mimeType.trim().toLowerCase();

  if (normalized === "image/jpg" || normalized === "image/pjpeg") {
    return "image/jpeg";
  }

  if (normalized === "image/x-ms-bmp") {
    return "image/bmp";
  }

  return normalized;
}

function ascii(bytes: Uint8Array, start: number, end: number) {
  return String.fromCharCode(...bytes.slice(start, end));
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}
