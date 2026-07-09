"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  type AnimatedImageFrameAnalysis,
  formatAnimatedImageDuration,
  formatAnimatedImageFileSize,
  formatAnimatedImageStatus,
  formatLoopCount,
} from "@/lib/animated-image-frame-counter";
import {
  type ExtractedAnimationFrameSummary,
  analyzeGifWebpApngFrameExtractorInput,
  createGifWebpApngFrameExtractorCopyText,
  formatExtractedFrameFileName,
  formatFrameDelay,
  getGifWebpApngDecodeMimeType,
  getGifWebpApngFrameExtractorAcceptValue,
  detectGifWebpApngFrameExtractorFileSupport,
} from "@/lib/gif-webp-apng-frame-extractor";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type ToolState = "idle" | "reading" | "ready" | "error" | "locked";

type ExtractedAnimationFrame = ExtractedAnimationFrameSummary & {
  objectUrl: string;
};

type FrameExtractorResult = {
  analysis: AnimatedImageFrameAnalysis;
  extractedFrameLimitReached: boolean;
  fileName: string;
  fileSize: number;
  fileType: string;
  frames: ExtractedAnimationFrame[];
  sourcePreviewUrl: string;
};

type BrowserImageDecoderConstructor = new (options: {
  data: BufferSource;
  type: string;
}) => BrowserImageDecoder;

type BrowserImageDecoder = {
  close?: () => void;
  decode: (options: { frameIndex: number }) => Promise<{
    complete?: boolean;
    image: BrowserVideoFrame;
  }>;
  tracks: {
    ready: Promise<void>;
    selectedTrack?: {
      frameCount?: number | null;
    };
  };
};

type BrowserVideoFrame = {
  close?: () => void;
  codedHeight?: number;
  codedWidth?: number;
  displayHeight?: number;
  displayWidth?: number;
  duration?: number | null;
};

const acceptValue = getGifWebpApngFrameExtractorAcceptValue();
const maxFileSize = 100 * 1024 * 1024;
const maxExtractedFrames = 200;
const maxFramePixels = 40_000_000;
const toolSlug = "gif-webp-apng-frame-extractor";

export function GifWebpApngFrameExtractorTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCreatingCheckoutSession,
    isProcessingPayment,
    paymentNotice,
    recordToolUse,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  } = useToolAccess(toolSlug);
  const resultRef = useRef<FrameExtractorResult | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [result, setResult] = useState<FrameExtractorResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const clearResultUrls = useCallback(
    (current: FrameExtractorResult | null) => {
      if (!current) return;
      URL.revokeObjectURL(current.sourcePreviewUrl);
      current.frames.forEach((frame) => URL.revokeObjectURL(frame.objectUrl));
    },
    []
  );

  const resetResult = useCallback(() => {
    setResult((current) => {
      clearResultUrls(current);
      return null;
    });
    setCopied(false);
  }, [clearResultUrls]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      clearResultUrls(resultRef.current);
    };
  }, [clearResultUrls]);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult, setPaymentNotice]);

  const extractFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);
      setCopied(false);

      if (!detectGifWebpApngFrameExtractorFileSupport(file)) {
        setState("error");
        setMessage("Choose a GIF, animated WebP, APNG, or PNG image file.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an animated image up to 100 MB.");
        return;
      }

      try {
        const buffer = await file.arrayBuffer();
        const parsed = analyzeGifWebpApngFrameExtractorInput(buffer, {
          fileName: file.name,
          mimeType: file.type,
        });

        if (!parsed.ok) {
          setState("error");
          setMessage(parsed.error);
          return;
        }

        if (!parsed.analysis.isSuccessfulAnimatedResult) {
          setState("error");
          setMessage(
            parsed.analysis.status === "static"
              ? "This file is readable, but it is static and has no animation frames to extract."
              : "Animation metadata was detected, but there are not enough readable frames to extract."
          );
          return;
        }

        const ImageDecoderConstructor = (
          globalThis as typeof globalThis & {
            ImageDecoder?: BrowserImageDecoderConstructor;
          }
        ).ImageDecoder;

        if (!ImageDecoderConstructor) {
          setState("error");
          setMessage(
            `${parsed.analysis.formatLabel} animation metadata was found, but this browser does not expose ImageDecoder for frame extraction. Try the latest Chrome or Edge.`
          );
          return;
        }

        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage("Frames are ready to extract. Sign in to view them.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "Frames are ready to extract. Upgrade to view more tools."
          );
          setShowPaymentRequiredModal(true);
          return;
        }

        const extraction = await decodeFrames({
          analysis: parsed.analysis,
          buffer,
          decoderConstructor: ImageDecoderConstructor,
          file,
        });

        if (extraction.frames.length === 0) {
          setState("error");
          setMessage(
            "Animation metadata was found, but no PNG frames could be decoded from this file."
          );
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          extraction.frames.forEach((frame) =>
            URL.revokeObjectURL(frame.objectUrl)
          );
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        setResult({
          analysis: extraction.analysis,
          extractedFrameLimitReached: extraction.limitReached,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || extraction.analysis.formatLabel,
          frames: extraction.frames,
          sourcePreviewUrl: URL.createObjectURL(file),
        });
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This animated image could not be decoded into PNG frames."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      resetResult,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void extractFile(file);
  };

  const copyText = useMemo(() => {
    if (!result) return "";
    return createGifWebpApngFrameExtractorCopyText({
      analysis: result.analysis,
      extractedFrameLimitReached: result.extractedFrameLimitReached,
      extractedFrames: result.frames,
      fileName: result.fileName,
      fileSize: result.fileSize,
      fileType: result.fileType,
    });
  }, [result]);

  const copyAll = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
        <ToolUploadDropZone
          accept={acceptValue}
          ariaLabel="Choose or drop a GIF, WebP, or APNG image to extract frames"
          className="min-h-[360px]"
          disabled={state === "reading"}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="mb-5 rounded-full border bg-background p-5 text-muted-foreground">
            {state === "reading" ? (
              <Loader2 className="h-10 w-10 animate-spin" />
            ) : result ? (
              <FileImage className="h-10 w-10" />
            ) : (
              <UploadCloud className="h-10 w-10" />
            )}
          </div>

          {result ? (
            <div className="mb-5 w-full max-w-sm overflow-hidden rounded-lg border bg-background">
              <img
                src={result.sourcePreviewUrl}
                alt={`${result.fileName} animated image preview`}
                className="mx-auto max-h-40 w-full object-contain"
              />
            </div>
          ) : null}

          <h2 className="text-2xl font-semibold text-foreground">
            Choose an animated image
          </h2>
          <p className="mt-2 text-muted-foreground">
            GIF, animated WebP, APNG, or PNG files up to 100 MB.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={state === "reading"}
            >
              <ImageIcon className="mr-2 h-4 w-4" />
              Select image
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
          <p className="mt-5 max-w-md rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
            Frames are decoded locally in the browser. Static files, unsupported
            files, and decode errors do not consume a tool use.
          </p>
          {result ? (
            <div className="mt-4 flex max-w-full flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md border bg-background px-3 py-1">
                {result.fileName}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {formatAnimatedImageFileSize(result.fileSize)}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {result.fileType}
              </span>
            </div>
          ) : null}
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-4">
          {result ? (
            <ResultPanel copied={copied} onCopy={copyAll} result={result} />
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <FileImage className="h-7 w-7" />
              </div>
              <p className="font-semibold text-foreground">
                Extracted frames appear here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Upload an animated GIF, WebP, or APNG to get PNG frame previews,
                download links, timing, dimensions, and a copy-ready report.
              </p>
            </div>
          )}

          {paymentNotice ? (
            <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
              {paymentNotice.text}
            </StatusNote>
          ) : null}
          {message ? (
            <StatusNote
              tone={state === "error" || state === "locked" ? "error" : "info"}
              icon={
                state === "locked" ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )
              }
            >
              {message}
            </StatusNote>
          ) : null}
        </div>
      </div>

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
        paymentOpen={showPaymentRequiredModal}
        loginOpen={showLoginRequiredModal}
      />
    </div>
  );
}

