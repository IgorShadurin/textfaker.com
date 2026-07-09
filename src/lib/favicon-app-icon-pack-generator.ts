export type FaviconIconAssetSpec = {
  fileName: string;
  width: number;
  height: number;
  format: "ICO" | "PNG" | "JSON" | "TXT";
  purpose: string;
  manifestPurpose?: "any" | "maskable";
};

export type FaviconGeneratedAssetSummary = FaviconIconAssetSpec & {
  size: number;
};

export type FaviconPackSnippetOptions = {
  appName: string;
  themeColor: string;
  backgroundColor: string;
  assetPath: string;
  includeMaskableIcon: boolean;
};

type FileLike = {
  name: string;
  type?: string;
};

type IcoEntry = {
  width: number;
  height: number;
  pngBytes: Uint8Array;
};

type ZipEntry = {
  fileName: string;
  bytes: Uint8Array;
};

export const faviconAppIconSupportedFileTypes = [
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
];

export const faviconPngAssetSpecs: FaviconIconAssetSpec[] = [
  {
    fileName: "favicon-16x16.png",
    width: 16,
    height: 16,
    format: "PNG",
    purpose: "Small browser tab favicon",
  },
  {
    fileName: "favicon-32x32.png",
    width: 32,
    height: 32,
    format: "PNG",
    purpose: "Retina browser tab favicon",
  },
  {
    fileName: "favicon-48x48.png",
    width: 48,
    height: 48,
    format: "PNG",
    purpose: "Desktop shortcut favicon",
  },
  {
    fileName: "apple-touch-icon.png",
    width: 180,
    height: 180,
    format: "PNG",
    purpose: "Apple Touch icon for iOS and Safari",
  },
  {
    fileName: "android-chrome-72x72.png",
    width: 72,
    height: 72,
    format: "PNG",
    purpose: "Small PWA and Android launcher icon",
    manifestPurpose: "any",
  },
  {
    fileName: "android-chrome-96x96.png",
    width: 96,
    height: 96,
    format: "PNG",
    purpose: "PWA and Android launcher icon",
    manifestPurpose: "any",
  },
  {
    fileName: "android-chrome-128x128.png",
    width: 128,
    height: 128,
    format: "PNG",
    purpose: "PWA and Android launcher icon",
    manifestPurpose: "any",
  },
  {
    fileName: "android-chrome-144x144.png",
    width: 144,
    height: 144,
    format: "PNG",
    purpose: "PWA and Android launcher icon",
    manifestPurpose: "any",
  },
  {
    fileName: "android-chrome-152x152.png",
    width: 152,
    height: 152,
    format: "PNG",
    purpose: "PWA and Android launcher icon",
    manifestPurpose: "any",
  },
  {
    fileName: "android-chrome-192x192.png",
    width: 192,
    height: 192,
    format: "PNG",
    purpose: "PWA and Android home screen icon",
    manifestPurpose: "any",
  },
  {
    fileName: "android-chrome-384x384.png",
    width: 384,
    height: 384,
    format: "PNG",
    purpose: "Large PWA and Android install icon",
    manifestPurpose: "any",
  },
  {
    fileName: "android-chrome-512x512.png",
    width: 512,
    height: 512,
    format: "PNG",
    purpose: "Large PWA and Android install icon",
    manifestPurpose: "any",
  },
  {
    fileName: "maskable-icon-512x512.png",
    width: 512,
    height: 512,
    format: "PNG",
    purpose: "PWA maskable icon with safe-zone padding",
    manifestPurpose: "maskable",
  },
  {
    fileName: "mstile-150x150.png",
    width: 150,
    height: 150,
    format: "PNG",
    purpose: "Legacy Microsoft browser tile icon",
  },
];

export const faviconManifestIconSpecs = faviconPngAssetSpecs.filter(
  (spec) => spec.manifestPurpose === "any"
);

export const faviconIcoSpec: FaviconIconAssetSpec = {
  fileName: "favicon.ico",
  width: 48,
  height: 48,
  format: "ICO",
  purpose: "Multi-size ICO favicon with 16, 32, and 48 px PNG entries",
};

export function getFaviconAppIconAcceptValue() {
  return faviconAppIconSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectFaviconAppIconFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return faviconAppIconSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.includes(lowerType)
  );
}

export function normalizeFaviconAssetPath(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "/") return "/";
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withLeadingSlash.endsWith("/")
    ? withLeadingSlash
    : `${withLeadingSlash}/`;
}

