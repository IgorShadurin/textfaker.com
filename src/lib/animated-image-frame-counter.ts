import {
  commonToolRepairRecommendations,
  type ToolRepairRecommendation,
} from "./tool-repair-recommendations";

export type AnimatedImageFrameFormat = "gif" | "apng" | "webp" | "avif";

export type AnimatedImageFrameStatus = "animated" | "static" | "limited";

export type AnimatedImageLoopCount = number | "infinite" | null;

export type AnimatedImageFrameAnalysis = {
  detectedAnimation: boolean;
  format: AnimatedImageFrameFormat;
  formatLabel: string;
  frameCount: number | null;
  height: number | null;
  isSuccessfulAnimatedResult: boolean;
  loopCount: AnimatedImageLoopCount;
  maxFrameDelayMs: number | null;
  minFrameDelayMs: number | null;
  averageFrameDelayMs: number | null;
  frameDelaysMs: number[];
  rawSignals: string[];
  status: AnimatedImageFrameStatus;
  timingFrameCount: number;
  totalDurationMs: number | null;
  warnings: string[];
  width: number | null;
};

export type AnimatedImageFrameParseResult =
  | {
      ok: true;
      analysis: AnimatedImageFrameAnalysis;
    }
  | {
      ok: false;
      error: string;
    };

export const animatedImageFrameCounterSupportedFileTypes = [
  {
    extension: ".gif",
    label: "GIF",
    mimeType: "image/gif",
  },
  {
    extension: ".png",
    label: "PNG/APNG",
    mimeType: "image/png",
  },
  {
    extension: ".apng",
    label: "APNG",
    mimeType: "image/apng",
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeType: "image/webp",
  },
  {
    extension: ".avif",
    label: "AVIF",
    mimeType: "image/avif",
  },
];

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function getAnimatedImageFrameCounterAcceptValue() {
  return animatedImageFrameCounterSupportedFileTypes
    .flatMap((type) => [type.mimeType, type.extension])
    .join(",");
}

export function detectAnimatedImageFrameCounterFileSupport(file: {
  name?: string;
  type?: string;
}) {
  const mimeType = file.type?.toLowerCase() ?? "";
  const fileName = file.name?.toLowerCase() ?? "";

  return animatedImageFrameCounterSupportedFileTypes.some(
    (type) =>
      mimeType === type.mimeType ||
      (type.mimeType === "image/png" && mimeType === "image/apng") ||
      fileName.endsWith(type.extension)
  );
}

export function analyzeAnimatedImageFrames(
  buffer: ArrayBuffer,
  input: {
    fileName?: string;
    mimeType?: string;
  } = {}
): AnimatedImageFrameParseResult {
  const bytes = new Uint8Array(buffer);

  if (bytes.length < 8) {
    return { ok: false, error: "The file is too small to read as an image." };
  }

  if (isGif(bytes)) {
    return { ok: true, analysis: parseGif(bytes) };
  }

  if (isPng(bytes)) {
    return { ok: true, analysis: parsePngOrApng(bytes) };
  }

  if (isWebp(bytes)) {
    return { ok: true, analysis: parseWebp(bytes) };
  }

  if (isAvifLike(bytes, input.mimeType, input.fileName)) {
    return { ok: true, analysis: parseAvif(bytes) };
  }

  return {
    ok: false,
    error:
      "Choose an animated GIF, APNG/PNG, WebP, or AVIF image file to count frames.",
  };
}

