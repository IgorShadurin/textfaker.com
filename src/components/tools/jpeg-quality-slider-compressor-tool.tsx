"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  calculateJpegQualitySavings,
  getJpegQualitySliderAcceptValue,
  getJpegQualitySliderOutputInfo,
  jpegQualitySliderDefaultQuality,
  jpegQualitySliderMaxQuality,
  jpegQualitySliderMinQuality,
  jpegQualitySliderSupportedFileTypes,
  type JpegQualitySliderOutputInfo,
} from "@/lib/jpeg-quality-slider-compressor";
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
  | "selected"
  | "compressing"
  | "ready"
  | "larger"
  | "error"
  | "locked";

type CompressionResultStatus = "compressed" | "larger_output";

type CompressionResult = {
  blob: Blob;
  fileUrl: string;
  inputFileName: string;
  inputSize: number;
  originalHeight: number;
  originalWidth: number;
  outputHeight: number;
  outputInfo: JpegQualitySliderOutputInfo;
  outputSize: number;
  outputWidth: number;
  previewUrl: string;
  status: CompressionResultStatus;
};

const toolName = "JPEG Quality Slider Compressor";
const toolSlug = "jpeg-quality-slider-compressor";
const acceptValue = getJpegQualitySliderAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 48_000_000;

export function JpegQualitySliderCompressorTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedPreviewUrlRef = useRef<string | null>(null);
  const resultRef = useRef<CompressionResult | null>(null);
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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(
    null
  );
  const [qualityPercent, setQualityPercent] = useState(
    jpegQualitySliderDefaultQuality
  );
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    selectedPreviewUrlRef.current = selectedPreviewUrl;
  }, [selectedPreviewUrl]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      if (selectedPreviewUrlRef.current) {
        URL.revokeObjectURL(selectedPreviewUrlRef.current);
      }
      revokeResultUrls(resultRef.current);
    };
  }, []);

  const clearResult = useCallback(() => {
    setCopied(false);
    setResult((current) => {
      revokeResultUrls(current);
      return null;
    });
  }, []);

  const resetTool = useCallback(() => {
    setState("idle");
    setMessage(null);
    setCopied(false);
    setSelectedFile(null);
    setSelectedPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setResult((current) => {
      revokeResultUrls(current);
      return null;
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const selectFile = useCallback(
    (file: File) => {
      setPaymentNotice(null);
      clearResult();
      setMessage(null);

      const outputInfo = getJpegQualitySliderOutputInfo({
        file,
        qualityPercent,
      });

      if (!outputInfo) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, JPEG, JFIF, PNG, WebP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      setSelectedFile(file);
      setSelectedPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });
      setState("selected");
    },
    [clearResult, qualityPercent, resetTool, setPaymentNotice]
  );

  const compressSelectedFile = useCallback(async () => {
    if (!selectedFile) return;

    setCopied(false);
    setPaymentNotice(null);
    clearResult();

    const outputInfo = getJpegQualitySliderOutputInfo({
      file: selectedFile,
      qualityPercent,
    });

    if (!outputInfo) {
      setState("error");
      setMessage("Choose a supported image file before compressing.");
      return;
    }

    setState("compressing");
    setMessage(null);

    try {
      const compression = await compressImageAtJpegQuality(
        selectedFile,
        outputInfo
      );
      const savings = calculateJpegQualitySavings({
        inputSize: compression.inputSize,
        outputSize: compression.outputSize,
      });

      if (savings.isSmaller) {
        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          revokeResultUrls(compression);
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          revokeResultUrls(compression);
          setState("locked");
          setMessage(`${toolName} result is ready. Sign in to download it.`);
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          revokeResultUrls(compression);
          setState("locked");
          setMessage(`${toolName} result is ready. Upgrade to continue.`);
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          revokeResultUrls(compression);
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }
      }

      setResult(compression);
      setState(savings.isSmaller ? "ready" : "larger");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be compressed in the browser."
      );
    }
  }, [
    clearResult,
    fetchToolAccessStatus,
    qualityPercent,
    recordToolUse,
    selectedFile,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
  ]);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) selectFile(file);
  };

  const resultStats = useMemo(() => {
    if (!result) return [];
    const savings = calculateJpegQualitySavings({
      inputSize: result.inputSize,
      outputSize: result.outputSize,
    });

    return [
      { label: "Quality", value: `${result.outputInfo.qualityPercent}%` },
      { label: "Original", value: formatBytes(result.inputSize) },
      { label: "JPEG output", value: formatBytes(result.outputSize) },
      {
        label: savings.isSmaller ? "Saved" : "Larger by",
        value: savings.isSmaller
          ? `${formatBytes(savings.savingsBytes)} (${formatPercent(
              savings.savingsPercent
            )})`
          : `${formatBytes(savings.grewBytes)} (${formatPercent(
              savings.grewPercent
            )})`,
      },
    ];
  }, [result]);

  const copySummary = async () => {
    if (!result) return;
    const savings = calculateJpegQualitySavings({
      inputSize: result.inputSize,
      outputSize: result.outputSize,
    });

    await navigator.clipboard.writeText(
      [
        `Tool: ${toolName}`,
        `File: ${result.inputFileName}`,
        `Quality: ${result.outputInfo.qualityPercent}%`,
        `Original: ${formatBytes(result.inputSize)}`,
        `JPEG output: ${formatBytes(result.outputSize)}`,
        `Status: ${formatResultStatus(result.status)}`,
        `Pixels: ${result.outputWidth} x ${result.outputHeight}`,
        savings.isSmaller
          ? `Saved: ${formatBytes(savings.savingsBytes)} (${formatPercent(
              savings.savingsPercent
            )})`
          : `Larger by: ${formatBytes(savings.grewBytes)} (${formatPercent(
              savings.grewPercent
            )})`,
      ].join("\n\n")
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const sliderDescription =
    qualityPercent >= 85
      ? "High quality, larger JPEG output."
      : qualityPercent >= 60
      ? "Balanced quality for common web and upload use."
      : "Smaller output with more visible JPEG compression.";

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
          ariaLabel="Select an image for JPEG compression"
          onFiles={handleFiles}
        >
          {selectedPreviewUrl ? (
            <img
              src={selectedPreviewUrl}
              alt={`Selected image preview for ${
                selectedFile?.name ?? "JPEG compression"
              }`}
              className="max-h-56 w-full max-w-md rounded-md border bg-background object-contain"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
              {state === "compressing" ? (
                <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
              ) : (
                <UploadCloud className="h-9 w-9 text-muted-foreground" />
              )}
            </div>
          )}

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">
              Choose an image and JPEG quality
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              JPG, JPEG, JFIF, PNG, WebP, and AVIF images up to 50 MB. Output is
              a new .jpg file.
            </p>
          </div>

          <div
            data-upload-no-click
            className="mt-5 w-full max-w-md rounded-lg border bg-background p-4 text-left"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <SlidersHorizontal className="h-4 w-4" />
                JPEG quality
              </div>
              <output
                className="rounded-md border bg-muted/40 px-2 py-1 font-mono text-sm font-semibold"
                htmlFor="jpeg-quality-slider"
              >
                {qualityPercent}%
              </output>
            </div>
            <input
              id="jpeg-quality-slider"
              type="range"
              min={jpegQualitySliderMinQuality}
              max={jpegQualitySliderMaxQuality}
              step={1}
              value={qualityPercent}
              className="mt-4 w-full accent-foreground"
              onChange={(event) => {
                setQualityPercent(Number(event.target.value));
                if (result) {
                  clearResult();
                  setState(selectedFile ? "selected" : "idle");
                }
              }}
            />
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>Smaller</span>
              <span>Sharper</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {sliderDescription}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileSearch className="h-4 w-4" />
              Select image
            </Button>
            <Button
              type="button"
              disabled={!selectedFile || state === "compressing"}
              onClick={() => void compressSelectedFile()}
            >
              {state === "compressing" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Gauge className="h-4 w-4" />
              )}
              Compress JPEG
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
            Images are decoded and re-encoded locally in your browser.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">JPEG result</h2>
              <p className="text-sm text-muted-foreground">
                Quality, output size, dimensions, and download.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "selected" ? (
              <StatusMessage
                icon={<SlidersHorizontal className="h-5 w-5" />}
                title="Ready to compress"
                text={`Use the slider, then create a ${qualityPercent}% quality JPEG copy.`}
              />
            ) : null}

            {state === "compressing" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Compressing JPEG"
                text="Drawing the image to a browser canvas and exporting a new JPEG at the selected quality."
              />
            ) : null}

            {(state === "ready" || state === "larger") && result ? (
              <ResultView
                copied={copied}
                result={result}
                resultStats={resultStats}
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
        The tool creates a new JPEG file from browser-decodable still images.
        JPEG and JFIF stay in the same family; PNG, WebP, and AVIF are converted
        to JPEG with a white background where transparency exists.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-6">
        {jpegQualitySliderSupportedFileTypes.map((fileType) => (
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
}: {
  copied: boolean;
  onCopySummary: () => void;
  result: CompressionResult;
  resultStats: { label: string; value: string }[];
}) {
  const savings = calculateJpegQualitySavings({
    inputSize: result.inputSize,
    outputSize: result.outputSize,
  });
  const isSmaller = savings.isSmaller;

  return (
    <div className="space-y-5">
      <StatusMessage
        icon={
          isSmaller ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          )
        }
        title={formatResultStatus(result.status)}
        text={
          isSmaller
            ? `${result.inputFileName} is smaller at ${result.outputInfo.qualityPercent}% JPEG quality.`
            : `${result.inputFileName} became larger at this quality. Lower the slider or keep the original file.`
        }
      />

      <img
        src={result.previewUrl}
        alt={`JPEG quality preview for ${result.inputFileName}`}
        className="max-h-72 w-full rounded-md border bg-muted object-contain"
      />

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
            Format
          </div>
          <div className="mt-1 text-sm font-medium">JPEG</div>
          <div className="mt-1 text-xs text-muted-foreground">
            Output extension .jpg
          </div>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Successful use
          </div>
          <div className="mt-1 text-sm font-medium">
            {isSmaller ? "Counted" : "Not counted"}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Only smaller JPEG outputs consume a free use.
          </div>
        </div>
      </div>

      <div
        className={`rounded-md border p-3 text-sm ${
          isSmaller
            ? "border-emerald-200 bg-emerald-50 text-emerald-950"
            : "border-amber-200 bg-amber-50 text-amber-950"
        }`}
      >
        <div className="font-medium">
          {isSmaller ? "Smaller JPEG created" : "Output is not smaller"}
        </div>
        <p className="mt-1">
          {isSmaller
            ? `The output is ${formatBytes(
                result.outputSize
              )}, saving ${formatBytes(savings.savingsBytes)}.`
            : `The output is ${formatBytes(
                result.outputSize
              )}, larger than the original ${formatBytes(
                result.inputSize
              )}. Use a lower quality setting or keep the original.`}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        {isSmaller ? (
          <Button asChild>
            <a
              href={result.fileUrl}
              download={result.outputInfo.outputFileName}
            >
              <Download className="h-4 w-4" />
              Download JPEG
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

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select an image, choose a JPEG quality percentage, and create a smaller
      .jpg copy in the browser.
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

async function compressImageAtJpegQuality(
  file: File,
  outputInfo: JpegQualitySliderOutputInfo
): Promise<CompressionResult> {
  if (typeof createImageBitmap !== "function") {
    throw new Error("This browser does not support local image decoding.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const originalWidth = bitmap.width;
    const originalHeight = bitmap.height;
    const originalPixels = originalWidth * originalHeight;

    if (originalPixels > maxCanvasPixels) {
      throw new Error(
        "This image is too large to compress safely in the browser."
      );
    }

    const canvas = document.createElement("canvas");
    canvas.width = originalWidth;
    canvas.height = originalHeight;
    const context = canvas.getContext("2d", { alpha: false });

    if (!context) {
      throw new Error("This browser could not create an image export canvas.");
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, originalWidth, originalHeight);
    context.drawImage(bitmap, 0, 0, originalWidth, originalHeight);

    const blob = await canvasToJpegBlob(canvas, outputInfo.quality);
    const fileUrl = URL.createObjectURL(blob);

    return {
      blob,
      fileUrl,
      inputFileName: file.name,
      inputSize: file.size,
      originalHeight,
      originalWidth,
      outputHeight: originalHeight,
      outputInfo,
      outputSize: blob.size,
      outputWidth: originalWidth,
      previewUrl: fileUrl,
      status: blob.size < file.size ? "compressed" : "larger_output",
    };
  } finally {
    bitmap.close();
  }
}

async function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number) {
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("This browser could not encode the JPEG output."));
          return;
        }

        if (blob.type && blob.type !== "image/jpeg") {
          reject(new Error("JPEG export is not supported by this browser."));
          return;
        }

        resolve(blob);
      },
      "image/jpeg",
      quality
    );
  });
}

function revokeResultUrls(result: CompressionResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.fileUrl);
  if (result.previewUrl !== result.fileUrl) {
    URL.revokeObjectURL(result.previewUrl);
  }
}

function formatResultStatus(status: CompressionResultStatus) {
  if (status === "larger_output") return "JPEG output is larger";
  return "JPEG compressed";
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
