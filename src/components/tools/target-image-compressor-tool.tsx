"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  calculateImageSizeSavings,
  detectTargetImageCompressorFileSupport,
  getTargetImageCompressorAcceptValue,
  getTargetImageCompressorOutputInfo,
  isTargetImageCompressed,
  targetImageCompressorOutputFormats,
  targetImageCompressorSupportedFileTypes,
  type TargetImageCompressorOutputInfo,
  type TargetImageOutputFormat,
} from "@/lib/target-image-compressor";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileSearch,
  Gauge,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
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

type ToolState =
  | "idle"
  | "compressing"
  | "ready"
  | "already"
  | "missed"
  | "error"
  | "locked";

type CompressionResultStatus =
  | "target_met"
  | "already_under_target"
  | "target_missed";

type CompressionResult = {
  attempts: number;
  blob?: Blob;
  fileUrl?: string;
  inputFileName: string;
  inputSize: number;
  originalHeight: number;
  originalWidth: number;
  outputHeight: number;
  outputInfo: TargetImageCompressorOutputInfo;
  outputSize: number;
  outputWidth: number;
  previewUrl?: string;
  quality?: number;
  scale: number;
  status: CompressionResultStatus;
  targetBytes: number;
  warning?: string;
};

type TargetImageCompressorToolProps = {
  targetKb: number;
  toolName: string;
  toolSlug: string;
};

const acceptValue = getTargetImageCompressorAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 48_000_000;
const minCanvasSide = 72;