export function createAnimatedImageFrameCopyText(
  analysis: AnimatedImageFrameAnalysis,
  file: {
    fileName: string;
    fileSize: number;
    fileType: string;
  }
) {
  return [
    `File: ${file.fileName}`,
    `File type: ${file.fileType || analysis.formatLabel}`,
    `File size: ${formatAnimatedImageFileSize(file.fileSize)}`,
    `Format: ${analysis.formatLabel}`,
    `Status: ${formatAnimatedImageStatus(analysis.status)}`,
    `Frame count: ${analysis.frameCount ?? "Not available"}`,
    `Dimensions: ${
      analysis.width && analysis.height
        ? `${analysis.width} x ${analysis.height}px`
        : "Not available"
    }`,
    `Total duration: ${
      analysis.totalDurationMs === null
        ? "Not available"
        : formatAnimatedImageDuration(analysis.totalDurationMs)
    }`,
    `Average frame delay: ${
      analysis.averageFrameDelayMs === null
        ? "Not available"
        : `${formatNumber(analysis.averageFrameDelayMs)} ms`
    }`,
    `Minimum frame delay: ${
      analysis.minFrameDelayMs === null
        ? "Not available"
        : `${formatNumber(analysis.minFrameDelayMs)} ms`
    }`,
    `Maximum frame delay: ${
      analysis.maxFrameDelayMs === null
        ? "Not available"
        : `${formatNumber(analysis.maxFrameDelayMs)} ms`
    }`,
    `Loop count: ${formatLoopCount(analysis.loopCount)}`,
    `Frame delays: ${
      analysis.frameDelaysMs.length > 0
        ? analysis.frameDelaysMs
            .map((delay) => `${formatNumber(delay)} ms`)
            .join(", ")
        : "Not available"
    }`,
    `Warnings: ${
      analysis.warnings.length > 0 ? analysis.warnings.join("; ") : "None"
    }`,
    `Signals: ${analysis.rawSignals.join("; ")}`,
  ].join("\n");
}

export function formatAnimatedImageDuration(durationMs: number) {
  if (durationMs < 1000) {
    return `${formatNumber(durationMs)} ms`;
  }

  return `${formatNumber(durationMs / 1000)} s`;
}

