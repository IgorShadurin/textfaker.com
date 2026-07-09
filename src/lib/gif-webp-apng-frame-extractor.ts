import {
  type AnimatedImageFrameAnalysis,
  analyzeAnimatedImageFrames,
  formatAnimatedImageDuration,
  formatAnimatedImageFileSize,
  formatAnimatedImageStatus,
  formatLoopCount,
} from "./animated-image-frame-counter";

export type ExtractedAnimationFrameSummary = {
  delayMs: number | null;
  fileName: string;
  height: number;
  index: number;
  sizeBytes: number;
  timestampMs: number | null;
  width: number;
};

export type GifWebpApngFrameExtractionSummary = {
  analysis: AnimatedImageFrameAnalysis;
  extractedFrameLimitReached: boolean;
  extractedFrames: ExtractedAnimationFrameSummary[];
  fileName: string;
  fileSize: number;
  fileType: string;
};

export type GifWebpApngFrameExtractorParseResult =
  | {
      ok: true;
      analysis: AnimatedImageFrameAnalysis;
    }
  | {
      ok: false;
      error: string;
    };

export const gifWebpApngFrameExtractorSupportedFileTypes = [
  {
    extension: ".gif",
    label: "GIF",
    mimeType: "image/gif",
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeType: "image/webp",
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
];

export function getGifWebpApngFrameExtractorAcceptValue() {
  return gifWebpApngFrameExtractorSupportedFileTypes
    .flatMap((type) => [type.mimeType, type.extension])
    .join(",");
}

export function detectGifWebpApngFrameExtractorFileSupport(file: {
  name?: string;
  type?: string;
}) {
  const mimeType = file.type?.toLowerCase() ?? "";
  const fileName = file.name?.toLowerCase() ?? "";

  return gifWebpApngFrameExtractorSupportedFileTypes.some(
    (type) =>
      mimeType === type.mimeType ||
      (type.mimeType === "image/png" && mimeType === "image/apng") ||
      fileName.endsWith(type.extension)
  );
}

export function analyzeGifWebpApngFrameExtractorInput(
  buffer: ArrayBuffer,
  input: {
    fileName?: string;
    mimeType?: string;
  } = {}
): GifWebpApngFrameExtractorParseResult {
  const parsed = analyzeAnimatedImageFrames(buffer, input);

  if (!parsed.ok) {
    return {
      ok: false,
      error:
        "Choose an animated GIF, WebP, APNG, or PNG file with readable animation metadata.",
    };
  }

  if (!isGifWebpOrPngAnimationFormat(parsed.analysis)) {
    return {
      ok: false,
      error:
        "This extractor supports GIF, animated WebP, and APNG files. AVIF and video files need a different tool.",
    };
  }

  return parsed;
}

export function getGifWebpApngDecodeMimeType(
  analysis: AnimatedImageFrameAnalysis,
  file: {
    name?: string;
    type?: string;
  }
) {
  const mimeType = file.type?.toLowerCase() ?? "";

  if (mimeType === "image/gif" || mimeType === "image/webp") return mimeType;
  if (mimeType === "image/png" || mimeType === "image/apng") {
    return "image/png";
  }

  if (analysis.format === "gif") return "image/gif";
  if (analysis.format === "webp") return "image/webp";
  return "image/png";
}

export function formatExtractedFrameFileName(
  sourceFileName: string,
  frameIndex: number
) {
  const dotIndex = sourceFileName.lastIndexOf(".");
  const baseName =
    dotIndex > 0 ? sourceFileName.slice(0, dotIndex) : sourceFileName;
  const cleanBaseName = baseName
    .trim()
    .replace(/[^a-z0-9._-]+/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const safeBaseName = cleanBaseName || "animated-image";

  return `${safeBaseName}-frame-${String(frameIndex + 1).padStart(3, "0")}.png`;
}

export function createGifWebpApngFrameExtractorCopyText(
  summary: GifWebpApngFrameExtractionSummary
) {
  const { analysis, extractedFrames } = summary;

  return [
    `File: ${summary.fileName}`,
    `File type: ${summary.fileType || analysis.formatLabel}`,
    `File size: ${formatAnimatedImageFileSize(summary.fileSize)}`,
    `Format: ${analysis.formatLabel}`,
    `Status: ${formatAnimatedImageStatus(analysis.status)}`,
    `Detected frame count: ${analysis.frameCount ?? "Not available"}`,
    `Extracted PNG frames: ${extractedFrames.length}`,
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
    `Loop count: ${formatLoopCount(analysis.loopCount)}`,
    `Extraction limit reached: ${
      summary.extractedFrameLimitReached ? "Yes" : "No"
    }`,
    "Frames:",
    ...extractedFrames.map((frame) =>
      [
        `Frame ${frame.index + 1}`,
        `${frame.width} x ${frame.height}px`,
        `delay ${formatFrameDelay(frame.delayMs)}`,
        `timestamp ${formatFrameDelay(frame.timestampMs)}`,
        `${formatAnimatedImageFileSize(frame.sizeBytes)}`,
        frame.fileName,
      ].join(" | ")
    ),
    `Warnings: ${
      analysis.warnings.length > 0 ? analysis.warnings.join("; ") : "None"
    }`,
    `Signals: ${analysis.rawSignals.join("; ")}`,
  ].join("\n");
}

export function formatFrameDelay(valueMs: number | null) {
  if (valueMs === null || !Number.isFinite(valueMs)) return "not available";
  if (valueMs < 1000) return `${formatNumber(valueMs)} ms`;
  return `${formatNumber(valueMs / 1000)} s`;
}

function isGifWebpOrPngAnimationFormat(analysis: AnimatedImageFrameAnalysis) {
  return (
    analysis.format === "gif" ||
    analysis.format === "webp" ||
    analysis.format === "apng"
  );
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
