export type PngLosslessSupportedFileType = {
  extension: string;
  label: string;
  mimeTypes: string[];
  notes: string;
};

export type PngChunkSummary = {
  type: string;
  count: number;
  bytes: number;
  reason?: string;
};

export type PngLosslessOptimizeResult = {
  fileName: string;
  outputFileName: string;
  fileTypeLabel: string;
  originalSize: number;
  optimizedSize: number;
  savingsBytes: number;
  savingsPercent: number;
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  colorTypeLabel: string;
  interlaceMethod: number;
  chunkCountBefore: number;
  chunkCountAfter: number;
  idatChunksBefore: number;
  idatChunksAfter: number;
  idatBytes: number;
  removedBytes: number;
  keptChunks: PngChunkSummary[];
  removedChunks: PngChunkSummary[];
  warnings: string[];
  optimizedBytes: Uint8Array;
  hasSavings: boolean;
  isAlreadyOptimized: boolean;
};

type FileLike = {
  name: string;
  type: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
};

type ParsedPngChunk = {
  type: string;
  data: Uint8Array;
  raw: Uint8Array;
  totalBytes: number;
};

const pngSignature = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const knownCriticalChunks = new Set(["IHDR", "PLTE", "IDAT", "IEND"]);
const visualAncillaryChunks = new Set([
  "bKGD",
  "cHRM",
  "cICP",
  "cLLI",
  "gAMA",
  "iCCP",
  "mDCV",
  "sBIT",
  "sRGB",
  "tRNS",
]);
const apngChunks = new Set(["acTL", "fcTL", "fdAT"]);

export const pngLosslessOptimizerSupportedFileTypes: PngLosslessSupportedFileType[] =
  [
    {
      extension: ".png",
      label: "PNG image",
      mimeTypes: ["image/png"],
      notes:
        "Optimizes static PNG files by removing optional metadata chunks and combining IDAT image data chunks without changing pixels.",
    },
  ];

const supportedByExtension = new Map(
  pngLosslessOptimizerSupportedFileTypes.map((type) => [type.extension, type])
);

const supportedByMimeType = new Map(
  pngLosslessOptimizerSupportedFileTypes.flatMap((type) =>
    type.mimeTypes.map((mimeType) => [mimeType.toLowerCase(), type] as const)
  )
);