export function TargetImageCompressorTool({
  targetKb,
  toolName,
  toolSlug,
}: TargetImageCompressorToolProps) {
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
  const [state, setState] = useState<ToolState>("idle");
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [outputMimeType, setOutputMimeType] =
    useState<TargetImageOutputFormat["mimeType"]>("image/jpeg");

  useEffect(() => {
    return () => {
      revokeResultUrls(result);
    };
  }, [result]);

  const resetTool = useCallback(() => {
    setState("idle");
    setMessage(null);
    setCopied(false);
    setResult((current) => {
      revokeResultUrls(current);
      return null;
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const compressFile = useCallback(
    async (file: File) => {
      setCopied(false);
      setPaymentNotice(null);

      const outputInfo = getTargetImageCompressorOutputInfo({
        file,
        outputMimeType,
        targetKb,
      });

      if (!outputInfo || !detectTargetImageCompressorFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, JPEG, PNG, WebP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      setState("compressing");
      setMessage(null);
      setResult((current) => {
        revokeResultUrls(current);
        return null;
      });

      try {
        const compression = await compressImageToTarget(file, outputInfo);

        if (compression.status === "target_met") {
          const accessSnapshot = await fetchToolAccessStatus();

          if (!accessSnapshot) {
            setState("error");
            setMessage("Failed to check tool access. Please try again.");
            return;
          }

          if (accessSnapshot.access === "needs_login") {
            setState("locked");
            setMessage(`${toolName} result is ready. Sign in to download it.`);
            setShowLoginRequiredModal(true);
            return;
          }

          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage(`${toolName} result is ready. Upgrade to continue.`);
            setShowPaymentRequiredModal(true);
            return;
          }

          const recordedUse = await recordToolUse();

          if (!recordedUse) {
            setState("error");
            setMessage("Failed to record this tool use. Please try again.");
            return;
          }
        }

        setResult(compression);
        if (compression.status === "already_under_target") {
          setState("already");
        } else if (compression.status === "target_missed") {
          setState("missed");
        } else {
          setState("ready");
        }
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be compressed in the browser."
        );
      }
    },
    [
      fetchToolAccessStatus,
      outputMimeType,
      recordToolUse,
      resetTool,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
      targetKb,
      toolName,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void compressFile(file);
  };

  const resultStats = useMemo(() => {
    if (!result) return [];
    const savings = calculateImageSizeSavings({
      inputSize: result.inputSize,
      outputSize: result.outputSize,
    });

    return [
      { label: "Target", value: `${targetKb} KB` },
      { label: "Original", value: formatBytes(result.inputSize) },
      { label: "Output", value: formatBytes(result.outputSize) },
      {
        label: "Saved",
        value: `${formatBytes(savings.savingsBytes)} (${formatPercent(
          savings.savingsPercent
        )})`,
      },
    ];
  }, [result, targetKb]);

  const copySummary = async () => {
    if (!result) return;
    const savings = calculateImageSizeSavings({
      inputSize: result.inputSize,
      outputSize: result.outputSize,
    });

    await navigator.clipboard.writeText(
      [
        `Tool: ${toolName}`,
        `File: ${result.inputFileName}`,
        `Target: ${targetKb} KB (${formatBytes(result.targetBytes)})`,
        `Output: ${formatBytes(result.outputSize)}`,
        `Status: ${formatResultStatus(result.status)}`,
        `Original pixels: ${result.originalWidth} x ${result.originalHeight}`,
        `Output pixels: ${result.outputWidth} x ${result.outputHeight}`,
        `Quality: ${
          typeof result.quality === "number"
            ? formatPercent(result.quality * 100)
            : "Original file"
        }`,
        `Saved: ${formatBytes(savings.savingsBytes)} (${formatPercent(
          savings.savingsPercent
        )})`,
      ].join("\n\n")
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <div className="mb-4 space-y-3">
        {paymentNotice ? (
          <div
            className={`rounded-lg border px-3 py-2 text-sm ${
              paymentNotice.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : paymentNotice.tone === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-blue-200 bg-blue-50 text-blue-900"
            }`}
          >
            <span className="inline-flex items-center gap-2 font-medium">
              {paymentNotice.tone === "success" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              {paymentNotice.text}
            </span>
          </div>
        ) : null}

        {isProcessingPayment ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying payment...
          </div>
        ) : null}
      </div>

      <SupportedFormats />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(340px,1.08fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel="Select an image for target size compression"
          onFiles={handleFiles}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
            {state === "compressing" ? (
              <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
            ) : (
              <UploadCloud className="h-9 w-9 text-muted-foreground" />
            )}
          </div>

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">
              Choose an image for {targetKb} KB
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              JPG, JPEG, PNG, WebP, and AVIF images up to 50 MB.
            </p>
          </div>

          <div
            data-upload-no-click
            className="mt-5 w-full max-w-md rounded-lg border bg-background p-3 text-left"
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <SlidersHorizontal className="h-4 w-4" />
              Output format
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {targetImageCompressorOutputFormats.map((format) => (
                <button
                  key={format.mimeType}
                  type="button"
                  title={format.notes}
                  className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                    outputMimeType === format.mimeType
                      ? "border-foreground bg-foreground text-background"
                      : "bg-background text-foreground hover:bg-muted"
                  }`}
                  onClick={() => setOutputMimeType(format.mimeType)}
                >
                  {format.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileSearch className="h-4 w-4" />
              Select image
            </Button>
            {state !== "idle" ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>

          <div className="mt-5 inline-flex max-w-md items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Images are decoded and compressed locally in your browser.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Compression result</h2>
              <p className="text-sm text-muted-foreground">
                Target match, output size, dimensions, and download.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState targetKb={targetKb} /> : null}

            {state === "compressing" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title={`Compressing to ${targetKb} KB`}
                text="Trying quality levels and scaled dimensions to find the clearest file under the target size."
              />
            ) : null}

            {(state === "ready" || state === "already" || state === "missed") &&
            result ? (
              <ResultView
                copied={copied}
                result={result}
                resultStats={resultStats}
                targetKb={targetKb}
                onCopySummary={copySummary}
              />
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not compress this image"
                text={message || "Try another supported image file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to download this image."}
              />
            ) : null}
          </div>
        </div>
      </div>

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        loginOpen={showLoginRequiredModal}
        paymentOpen={showPaymentRequiredModal}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
      />
    </>
  );
}

function SupportedFormats() {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Supported image types</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        Target-size compression accepts common browser-decodable image files and
        exports a smaller JPEG or WebP copy. Animated images are treated as a
        single decoded frame by browser image decoding.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-5">
        {targetImageCompressorSupportedFileTypes.map((fileType) => (
          <div
            key={fileType.extension}
            title={fileType.notes}
            className="rounded-md border bg-muted/20 p-3"
          >
            <div className="font-mono text-sm font-semibold">
              {fileType.extension}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {fileType.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ResultView({
  copied,
  onCopySummary,
  result,
  resultStats,
  targetKb,
}: {
  copied: boolean;
  onCopySummary: () => void;
  result: CompressionResult;
  resultStats: { label: string; value: string }[];
  targetKb: number;
}) {
  const targetMet = isTargetImageCompressed({
    outputSize: result.outputSize,
    targetBytes: result.targetBytes,
  });

  return (
    <div className="space-y-5">
      <StatusMessage
        icon={
          targetMet ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          )
        }
        title={formatResultStatus(result.status)}
        text={
          result.status === "already_under_target"
            ? `${result.inputFileName} is already at or below ${targetKb} KB.`
            : result.status === "target_missed"
            ? result.warning ||
              `The closest browser output stayed above ${targetKb} KB.`
            : `${result.inputFileName} is ready under ${targetKb} KB.`
        }
      />

      {result.previewUrl ? (
        <img
          src={result.previewUrl}
          alt={`Compressed preview for ${result.inputFileName}`}
          className="max-h-72 w-full rounded-md border bg-muted object-contain"
        />
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        {resultStats.map((stat) => (
          <div key={stat.label} className="rounded-md border bg-muted/20 p-3">
            <div className="text-xs font-medium uppercase text-muted-foreground">
              {stat.label}
            </div>
            <div className="mt-1 break-words text-sm font-medium">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Output pixels
          </div>
          <div className="mt-1 text-sm font-medium">
            {result.outputWidth} x {result.outputHeight}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Original {result.originalWidth} x {result.originalHeight}
          </div>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Quality
          </div>
          <div className="mt-1 text-sm font-medium">
            {typeof result.quality === "number"
              ? formatPercent(result.quality * 100)
              : "Original"}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {result.attempts} encode attempts
          </div>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Format
          </div>
          <div className="mt-1 text-sm font-medium">
            {result.status === "already_under_target"
              ? "Original file"
              : result.outputInfo.outputFormat.label}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Scale {formatPercent(result.scale * 100)}
          </div>
        </div>
      </div>

      <div
        className={`rounded-md border p-3 text-sm ${
          targetMet
            ? "border-emerald-200 bg-emerald-50 text-emerald-950"
            : "border-amber-200 bg-amber-50 text-amber-950"
        }`}
      >
        <div className="font-medium">
          {targetMet ? "Target satisfied" : "Target not reached"}
        </div>
        <p className="mt-1">
          {targetMet
            ? `The output is ${formatBytes(
                result.outputSize
              )}, which is at or below ${formatBytes(result.targetBytes)}.`
            : `The closest output was ${formatBytes(
                result.outputSize
              )}, above the ${formatBytes(
                result.targetBytes
              )} target. Try WebP, crop the image, or use a larger target.`}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        {targetMet && result.fileUrl ? (
          <Button asChild>
            <a
              href={result.fileUrl}
              download={
                result.status === "already_under_target"
                  ? result.inputFileName
                  : result.outputInfo.outputFileName
              }
            >
              <Download className="h-4 w-4" />
              Download compressed image
            </a>
          </Button>
        ) : null}
        <Button type="button" variant="outline" onClick={onCopySummary}>
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy compression summary"}
        </Button>
      </div>
    </div>
  );
}

function EmptyState({ targetKb }: { targetKb: number }) {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select an image to create a browser-compressed copy at or below {targetKb}{" "}
      KB.
    </div>
  );
}

function StatusMessage({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-md border bg-muted/30 p-5">
      <div className="flex items-center gap-2 font-medium">
        {icon}
        {title}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

async function compressImageToTarget(
  file: File,
  outputInfo: TargetImageCompressorOutputInfo
): Promise<CompressionResult> {
  if (typeof createImageBitmap !== "function") {
    throw new Error("This browser does not support local image decoding.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const originalWidth = bitmap.width;
    const originalHeight = bitmap.height;
    const originalPixels = originalWidth * originalHeight;

    if (originalPixels > maxCanvasPixels * 4) {
      throw new Error(
        "This image is too large to compress safely in the browser."
      );
    }

    if (file.size <= outputInfo.targetBytes) {
      const fileUrl = URL.createObjectURL(file);
      return {
        attempts: 0,
        blob: file,
        fileUrl,
        inputFileName: file.name,
        inputSize: file.size,
        originalHeight,
        originalWidth,
        outputHeight: originalHeight,
        outputInfo,
        outputSize: file.size,
        outputWidth: originalWidth,
        previewUrl: fileUrl,
        scale: 1,
        status: "already_under_target",
        targetBytes: outputInfo.targetBytes,
      };
    }

    const baseScale = Math.min(
      1,
      Math.sqrt(maxCanvasPixels / Math.max(1, originalPixels))
    );
    const scales = buildCompressionScales(
      baseScale,
      originalWidth,
      originalHeight
    );
    let attempts = 0;
    let bestUnderTarget: CompressionCandidate | null = null;
    let closestOverTarget: CompressionCandidate | null = null;

    for (const scale of scales) {
      const width = Math.max(1, Math.round(originalWidth * scale));
      const height = Math.max(1, Math.round(originalHeight * scale));
      const canvas = drawBitmapToCanvas(
        bitmap,
        width,
        height,
        outputInfo.outputMimeType
      );
      const searched = await searchCanvasQuality({
        canvas,
        height,
        outputMimeType: outputInfo.outputMimeType,
        scale,
        targetBytes: outputInfo.targetBytes,
        width,
      });
      attempts += searched.attempts;

      if (searched.closestOverTarget) {
        closestOverTarget = chooseClosestOverTarget(
          closestOverTarget,
          searched.closestOverTarget
        );
      }

      if (searched.bestUnderTarget) {
        bestUnderTarget = chooseBestUnderTarget(
          bestUnderTarget,
          searched.bestUnderTarget
        );
      }
    }

    if (bestUnderTarget) {
      const fileUrl = URL.createObjectURL(bestUnderTarget.blob);
      return {
        attempts,
        blob: bestUnderTarget.blob,
        fileUrl,
        inputFileName: file.name,
        inputSize: file.size,
        originalHeight,
        originalWidth,
        outputHeight: bestUnderTarget.height,
        outputInfo,
        outputSize: bestUnderTarget.blob.size,
        outputWidth: bestUnderTarget.width,
        previewUrl: fileUrl,
        quality: bestUnderTarget.quality,
        scale: bestUnderTarget.scale,
        status: "target_met",
        targetBytes: outputInfo.targetBytes,
      };
    }

    if (closestOverTarget) {
      return {
        attempts,
        inputFileName: file.name,
        inputSize: file.size,
        originalHeight,
        originalWidth,
        outputHeight: closestOverTarget.height,
        outputInfo,
        outputSize: closestOverTarget.blob.size,
        outputWidth: closestOverTarget.width,
        quality: closestOverTarget.quality,
        scale: closestOverTarget.scale,
        status: "target_missed",
        targetBytes: outputInfo.targetBytes,
        warning:
          "The browser compressor could not reach this very small target without going below the minimum safe dimensions.",
      };
    }

    throw new Error("The browser could not create an encoded image output.");
  } finally {
    bitmap.close();
  }
}

type CompressionCandidate = {
  blob: Blob;
  height: number;
  quality: number;
  scale: number;
  width: number;
};

async function searchCanvasQuality({
  canvas,
  height,
  outputMimeType,
  scale,
  targetBytes,
  width,
}: {
  canvas: HTMLCanvasElement;
  height: number;
  outputMimeType: TargetImageOutputFormat["mimeType"];
  scale: number;
  targetBytes: number;
  width: number;
}) {
  let low = 0.12;
  let high = 0.94;
  let attempts = 0;
  let bestUnderTarget: CompressionCandidate | null = null;
  let closestOverTarget: CompressionCandidate | null = null;

  for (let index = 0; index < 9; index += 1) {
    const quality = (low + high) / 2;
    const blob = await canvasToBlob(canvas, outputMimeType, quality);
    attempts += 1;
    const candidate = { blob, height, quality, scale, width };

    if (blob.size <= targetBytes) {
      bestUnderTarget = chooseSmallerGapUnderTarget(
        bestUnderTarget,
        candidate,
        targetBytes
      );
      low = quality;
    } else {
      closestOverTarget = chooseClosestOverTarget(closestOverTarget, candidate);
      high = quality;
    }
  }

  return {
    attempts,
    bestUnderTarget,
    closestOverTarget,
  };
}

function drawBitmapToCanvas(
  bitmap: ImageBitmap,
  width: number,
  height: number,
  outputMimeType: TargetImageOutputFormat["mimeType"]
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", {
    alpha: outputMimeType !== "image/jpeg",
  });

  if (!context) {
    throw new Error("This browser could not create an image export canvas.");
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  if (outputMimeType === "image/jpeg") {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
  }

  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: TargetImageOutputFormat["mimeType"],
  quality: number
) {
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("This browser could not encode the image output."));
          return;
        }

        if (blob.type && blob.type !== mimeType) {
          reject(
            new Error(
              `${formatMimeType(
                mimeType
              )} export is not supported by this browser.`
            )
          );
          return;
        }

        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function buildCompressionScales(
  baseScale: number,
  width: number,
  height: number
) {
  const scales: number[] = [];
  let scale = baseScale;

  while (
    scale >= 0.08 &&
    Math.round(width * scale) >= minCanvasSide &&
    Math.round(height * scale) >= minCanvasSide
  ) {
    scales.push(Number(scale.toFixed(3)));
    scale *= 0.86;
  }

  if (scales.length === 0) {
    scales.push(
      Math.min(1, Math.max(0.02, minCanvasSide / Math.max(width, height)))
    );
  }

  return Array.from(new Set(scales));
}

function chooseBestUnderTarget(
  current: CompressionCandidate | null,
  next: CompressionCandidate
) {
  if (!current) return next;
  return scoreCandidate(next) > scoreCandidate(current) ? next : current;
}

function chooseClosestOverTarget(
  current: CompressionCandidate | null,
  next: CompressionCandidate
) {
  if (!current) return next;
  return next.blob.size < current.blob.size ? next : current;
}

function chooseSmallerGapUnderTarget(
  current: CompressionCandidate | null,
  next: CompressionCandidate,
  targetBytes: number
) {
  if (!current) return next;
  return targetBytes - next.blob.size < targetBytes - current.blob.size
    ? next
    : current;
}

function scoreCandidate(candidate: CompressionCandidate) {
  return candidate.scale * 45 + candidate.quality * 55;
}

function revokeResultUrls(result: CompressionResult | null) {
  if (!result) return;
  if (result.fileUrl) URL.revokeObjectURL(result.fileUrl);
  if (result.previewUrl && result.previewUrl !== result.fileUrl) {
    URL.revokeObjectURL(result.previewUrl);
  }
}

function formatResultStatus(status: CompressionResultStatus) {
  if (status === "already_under_target") return "Already under target";
  if (status === "target_missed") return "Target not reached";
  return "Image compressed";
}

function formatMimeType(mimeType: TargetImageOutputFormat["mimeType"]) {
  return mimeType === "image/webp" ? "WebP" : "JPEG";
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;

  return `${formatNumber(value)} ${units[exponent]}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}

function formatPercent(value: number) {
  return `${formatNumber(value)}%`;
}