function ResultPanel({
  copied,
  onCopy,
  result,
}: {
  copied: boolean;
  onCopy: () => void;
  result: FrameExtractorResult;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                PNG frames extracted
              </p>
            </div>
            <p className="mt-3 font-mono text-3xl font-semibold text-foreground">
              {result.frames.length}
            </p>
            <p className="text-sm text-muted-foreground">
              {result.frames.length === 1 ? "frame" : "frames"} from{" "}
              {result.analysis.formatLabel}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all extracted frame results"
            onClick={onCopy}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric
          label="Detected frames"
          value={result.analysis.frameCount ?? "Not available"}
        />
        <Metric
          label="Extracted frames"
          value={
            result.extractedFrameLimitReached
              ? `${result.frames.length} of ${result.analysis.frameCount}`
              : result.frames.length
          }
        />
        <Metric
          label="Dimensions"
          value={
            result.analysis.width && result.analysis.height
              ? `${result.analysis.width} x ${result.analysis.height}px`
              : "Not available"
          }
        />
        <Metric
          label="Total duration"
          value={
            result.analysis.totalDurationMs === null
              ? "Not available"
              : formatAnimatedImageDuration(result.analysis.totalDurationMs)
          }
        />
        <Metric
          label="Average delay"
          value={
            result.analysis.averageFrameDelayMs === null
              ? "Not available"
              : formatFrameDelay(result.analysis.averageFrameDelayMs)
          }
        />
        <Metric
          label="Loop count"
          value={formatLoopCount(result.analysis.loopCount)}
        />
        <Metric
          label="Status"
          value={formatAnimatedImageStatus(result.analysis.status)}
        />
        <Metric
          label="Source size"
          value={formatAnimatedImageFileSize(result.fileSize)}
        />
      </div>

      {result.extractedFrameLimitReached ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">
          This animation has more than {maxExtractedFrames} detected frames, so
          the browser extracted the first {maxExtractedFrames} PNG frames to
          keep the page responsive.
        </div>
      ) : null}

      {result.analysis.warnings.length > 0 ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
          <p className="text-sm font-semibold text-foreground">Warnings</p>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {result.analysis.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-foreground">
            Frame previews
          </h3>
          {copied ? (
            <p className="text-sm text-muted-foreground">
              Extracted frame report copied.
            </p>
          ) : null}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {result.frames.map((frame) => (
            <article
              key={frame.objectUrl}
              className="overflow-hidden rounded-lg border bg-card"
            >
              <div className="flex aspect-square items-center justify-center bg-muted/30">
                <img
                  src={frame.objectUrl}
                  alt={`Extracted frame ${frame.index + 1} from ${
                    result.fileName
                  }`}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="space-y-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      Frame {frame.index + 1}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {frame.width} x {frame.height}px
                    </p>
                  </div>
                  <a
                    href={frame.objectUrl}
                    download={frame.fileName}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background text-foreground hover:bg-muted"
                    aria-label={`Download frame ${frame.index + 1} as PNG`}
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </div>
                <dl className="grid gap-1 text-xs text-muted-foreground">
                  <div className="flex justify-between gap-2">
                    <dt>Delay</dt>
                    <dd className="font-mono">
                      {formatFrameDelay(frame.delayMs)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Timestamp</dt>
                    <dd className="font-mono">
                      {formatFrameDelay(frame.timestampMs)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>PNG size</dt>
                    <dd className="font-mono">
                      {formatAnimatedImageFileSize(frame.sizeBytes)}
                    </dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="text-sm font-semibold text-foreground">Parser signals</p>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {result.analysis.rawSignals.map((signal) => (
            <li key={signal}>{signal}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words font-mono text-sm text-foreground">
        {value}
      </p>
    </div>
  );
}

function StatusNote({
  children,
  icon,
  tone = "info",
}: {
  children: ReactNode;
  icon: ReactNode;
  tone?: "info" | "error";
}) {
  return (
    <div
      className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${
        tone === "error"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "bg-muted/25 text-muted-foreground"
      }`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function decodeFrames({
  analysis,
  buffer,
  decoderConstructor,
  file,
}: {
  analysis: FrameExtractorResult["analysis"];
  buffer: ArrayBuffer;
  decoderConstructor: BrowserImageDecoderConstructor;
  file: File;
}) {
  const decoder = new decoderConstructor({
    data: buffer,
    type: getGifWebpApngDecodeMimeType(analysis, file),
  });
  const frames: ExtractedAnimationFrame[] = [];
  const warnings = [...analysis.warnings];

  try {
    await decoder.tracks.ready;

    const reportedFrameCount =
      typeof decoder.tracks.selectedTrack?.frameCount === "number" &&
      decoder.tracks.selectedTrack.frameCount > 0
        ? decoder.tracks.selectedTrack.frameCount
        : analysis.frameCount;

    if (!reportedFrameCount || reportedFrameCount < 1) {
      throw new Error("The browser decoder did not report readable frames.");
    }

    const framesToExtract = Math.min(reportedFrameCount, maxExtractedFrames);
    let cumulativeTimestampMs = 0;
    let firstWidth = analysis.width;
    let firstHeight = analysis.height;

    for (let index = 0; index < framesToExtract; index += 1) {
      const decoded = await decoder.decode({ frameIndex: index });
      const image = decoded.image;

      try {
        const width = getFrameWidth(image);
        const height = getFrameHeight(image);

        if (width * height > maxFramePixels) {
          throw new Error(
            `Frame ${index + 1} is too large to render safely in this browser.`
          );
        }

        const blob = await drawFrameToPngBlob(image, width, height);
        const delayMs =
          getVideoFrameDurationMs(image) ??
          analysis.frameDelaysMs[index] ??
          null;
        const timestampMs = index === 0 ? 0 : cumulativeTimestampMs;

        if (delayMs !== null) {
          cumulativeTimestampMs += delayMs;
        }

        if (index === 0) {
          firstWidth = firstWidth ?? width;
          firstHeight = firstHeight ?? height;
        }

        frames.push({
          delayMs,
          fileName: formatExtractedFrameFileName(file.name, index),
          height,
          index,
          objectUrl: URL.createObjectURL(blob),
          sizeBytes: blob.size,
          timestampMs,
          width,
        });
      } finally {
        image.close?.();
      }
    }

    const enrichedAnalysis = {
      ...analysis,
      frameCount: analysis.frameCount ?? reportedFrameCount,
      height: analysis.height ?? firstHeight,
      totalDurationMs:
        analysis.totalDurationMs ??
        (cumulativeTimestampMs > 0 ? cumulativeTimestampMs : null),
      warnings,
      width: analysis.width ?? firstWidth,
    };

    return {
      analysis: enrichedAnalysis,
      frames,
      limitReached: reportedFrameCount > framesToExtract,
    };
  } catch (error) {
    frames.forEach((frame) => URL.revokeObjectURL(frame.objectUrl));
    throw error;
  } finally {
    decoder.close?.();
  }
}

function getFrameWidth(frame: BrowserVideoFrame) {
  return frame.displayWidth ?? frame.codedWidth ?? 0;
}

function getFrameHeight(frame: BrowserVideoFrame) {
  return frame.displayHeight ?? frame.codedHeight ?? 0;
}

function getVideoFrameDurationMs(frame: BrowserVideoFrame) {
  if (typeof frame.duration !== "number" || frame.duration <= 0) return null;
  return frame.duration / 1000;
}

async function drawFrameToPngBlob(
  frame: BrowserVideoFrame,
  width: number,
  height: number
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The browser could not create a canvas for this frame.");
  }

  context.drawImage(frame as unknown as CanvasImageSource, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });

  if (!blob) {
    throw new Error("The browser could not export this frame as PNG.");
  }

  return blob;
}