export function getPngLosslessOptimizerAcceptValue() {
  const extensions = pngLosslessOptimizerSupportedFileTypes.map(
    (type) => type.extension
  );
  const mimeTypes = pngLosslessOptimizerSupportedFileTypes.flatMap(
    (type) => type.mimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectPngLosslessOptimizerFileSupport(
  file: Pick<FileLike, "name" | "type">
) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export async function optimizePngLossless(
  file: FileLike
): Promise<PngLosslessOptimizeResult> {
  const supportedType = detectPngLosslessOptimizerFileSupport(file);

  if (!supportedType) {
    throw new Error("Unsupported file type.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const originalBytes = new Uint8Array(arrayBuffer);
  const parsed = parsePng(originalBytes);
  const optimizedBytes = buildOptimizedPng(originalBytes, parsed.chunks);
  const candidateBytes =
    optimizedBytes.byteLength <= originalBytes.byteLength
      ? optimizedBytes
      : originalBytes;
  const removedChunks = summarizeRemovedChunks(parsed.chunks);
  const keptChunks = summarizeKeptChunks(parsed.chunks);
  const savingsBytes = originalBytes.byteLength - candidateBytes.byteLength;
  const idatChunksBefore = parsed.chunks.filter(
    (chunk) => chunk.type === "IDAT"
  ).length;
  const idatBytes = parsed.chunks
    .filter((chunk) => chunk.type === "IDAT")
    .reduce((total, chunk) => total + chunk.data.byteLength, 0);
  const chunkCountAfter =
    keptChunks.reduce((total, chunk) => total + chunk.count, 0) +
    1 +
    (idatChunksBefore > 0 ? 1 : 0);

  return {
    bitDepth: parsed.bitDepth,
    chunkCountAfter,
    chunkCountBefore: parsed.chunks.length,
    colorType: parsed.colorType,
    colorTypeLabel: formatPngColorType(parsed.colorType),
    fileName: file.name,
    fileTypeLabel: supportedType.label,
    hasSavings: savingsBytes > 0,
    height: parsed.height,
    idatBytes,
    idatChunksAfter: idatChunksBefore > 0 ? 1 : 0,
    idatChunksBefore,
    interlaceMethod: parsed.interlaceMethod,
    isAlreadyOptimized: savingsBytes <= 0,
    keptChunks,
    optimizedBytes: candidateBytes,
    optimizedSize: candidateBytes.byteLength,
    originalSize: originalBytes.byteLength,
    outputFileName: buildOutputFileName(file.name),
    removedBytes: removedChunks.reduce(
      (total, chunk) => total + chunk.bytes,
      0
    ),
    removedChunks,
    savingsBytes,
    savingsPercent:
      originalBytes.byteLength > 0
        ? (savingsBytes / originalBytes.byteLength) * 100
        : 0,
    warnings: buildWarnings(parsed.chunks, savingsBytes),
    width: parsed.width,
  };
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function parsePng(bytes: Uint8Array) {
  if (bytes.byteLength < pngSignature.byteLength) {
    throw new Error("This file is too small to be a PNG image.");
  }

  for (let index = 0; index < pngSignature.byteLength; index += 1) {
    if (bytes[index] !== pngSignature[index]) {
      throw new Error("This file does not have a valid PNG signature.");
    }
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: ParsedPngChunk[] = [];
  let offset = pngSignature.byteLength;

  while (offset + 12 <= bytes.byteLength) {
    const length = view.getUint32(offset, false);
    const typeOffset = offset + 4;
    const dataOffset = offset + 8;
    const crcOffset = dataOffset + length;
    const nextOffset = crcOffset + 4;

    if (nextOffset > bytes.byteLength) {
      throw new Error("PNG chunk data is truncated.");
    }

    const type = readAscii(bytes, typeOffset, 4);
    if (!/^[A-Za-z]{4}$/.test(type)) {
      throw new Error("PNG chunk type is invalid.");
    }

    const expectedCrc = view.getUint32(crcOffset, false);
    const actualCrc = crc32(bytes.subarray(typeOffset, crcOffset));
    if (expectedCrc !== actualCrc) {
      throw new Error(`PNG chunk CRC mismatch in ${type}.`);
    }

    const chunk: ParsedPngChunk = {
      data: bytes.subarray(dataOffset, crcOffset),
      raw: bytes.subarray(offset, nextOffset),
      totalBytes: nextOffset - offset,
      type,
    };
    chunks.push(chunk);
    offset = nextOffset;

    if (type === "IEND") break;
  }

  if (offset !== bytes.byteLength) {
    throw new Error("PNG file has trailing or incomplete data.");
  }

  const ihdr = chunks[0];
  if (!ihdr || ihdr.type !== "IHDR" || ihdr.data.byteLength !== 13) {
    throw new Error("PNG IHDR chunk is missing or invalid.");
  }

  if (!chunks.some((chunk) => chunk.type === "IDAT")) {
    throw new Error("PNG IDAT image data is missing.");
  }

  if (chunks[chunks.length - 1]?.type !== "IEND") {
    throw new Error("PNG IEND trailer is missing.");
  }

  for (const chunk of chunks) {
    if (apngChunks.has(chunk.type)) {
      throw new Error(
        "Animated PNG files are not supported by this lossless optimizer yet."
      );
    }

    if (isCriticalChunk(chunk.type) && !knownCriticalChunks.has(chunk.type)) {
      throw new Error(
        `PNG contains unknown critical chunk ${chunk.type}; optimization was stopped.`
      );
    }
  }

  const ihdrView = new DataView(
    ihdr.data.buffer,
    ihdr.data.byteOffset,
    ihdr.data.byteLength
  );

  return {
    bitDepth: ihdrView.getUint8(8),
    chunks,
    colorType: ihdrView.getUint8(9),
    height: ihdrView.getUint32(4, false),
    interlaceMethod: ihdrView.getUint8(12),
    width: ihdrView.getUint32(0, false),
  };
}

function buildOptimizedPng(
  originalBytes: Uint8Array,
  chunks: ParsedPngChunk[]
) {
  const firstIdatIndex = chunks.findIndex((chunk) => chunk.type === "IDAT");
  const iend = chunks.find((chunk) => chunk.type === "IEND");
  if (firstIdatIndex < 0 || !iend) return originalBytes;

  const beforeIdat: Uint8Array[] = [];
  const afterIdat: Uint8Array[] = [];
  const idatData: Uint8Array[] = [];

  chunks.forEach((chunk, index) => {
    if (chunk.type === "IDAT") {
      idatData.push(chunk.data);
      return;
    }

    if (chunk.type === "IEND") return;
    if (!shouldKeepChunk(chunk.type)) return;

    if (index < firstIdatIndex) {
      beforeIdat.push(chunk.raw);
    } else {
      afterIdat.push(chunk.raw);
    }
  });

  return concatBytes([
    pngSignature,
    ...beforeIdat,
    createPngChunk("IDAT", concatBytes(idatData)),
    ...afterIdat,
    iend.raw,
  ]);
}

function shouldKeepChunk(type: string) {
  if (type === "IDAT" || type === "IEND") return false;
  if (isCriticalChunk(type)) return true;
  return visualAncillaryChunks.has(type);
}

function isCriticalChunk(type: string) {
  return type.charCodeAt(0) >= 65 && type.charCodeAt(0) <= 90;
}

function summarizeKeptChunks(chunks: ParsedPngChunk[]) {
  return summarizeChunks(
    chunks.filter(
      (chunk) =>
        chunk.type !== "IDAT" &&
        chunk.type !== "IEND" &&
        shouldKeepChunk(chunk.type)
    )
  );
}

function summarizeRemovedChunks(chunks: ParsedPngChunk[]) {
  const removed = chunks.filter(
    (chunk) =>
      chunk.type !== "IDAT" &&
      chunk.type !== "IEND" &&
      !shouldKeepChunk(chunk.type)
  );

  return summarizeChunks(removed).map((summary) => ({
    ...summary,
    reason: removalReason(summary.type),
  }));
}

function summarizeChunks(chunks: ParsedPngChunk[]) {
  const summaries = new Map<string, PngChunkSummary>();

  for (const chunk of chunks) {
    const existing = summaries.get(chunk.type) ?? {
      bytes: 0,
      count: 0,
      type: chunk.type,
    };
    existing.bytes += chunk.totalBytes;
    existing.count += 1;
    summaries.set(chunk.type, existing);
  }

  return Array.from(summaries.values()).sort((a, b) =>
    a.type.localeCompare(b.type)
  );
}

function buildWarnings(chunks: ParsedPngChunk[], savingsBytes: number) {
  const warnings: string[] = [];
  const removed = summarizeRemovedChunks(chunks);

  if (removed.length === 0 && savingsBytes <= 0) {
    warnings.push(
      "No removable non-rendering metadata chunks were found, so this PNG was already optimized for this pass."
    );
  }

  if (chunks.some((chunk) => chunk.type === "iCCP")) {
    warnings.push(
      "The embedded ICC profile was preserved to keep color rendering stable."
    );
  }

  if (removed.some((chunk) => chunk.type === "pHYs")) {
    warnings.push(
      "Physical pixel density metadata was removed; pixel dimensions and image data are unchanged."
    );
  }

  return warnings;
}

function removalReason(type: string) {
  const reasons: Record<string, string> = {
    eXIf: "Exif metadata is not required to render PNG pixels.",
    iTXt: "International text metadata was removed.",
    pHYs: "Physical pixel density metadata was removed.",
    tEXt: "Text metadata was removed.",
    tIME: "Timestamp metadata was removed.",
    zTXt: "Compressed text metadata was removed.",
  };

  return reasons[type] ?? "Optional ancillary metadata was removed.";
}

function buildOutputFileName(fileName: string) {
  const extensionIndex = fileName.lastIndexOf(".");
  const baseName =
    extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName;
  const safeBaseName = (baseName || "image")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return `${safeBaseName || "image"}-lossless-optimized.png`;
}

function createPngChunk(type: string, data: Uint8Array) {
  const chunk = new Uint8Array(12 + data.byteLength);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.byteLength, false);
  writeAscii(chunk, 4, type);
  chunk.set(data, 8);
  view.setUint32(
    8 + data.byteLength,
    crc32(chunk.subarray(4, 8 + data.byteLength)),
    false
  );
  return chunk;
}

function concatBytes(parts: Uint8Array[]) {
  const length = parts.reduce((total, part) => total + part.byteLength, 0);
  const output = new Uint8Array(length);
  let offset = 0;

  for (const part of parts) {
    output.set(part, offset);
    offset += part.byteLength;
  }

  return output;
}

function readAscii(bytes: Uint8Array, offset: number, length: number) {
  const chars: string[] = [];
  for (let index = 0; index < length; index += 1) {
    chars.push(String.fromCharCode(bytes[offset + index] ?? 0));
  }
  return chars.join("");
}

function writeAscii(bytes: Uint8Array, offset: number, value: string) {
  for (let index = 0; index < value.length; index += 1) {
    bytes[offset + index] = value.charCodeAt(index);
  }
}

const crcTable = Array.from({ length: 256 }, (_, tableIndex) => {
  let value = tableIndex;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = crcTable[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function formatPngColorType(colorType: number) {
  const labels: Record<number, string> = {
    0: "Grayscale",
    2: "Truecolor RGB",
    3: "Indexed-color palette",
    4: "Grayscale with alpha",
    6: "Truecolor RGB with alpha",
  };

  return labels[colorType] ?? "Unknown PNG color type";
}