export function createFaviconHtmlSnippet(options: FaviconPackSnippetOptions) {
  const path = normalizeFaviconAssetPath(options.assetPath);

  return [
    `<link rel="icon" href="${path}favicon.ico" sizes="any">`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${path}favicon-32x32.png">`,
    `<link rel="icon" type="image/png" sizes="16x16" href="${path}favicon-16x16.png">`,
    `<link rel="apple-touch-icon" sizes="180x180" href="${path}apple-touch-icon.png">`,
    `<link rel="manifest" href="${path}manifest.webmanifest">`,
    `<meta name="theme-color" content="${options.themeColor}">`,
  ].join("\n");
}

export function createFaviconManifestSnippet(
  options: FaviconPackSnippetOptions
) {
  const path = normalizeFaviconAssetPath(options.assetPath);
  const icons = faviconManifestIconSpecs.map((spec) => ({
    src: `${path}${spec.fileName}`,
    sizes: `${spec.width}x${spec.height}`,
    type: "image/png",
    purpose: "any",
  }));

  if (options.includeMaskableIcon) {
    const maskableIcon = faviconPngAssetSpecs.find(
      (spec) => spec.manifestPurpose === "maskable"
    );
    if (maskableIcon) {
      icons.push({
        src: `${path}${maskableIcon.fileName}`,
        sizes: `${maskableIcon.width}x${maskableIcon.height}`,
        type: "image/png",
        purpose: "maskable",
      });
    }
  }

  return `${JSON.stringify(
    {
      name: options.appName || "My Web App",
      short_name: options.appName || "App",
      icons,
      theme_color: options.themeColor,
      background_color: options.backgroundColor,
      display: "standalone",
    },
    null,
    2
  )}\n`;
}

export function createFaviconBrowserconfigSnippet(
  options: FaviconPackSnippetOptions
) {
  const path = normalizeFaviconAssetPath(options.assetPath);

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    "<browserconfig>",
    "  <msapplication>",
    "    <tile>",
    `      <square150x150logo src="${path}mstile-150x150.png"/>`,
    `      <TileColor>${options.backgroundColor}</TileColor>`,
    "    </tile>",
    "  </msapplication>",
    "</browserconfig>",
    "",
  ].join("\n");
}

export function createFaviconPackCopyText(input: {
  assets: FaviconGeneratedAssetSummary[];
  htmlSnippet: string;
  manifestSnippet: string;
  browserconfigSnippet: string;
  warnings: string[];
}) {
  return [
    "Generated assets:",
    ...input.assets.map(
      (asset) =>
        `${asset.fileName}: ${asset.format}, ${asset.width} x ${
          asset.height
        }, ${formatFaviconBytes(asset.size)}, ${asset.purpose}`
    ),
    "",
    "Warnings:",
    ...(input.warnings.length ? input.warnings : ["No warnings."]),
    "",
    "HTML snippet:",
    input.htmlSnippet,
    "",
    "Manifest snippet:",
    input.manifestSnippet.trimEnd(),
    "",
    "Browserconfig snippet:",
    input.browserconfigSnippet.trimEnd(),
  ].join("\n");
}

export function createIcoFileBytes(entries: IcoEntry[]) {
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
    bytes[directoryOffset] = entry.width >= 256 ? 0 : entry.width;
    bytes[directoryOffset + 1] = entry.height >= 256 ? 0 : entry.height;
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

export function createZipFileBytes(entries: ZipEntry[]) {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const centralDirectory: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.fileName);
    const crc = crc32(entry.bytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint32(14, crc, true);
    localView.setUint32(18, entry.bytes.byteLength, true);
    localView.setUint32(22, entry.bytes.byteLength, true);
    localView.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    chunks.push(local, entry.bytes);

    const central = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, entry.bytes.byteLength, true);
    centralView.setUint32(24, entry.bytes.byteLength, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralDirectory.push(central);

    offset += local.byteLength + entry.bytes.byteLength;
  }

  const centralStart = offset;
  const centralSize = centralDirectory.reduce(
    (sum, chunk) => sum + chunk.byteLength,
    0
  );
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, centralStart, true);

  return concatUint8Arrays([...chunks, ...centralDirectory, end]);
}

export function formatFaviconBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

export function sanitizeFaviconBaseName(value: string) {
  return (
    value
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "favicon-app-icon-pack"
  );
}

export function normalizeFaviconSvgSourceForDecode(svgText: string) {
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

function formatSvgDimension(value: number) {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function concatUint8Arrays(chunks: Uint8Array[]) {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const output = new Uint8Array(totalLength);
  let offset = 0;

  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return output;
}

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;

  for (const byte of bytes) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff]!;
  }

  return (crc ^ 0xffffffff) >>> 0;
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});