export function formatAnimatedImageFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024)} KB`;
  return `${formatNumber(bytes / (1024 * 1024))} MB`;
}

export function formatAnimatedImageStatus(status: AnimatedImageFrameStatus) {
  if (status === "animated") return "Animated";
  if (status === "limited") return "Limited animation metadata";
  return "Static";
}

export function formatLoopCount(loopCount: AnimatedImageLoopCount) {
  if (loopCount === "infinite") return "Infinite";
  if (typeof loopCount === "number") return String(loopCount);
  return "Not available";
}

export function getAnimatedImageFrameRepairRecommendations(
  analysis: AnimatedImageFrameAnalysis
): ToolRepairRecommendation[] {
  if (analysis.status !== "animated" && analysis.status !== "limited") {
    return [];
  }

  return [commonToolRepairRecommendations.gifWebpApngFrameExtractor];
}

function parseGif(bytes: Uint8Array): AnimatedImageFrameAnalysis {
  const warnings: string[] = [];
  const delays: number[] = [];
  const rawSignals = ["GIF header detected"];
  const width = readUint16LE(bytes, 6);
  const height = readUint16LE(bytes, 8);
  const packed = bytes[10] ?? 0;
  let offset = 13;
  let pendingDelayMs: number | null = null;
  let loopCount: AnimatedImageLoopCount = null;
  let frameCount = 0;

  if (packed & 0x80) {
    offset += 3 * 2 ** ((packed & 0x07) + 1);
  }

  while (offset < bytes.length) {
    const block = bytes[offset];
    offset += 1;

    if (block === 0x3b) break;

    if (block === 0x21) {
      const label = bytes[offset];
      offset += 1;

      if (label === 0xf9) {
        const blockSize = bytes[offset] ?? 0;
        offset += 1;
        if (blockSize >= 4 && offset + blockSize <= bytes.length) {
          const delayCs = readUint16LE(bytes, offset + 1);
          pendingDelayMs = delayCs * 10;
          rawSignals.push(`GIF Graphic Control Extension delay ${delayCs}cs`);
        }
        offset += blockSize;
        if (bytes[offset] === 0x00) offset += 1;
        continue;
      }

      if (label === 0xff) {
        const blockSize = bytes[offset] ?? 0;
        offset += 1;
        const appId = ascii(bytes, offset, offset + blockSize);
        offset += blockSize;

        while (offset < bytes.length) {
          const subBlockSize = bytes[offset] ?? 0;
          offset += 1;
          if (subBlockSize === 0) break;

          if (
            appId.startsWith("NETSCAPE") &&
            subBlockSize >= 3 &&
            bytes[offset] === 0x01
          ) {
            const loopValue = readUint16LE(bytes, offset + 1);
            loopCount = loopValue === 0 ? "infinite" : loopValue;
            rawSignals.push("GIF NETSCAPE loop extension detected");
          }
          offset += subBlockSize;
        }
        continue;
      }

      offset = skipGifSubBlocks(bytes, offset);
      continue;
    }

    if (block === 0x2c) {
      if (offset + 9 > bytes.length) {
        warnings.push("GIF image descriptor ended before all frame fields.");
        break;
      }

      frameCount += 1;
      offset += 8;
      const imagePacked = bytes[offset] ?? 0;
      offset += 1;

      if (pendingDelayMs !== null) {
        delays.push(pendingDelayMs);
        if (pendingDelayMs === 0) {
          warnings.push("At least one GIF frame uses a zero delay value.");
        }
      }
      pendingDelayMs = null;

      if (imagePacked & 0x80) {
        offset += 3 * 2 ** ((imagePacked & 0x07) + 1);
      }

      offset += 1;
      offset = skipGifSubBlocks(bytes, offset);
      continue;
    }

    warnings.push(`Stopped at an unknown GIF block: 0x${block?.toString(16)}`);
    break;
  }

  if (frameCount === 0) {
    warnings.push("No GIF image descriptor frames were found.");
  }

  return buildAnalysis({
    format: "gif",
    formatLabel: "GIF",
    frameCount,
    width,
    height,
    loopCount,
    delays,
    warnings,
    rawSignals: [
      ...rawSignals,
      `GIF image descriptor frame count: ${frameCount}`,
    ],
  });
}

function parsePngOrApng(bytes: Uint8Array): AnimatedImageFrameAnalysis {
  const warnings: string[] = [];
  const delays: number[] = [];
  const rawSignals = ["PNG signature detected"];
  let offset = 8;
  let width: number | null = null;
  let height: number | null = null;
  let seenIdat = false;
  let declaredFrameCount: number | null = null;
  let frameControlCount = 0;
  let loopCount: AnimatedImageLoopCount = null;
  let actlBeforeIdat = false;

  while (offset + 8 <= bytes.length) {
    const length = readUint32BE(bytes, offset);
    const type = ascii(bytes, offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;

    if (dataEnd + 4 > bytes.length) {
      warnings.push(`PNG chunk ${type} is truncated.`);
      break;
    }

    if (type === "IHDR" && length >= 8) {
      width = readUint32BE(bytes, dataStart);
      height = readUint32BE(bytes, dataStart + 4);
      rawSignals.push(`PNG IHDR dimensions ${width}x${height}`);
    }

    if (type === "acTL" && length >= 8) {
      declaredFrameCount = readUint32BE(bytes, dataStart);
      const plays = readUint32BE(bytes, dataStart + 4);
      loopCount = plays === 0 ? "infinite" : plays;
      actlBeforeIdat = !seenIdat;
      rawSignals.push(`APNG acTL declared ${declaredFrameCount} frames`);
      if (seenIdat) {
        warnings.push("APNG acTL chunk appears after IDAT, which is invalid.");
      }
    }

    if (type === "fcTL" && length >= 26) {
      frameControlCount += 1;
      const delayNumerator = readUint16BE(bytes, dataStart + 20);
      const delayDenominatorRaw = readUint16BE(bytes, dataStart + 22);
      const delayDenominator =
        delayDenominatorRaw === 0 ? 100 : delayDenominatorRaw;
      const delayMs = (delayNumerator * 1000) / delayDenominator;
      delays.push(delayMs);
      if (delayNumerator === 0) {
        warnings.push("At least one APNG frame uses a zero delay numerator.");
      }
    }

    if (type === "IDAT") {
      seenIdat = true;
    }

    if (type === "IEND") break;

    offset = dataEnd + 4;
  }

  if (
    declaredFrameCount !== null &&
    frameControlCount > 0 &&
    declaredFrameCount !== frameControlCount
  ) {
    warnings.push(
      `APNG acTL declares ${declaredFrameCount} frames, but ${frameControlCount} fcTL chunks were found.`
    );
  }

  const frameCount =
    actlBeforeIdat && declaredFrameCount !== null
      ? declaredFrameCount
      : frameControlCount > 0
      ? frameControlCount
      : 1;

  return buildAnalysis({
    format: "apng",
    formatLabel: actlBeforeIdat ? "APNG" : "PNG",
    frameCount,
    width,
    height,
    loopCount,
    delays,
    warnings,
    rawSignals: [
      ...rawSignals,
      actlBeforeIdat
        ? `APNG fcTL frame controls found: ${frameControlCount}`
        : "No APNG acTL chunk before IDAT",
    ],
    forceStatic: !actlBeforeIdat,
  });
}

function parseWebp(bytes: Uint8Array): AnimatedImageFrameAnalysis {
  const warnings: string[] = [];
  const delays: number[] = [];
  const rawSignals = ["RIFF WebP container detected"];
  let offset = 12;
  let width: number | null = null;
  let height: number | null = null;
  let animationFlag = false;
  let loopCount: AnimatedImageLoopCount = null;
  let frameCount = 0;

  while (offset + 8 <= bytes.length) {
    const type = ascii(bytes, offset, offset + 4);
    const size = readUint32LE(bytes, offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + size;

    if (dataEnd > bytes.length) {
      warnings.push(`WebP chunk ${type} is truncated.`);
      break;
    }

    if (type === "VP8X" && size >= 10) {
      const flags = bytes[dataStart] ?? 0;
      animationFlag = Boolean(flags & 0x02);
      width = readUint24LE(bytes, dataStart + 4) + 1;
      height = readUint24LE(bytes, dataStart + 7) + 1;
      rawSignals.push(
        `WebP VP8X ${
          animationFlag ? "animation" : "static"
        } flag, canvas ${width}x${height}`
      );
    }

    if (type === "ANIM" && size >= 6) {
      const loopValue = readUint16LE(bytes, dataStart + 4);
      loopCount = loopValue === 0 ? "infinite" : loopValue;
      rawSignals.push("WebP ANIM global chunk detected");
    }

    if (type === "ANMF" && size >= 16) {
      frameCount += 1;
      const durationMs = readUint24LE(bytes, dataStart + 12);
      delays.push(durationMs);
      if (durationMs === 0) {
        warnings.push("At least one WebP ANMF frame uses zero duration.");
      }
    }

    offset = dataEnd + (size % 2);
  }

  if (animationFlag && frameCount === 0) {
    warnings.push("WebP VP8X marks animation, but no ANMF frames were parsed.");
  }

  return buildAnalysis({
    format: "webp",
    formatLabel: "WebP",
    frameCount: frameCount > 0 ? frameCount : 1,
    width,
    height,
    loopCount,
    delays,
    warnings,
    rawSignals: [...rawSignals, `WebP ANMF frame count: ${frameCount}`],
    forceStatic: !animationFlag && frameCount === 0,
    forceLimited: animationFlag && frameCount === 0,
  });
}

function parseAvif(bytes: Uint8Array): AnimatedImageFrameAnalysis {
  const warnings: string[] = [];
  const rawSignals: string[] = [];
  const brands = readIsoBrands(bytes);
  const isSequenceBrand = brands.includes("avis");
  const delays: number[] = [];
  const sampleCounts: number[] = [];
  let width: number | null = null;
  let height: number | null = null;
  let timescale: number | null = null;
  let totalDurationMs: number | null = null;

  rawSignals.push(`AVIF brands: ${brands.join(", ") || "none"}`);

  walkIsoBoxes(bytes, 0, bytes.length, 0, (box) => {
    if (box.type === "mdhd") {
      const version = bytes[box.dataStart] ?? 0;
      if (version === 0 && box.dataStart + 20 <= box.dataEnd) {
        timescale = readUint32BE(bytes, box.dataStart + 12);
      }
      if (version === 1 && box.dataStart + 28 <= box.dataEnd) {
        timescale = readUint32BE(bytes, box.dataStart + 20);
      }
    }

    if (box.type === "stsz" && box.dataStart + 12 <= box.dataEnd) {
      const sampleCount = readUint32BE(bytes, box.dataStart + 8);
      sampleCounts.push(sampleCount);
      rawSignals.push(`AVIF stsz sample count ${sampleCount}`);
    }

    if (box.type === "stts" && box.dataStart + 8 <= box.dataEnd) {
      const entryCount = readUint32BE(bytes, box.dataStart + 4);
      let offset = box.dataStart + 8;
      let durationUnits = 0;
      let timingSamples = 0;

      for (let index = 0; index < entryCount; index += 1) {
        if (offset + 8 > box.dataEnd) break;
        const count = readUint32BE(bytes, offset);
        const delta = readUint32BE(bytes, offset + 4);
        timingSamples += count;
        durationUnits += count * delta;
        if (timescale && timescale > 0) {
          const delayMs = (delta / timescale) * 1000;
          for (
            let delayIndex = 0;
            delayIndex < Math.min(count, 500);
            delayIndex += 1
          ) {
            delays.push(delayMs);
          }
        }
        offset += 8;
      }

      if (timescale && timescale > 0) {
        totalDurationMs = (durationUnits / timescale) * 1000;
      }
      if (timingSamples > 0) {
        sampleCounts.push(timingSamples);
      }
    }

    if (box.type === "ispe" && box.dataStart + 12 <= box.dataEnd) {
      width = readUint32BE(bytes, box.dataStart + 4);
      height = readUint32BE(bytes, box.dataStart + 8);
      rawSignals.push(`AVIF ispe dimensions ${width}x${height}`);
    }
  });

  const frameCount = sampleCounts.length > 0 ? Math.max(...sampleCounts) : null;

  if (isSequenceBrand && (!frameCount || frameCount <= 1)) {
    warnings.push(
      "AVIF image-sequence brand detected, but frame samples could not be counted reliably in this browser-local parser."
    );
  }

  const analysis = buildAnalysis({
    format: "avif",
    formatLabel: isSequenceBrand ? "Animated AVIF" : "AVIF",
    frameCount: frameCount ?? 1,
    width,
    height,
    loopCount: null,
    delays,
    warnings,
    rawSignals,
    forceStatic: !isSequenceBrand && (!frameCount || frameCount <= 1),
    forceLimited: isSequenceBrand && (!frameCount || frameCount <= 1),
  });

  return {
    ...analysis,
    totalDurationMs: totalDurationMs ?? analysis.totalDurationMs,
  };
}

function buildAnalysis(input: {
  delays: number[];
  forceLimited?: boolean;
  forceStatic?: boolean;
  format: AnimatedImageFrameFormat;
  formatLabel: string;
  frameCount: number | null;
  height: number | null;
  loopCount: AnimatedImageLoopCount;
  rawSignals: string[];
  warnings: string[];
  width: number | null;
}): AnimatedImageFrameAnalysis {
  const timing = summarizeDelays(input.delays);
  const detectedAnimation =
    !input.forceStatic && Boolean(input.frameCount && input.frameCount > 1);
  const status: AnimatedImageFrameStatus = input.forceLimited
    ? "limited"
    : detectedAnimation
    ? "animated"
    : "static";

  return {
    detectedAnimation,
    format: input.format,
    formatLabel: input.formatLabel,
    frameCount: input.frameCount,
    height: input.height,
    isSuccessfulAnimatedResult:
      status === "animated" &&
      Boolean(input.frameCount && input.frameCount > 1),
    loopCount: input.loopCount,
    maxFrameDelayMs: timing.maxFrameDelayMs,
    minFrameDelayMs: timing.minFrameDelayMs,
    averageFrameDelayMs: timing.averageFrameDelayMs,
    frameDelaysMs: timing.frameDelaysMs,
    rawSignals: input.rawSignals,
    status,
    timingFrameCount: timing.timingFrameCount,
    totalDurationMs: timing.totalDurationMs,
    warnings: input.warnings,
    width: input.width,
  };
}

function summarizeDelays(delays: number[]) {
  const usableDelays = delays.filter((delay) => Number.isFinite(delay));

  if (usableDelays.length === 0) {
    return {
      averageFrameDelayMs: null,
      frameDelaysMs: [],
      maxFrameDelayMs: null,
      minFrameDelayMs: null,
      timingFrameCount: 0,
      totalDurationMs: null,
    };
  }

  const totalDurationMs = usableDelays.reduce((sum, delay) => sum + delay, 0);

  return {
    averageFrameDelayMs: totalDurationMs / usableDelays.length,
    frameDelaysMs: usableDelays,
    maxFrameDelayMs: Math.max(...usableDelays),
    minFrameDelayMs: Math.min(...usableDelays),
    timingFrameCount: usableDelays.length,
    totalDurationMs,
  };
}

function skipGifSubBlocks(bytes: Uint8Array, startOffset: number) {
  let offset = startOffset;

  while (offset < bytes.length) {
    const blockSize = bytes[offset] ?? 0;
    offset += 1;
    if (blockSize === 0) break;
    offset += blockSize;
  }

  return offset;
}

function isGif(bytes: Uint8Array) {
  const header = ascii(bytes, 0, 6);
  return header === "GIF87a" || header === "GIF89a";
}

function isPng(bytes: Uint8Array) {
  return pngSignature.every((byte, index) => bytes[index] === byte);
}

function isWebp(bytes: Uint8Array) {
  return ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP";
}

function isAvifLike(bytes: Uint8Array, mimeType?: string, fileName?: string) {
  if (mimeType?.toLowerCase() === "image/avif") return true;
  if (fileName?.toLowerCase().endsWith(".avif")) return true;
  const brands = readIsoBrands(bytes);
  return brands.includes("avif") || brands.includes("avis");
}

function readIsoBrands(bytes: Uint8Array) {
  if (bytes.length < 16 || ascii(bytes, 4, 8) !== "ftyp") return [];
  const boxSize = readUint32BE(bytes, 0);
  const end = Math.min(boxSize || bytes.length, bytes.length);
  const brands = [ascii(bytes, 8, 12)];

  for (let offset = 16; offset + 4 <= end; offset += 4) {
    brands.push(ascii(bytes, offset, offset + 4));
  }

  return brands.filter(Boolean);
}

type IsoBox = {
  dataEnd: number;
  dataStart: number;
  end: number;
  start: number;
  type: string;
};

const isoContainerBoxes = new Set([
  "moov",
  "trak",
  "mdia",
  "minf",
  "stbl",
  "edts",
  "dinf",
  "iprp",
  "ipco",
]);

function walkIsoBoxes(
  bytes: Uint8Array,
  start: number,
  end: number,
  depth: number,
  visit: (box: IsoBox) => void
) {
  if (depth > 8) return;

  let offset = start;
  while (offset + 8 <= end) {
    const size32 = readUint32BE(bytes, offset);
    const type = ascii(bytes, offset + 4, offset + 8);
    let headerSize = 8;
    let size = size32;

    if (size32 === 1 && offset + 16 <= end) {
      const size64 = readUint64BE(bytes, offset + 8);
      if (size64 > Number.MAX_SAFE_INTEGER) break;
      size = Number(size64);
      headerSize = 16;
    }

    if (size === 0) size = end - offset;
    if (size < headerSize || offset + size > end) break;

    const box: IsoBox = {
      dataEnd: offset + size,
      dataStart: offset + headerSize,
      end: offset + size,
      start: offset,
      type,
    };
    visit(box);

    if (type === "meta") {
      walkIsoBoxes(bytes, box.dataStart + 4, box.dataEnd, depth + 1, visit);
    } else if (isoContainerBoxes.has(type)) {
      walkIsoBoxes(bytes, box.dataStart, box.dataEnd, depth + 1, visit);
    }

    offset += size;
  }
}

function ascii(bytes: Uint8Array, start: number, end: number) {
  let value = "";
  for (let index = start; index < end && index < bytes.length; index += 1) {
    value += String.fromCharCode(bytes[index] ?? 0);
  }
  return value;
}

function readUint16LE(bytes: Uint8Array, offset: number) {
  return (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8);
}

function readUint16BE(bytes: Uint8Array, offset: number) {
  return ((bytes[offset] ?? 0) << 8) | (bytes[offset + 1] ?? 0);
}

function readUint24LE(bytes: Uint8Array, offset: number) {
  return (
    (bytes[offset] ?? 0) |
    ((bytes[offset + 1] ?? 0) << 8) |
    ((bytes[offset + 2] ?? 0) << 16)
  );
}

function readUint32LE(bytes: Uint8Array, offset: number) {
  return (
    ((bytes[offset] ?? 0) |
      ((bytes[offset + 1] ?? 0) << 8) |
      ((bytes[offset + 2] ?? 0) << 16) |
      ((bytes[offset + 3] ?? 0) << 24)) >>>
    0
  );
}

function readUint32BE(bytes: Uint8Array, offset: number) {
  return (
    (((bytes[offset] ?? 0) << 24) |
      ((bytes[offset + 1] ?? 0) << 16) |
      ((bytes[offset + 2] ?? 0) << 8) |
      (bytes[offset + 3] ?? 0)) >>>
    0
  );
}

function readUint64BE(bytes: Uint8Array, offset: number) {
  const high = BigInt(readUint32BE(bytes, offset));
  const low = BigInt(readUint32BE(bytes, offset + 4));
  return high * BigInt(4294967296) + low;
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
