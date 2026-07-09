export type ImageToIcoFitMode = "crop" | "contain";

export type ImageToIcoSourceSummary = {
  fileName: string;
  width: number;
  height: number;
};

export type ImageToIcoEntry = {
  size: number;
  pngBytes: Uint8Array;
};

export type ImageToIcoResultSummary = {
  background: string;
  entryCount: number;
  fileName: string;
  fitMode: ImageToIcoFitMode;
  icoBytes: number;
  keepTransparency: boolean;
  selectedSizes: number[];
  source: ImageToIcoSourceSummary;
};

type FileLike = {
  name: string;
  type?: string;
};

export const imageToIcoSupportedSizes = [16, 24, 32, 48, 64, 128, 256] as const;
export const imageToIcoDefaultSizes = [16, 32, 48, 256] as const;

export const imageToIcoSupportedFileTypes = [
  {
    extension: ".png",
    inputMimeTypes: ["image/png"],
    label: "PNG image",
  },
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg", "image/pjpeg"],
    label: "JPEG image",
  },
  {
    extension: ".jpeg",
    inputMimeTypes: ["image/jpeg", "image/pjpeg"],
    label: "JPEG image",
  },
  {
    extension: ".webp",
    inputMimeTypes: ["image/webp"],
    label: "WebP image",
  },
  {
    extension: ".svg",
    inputMimeTypes: ["image/svg+xml"],
    label: "SVG image",
  },
  {
    extension: ".gif",
    inputMimeTypes: ["image/gif"],
    label: "GIF image",
  },
];

export function getImageToIcoAcceptValue() {
  return imageToIcoSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectImageToIcoFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return imageToIcoSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.includes(lowerType)
  );
}

export function normalizeImageToIcoFileName(value: string) {
  const baseName =
    value
      .trim()
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "favicon";

  return `${baseName}.ico`;
}

export function normalizeImageToIcoSelectedSizes(values: readonly number[]) {
  return Array.from(
    new Set(
      values.filter((size) =>
        imageToIcoSupportedSizes.includes(
          size as (typeof imageToIcoSupportedSizes)[number]
        )
      )
    )
  ).sort((a, b) => a - b);
}

export function normalizeImageToIcoSvgSourceForDecode(svgText: string) {
  if (/<script[\s>]/i.test(svgText) || /\son[a-z]+\s*=/i.test(svgText)) {
    throw new Error("This SVG contains script or event handlers.");
  }

  if (/\b(href|src)\s*=\s*["']https?:\/\//i.test(svgText)) {
    throw new Error("This SVG references external resources.");
  }

  const svgTag = svgText.match(/<svg\b[^>]*>/i)?.[0];
  if (!svgTag) {
    throw new Error("This file is not a valid SVG image.");
  }

  const hasWidth = /\bwidth\s*=/i.test(svgTag);
  const hasHeight = /\bheight\s*=/i.test(svgTag);
  if (hasWidth && hasHeight) return svgText;

  const viewBox = svgTag.match(
    /\bviewBox\s*=\s*(["'])\s*[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s*\1/i
  );
  const width = viewBox ? Number.parseFloat(viewBox[2] ?? "") : NaN;
  const height = viewBox ? Number.parseFloat(viewBox[3] ?? "") : NaN;

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return svgText;
  }

  const injectedAttributes = [
    hasWidth ? "" : ` width="${formatSvgDimension(width)}"`,
    hasHeight ? "" : ` height="${formatSvgDimension(height)}"`,
  ].join("");

  return svgText.replace(
    svgTag,
    svgTag.replace(/<svg\b/i, `<svg${injectedAttributes}`)
  );
}

export function createImageToIcoFileBytes(entries: ImageToIcoEntry[]) {
  if (entries.length === 0) {
    throw new Error("At least one ICO entry is required.");
  }

  const headerSize = 6;
  const directorySize = entries.length * 16;
  const totalSize =
    headerSize +
    directorySize +
    entries.reduce((sum, entry) => sum + entry.pngBytes.byteLength, 0);
  const bytes = new Uint8Array(totalSize);
  const view = new DataView(bytes.buffer);

  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, entries.length, true);

  let imageOffset = headerSize + directorySize;

  entries.forEach((entry, index) => {
    const directoryOffset = headerSize + index * 16;
    bytes[directoryOffset] = entry.size >= 256 ? 0 : entry.size;
    bytes[directoryOffset + 1] = entry.size >= 256 ? 0 : entry.size;
    bytes[directoryOffset + 2] = 0;
    bytes[directoryOffset + 3] = 0;
    view.setUint16(directoryOffset + 4, 1, true);
    view.setUint16(directoryOffset + 6, 32, true);
    view.setUint32(directoryOffset + 8, entry.pngBytes.byteLength, true);
    view.setUint32(directoryOffset + 12, imageOffset, true);
    bytes.set(entry.pngBytes, imageOffset);
    imageOffset += entry.pngBytes.byteLength;
  });

  return bytes;
}

export function validateImageToIcoBytes(bytes: Uint8Array, entryCount: number) {
  if (bytes.byteLength < 6 + entryCount * 16) return false;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(0, true) !== 0) return false;
  if (view.getUint16(2, true) !== 1) return false;
  if (view.getUint16(4, true) !== entryCount) return false;

  for (let index = 0; index < entryCount; index += 1) {
    const directoryOffset = 6 + index * 16;
    const bytesInResource = view.getUint32(directoryOffset + 8, true);
    const imageOffset = view.getUint32(directoryOffset + 12, true);
    if (bytesInResource === 0) return false;
    if (imageOffset < 6 + entryCount * 16) return false;
    if (imageOffset + bytesInResource > bytes.byteLength) return false;
  }

  return true;
}

export function createImageToIcoCopyText(summary: ImageToIcoResultSummary) {
  return [
    "Tool: Image to ICO Converter",
    `Output filename: ${summary.fileName}`,
    `Source file: ${summary.source.fileName}`,
    `Source dimensions: ${summary.source.width} x ${summary.source.height} px`,
    `ICO sizes: ${summary.selectedSizes
      .map((size) => `${size}x${size}`)
      .join(", ")}`,
    `Entry count: ${summary.entryCount}`,
    `Fit mode: ${
      summary.fitMode === "crop" ? "Square center crop" : "Contain with padding"
    }`,
    `Background: ${
      summary.keepTransparency
        ? "Transparent where possible"
        : summary.background
    }`,
    `ICO size: ${formatImageToIcoBytes(summary.icoBytes)}`,
  ].join("\n");
}

export function formatImageToIcoBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

function formatSvgDimension(value: number) {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}
