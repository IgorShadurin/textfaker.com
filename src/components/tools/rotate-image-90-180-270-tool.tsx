"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  getDefaultRotateImageOutputMimeType,
  getRotateImageAcceptValue,
  getRotateImageOutputInfo,
  getRotatedImageDimensions,
  rotateImageAllowedAngles,
  rotateImageOutputFormats,
  rotateImageSupportedFileTypes,
  type RotateImageAngle,
  type RotateImageOutputFormat,
  type RotateImageOutputInfo,
} from "@/lib/rotate-image-90-180-270";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileSearch,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  RotateCw,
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

type ToolState =
  | "idle"
  | "selected"
  | "rotating"
  | "ready"
  | "error"
  | "locked";

type RotateResult = {
  blob: Blob;
  fileUrl: string;
  inputFileName: string;
  inputSize: number;
  originalHeight: number;
  originalWidth: number;
  outputHeight: number;
  outputInfo: RotateImageOutputInfo;
  outputSize: number;
  outputWidth: number;
  previewUrl: string;
};

const toolName = "Rotate Image 90/180/270";
const toolSlug = "rotate-image-90-180-270";
const acceptValue = getRotateImageAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 48_000_000;
const lossyExportQuality = 0.92;

export function RotateImage90180270Tool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedPreviewUrlRef = useRef<string | null>(null);
  const resultRef = useRef<RotateResult | null>(null);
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
  const [angle, setAngle] = useState<RotateImageAngle>(90);
  const [outputMimeType, setOutputMimeType] =
    useState<RotateImageOutputFormat["mimeType"]>("image/png");
  const [result, setResult] = useState<RotateResult | null>(null);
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

      const defaultOutputMimeType = getDefaultRotateImageOutputMimeType(file);
      const outputInfo = getRotateImageOutputInfo({
        angle,
        file,
        outputMimeType: defaultOutputMimeType,
      });

      if (!outputInfo) {
        resetTool();
        setState("error");
        setMessage(
          "Choose a JPG, JPEG, JFIF, PNG, WebP, AVIF, or BMP image file."
        );
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      setOutputMimeType(defaultOutputMimeType);
      setSelectedFile(file);
      setSelectedPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });
      setState("selected");
    },
    [angle, clearResult, resetTool, setPaymentNotice]
  );

  const rotateSelectedFile = useCallback(async () => {
    if (!selectedFile) return;

    setCopied(false);
    setPaymentNotice(null);
    clearResult();

    const outputInfo = getRotateImageOutputInfo({
      angle,
      file: selectedFile,
      outputMimeType,
    });

    if (!outputInfo) {
      setState("error");
      setMessage(
        "Choose a supported image file and rotation before exporting."
      );
      return;
    }

    setState("rotating");
    setMessage(null);

    try {
      const rotated = await rotateImageFile(selectedFile, outputInfo);
      const accessSnapshot = await fetchToolAccessStatus();

      if (!accessSnapshot) {
        revokeResultUrls(rotated);
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        revokeResultUrls(rotated);
        setState("locked");
        setMessage(`${toolName} result is ready. Sign in to download it.`);
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        revokeResultUrls(rotated);
        setState("locked");
        setMessage(`${toolName} result is ready. Upgrade to continue.`);
        setShowPaymentRequiredModal(true);
        return;
      }

      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        revokeResultUrls(rotated);
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      setResult(rotated);
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be rotated in the browser."
      );
    }
  }, [
    angle,
    clearResult,
    fetchToolAccessStatus,
    outputMimeType,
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

    return [
      { label: "Rotation", value: `${result.outputInfo.angle} degrees` },
      { label: "Original", value: formatBytes(result.inputSize) },
      { label: "Output", value: formatBytes(result.outputSize) },
      {
        label: "Format",
        value: result.outputInfo.outputFormat.label,
      },
    ];
  }, [result]);

  const copySummary = async () => {
    if (!result) return;

    await navigator.clipboard.writeText(
      [
        `Tool: ${toolName}`,
        `File: ${result.inputFileName}`,
        `Rotation: ${result.outputInfo.angle} degrees`,
        `Original pixels: ${result.originalWidth} x ${result.originalHeight}`,
        `Output pixels: ${result.outputWidth} x ${result.outputHeight}`,
        `Output format: ${result.outputInfo.outputFormat.label}`,
        `Output size: ${formatBytes(result.outputSize)}`,
      ].join("\n\n")
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const selectedFormat = rotateImageOutputFormats.find(
    (format) => format.mimeType === outputMimeType
  );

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
          ariaLabel="Select an image to rotate"
          onFiles={handleFiles}
        >
          {selectedPreviewUrl ? (
            <img
              src={selectedPreviewUrl}
              alt={`Selected image preview for ${
                selectedFile?.name ?? "image rotation"
              }`}
              className="max-h-56 w-full max-w-md rounded-md border bg-background object-contain"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
              {state === "rotating" ? (
                <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
              ) : (
                <UploadCloud className="h-9 w-9 text-muted-foreground" />
              )}
            </div>
          )}

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">
              Choose an image and rotation
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              JPG, JPEG, JFIF, PNG, WebP, AVIF, and BMP images up to 50 MB.
            </p>
          </div>

          <div
            data-upload-no-click
            className="mt-5 w-full max-w-md rounded-lg border bg-background p-4 text-left"
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <RotateCw className="h-4 w-4" />
              Rotation
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {rotateImageAllowedAngles.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  title={
                    preset === 270
                      ? "Rotate 270 degrees clockwise, equivalent to 90 degrees counterclockwise."
                      : `Rotate ${preset} degrees clockwise.`
                  }
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                    angle === preset
                      ? "border-foreground bg-foreground text-background"
                      : "bg-background text-foreground hover:bg-muted"
                  }`}
                  onClick={() => {
                    setAngle(preset);
                    if (result) {
                      clearResult();
                      setState(selectedFile ? "selected" : "idle");
                    }
                  }}
                >
                  {preset === 270 ? (
                    <RotateCcw className="h-4 w-4" />
                  ) : (
                    <RotateCw className="h-4 w-4" />
                  )}
                  {preset}°
                </button>
              ))}
            </div>
          </div>

          <div
            data-upload-no-click
            className="mt-4 w-full max-w-md rounded-lg border bg-background p-4 text-left"
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <ImageIcon className="h-4 w-4" />
              Output format
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {rotateImageOutputFormats.map((format) => (
                <button
                  key={format.mimeType}
                  type="button"
                  title={format.notes}
                  className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                    outputMimeType === format.mimeType
                      ? "border-foreground bg-foreground text-background"
                      : "bg-background text-foreground hover:bg-muted"
                  }`}
                  onClick={() => {
                    setOutputMimeType(format.mimeType);
                    if (result) {
                      clearResult();
                      setState(selectedFile ? "selected" : "idle");
                    }
                  }}
                >
                  {format.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {selectedFormat?.notes}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileSearch className="h-4 w-4" />
              Select image
            </Button>
            <Button
              type="button"
              disabled={!selectedFile || state === "rotating"}
              onClick={() => void rotateSelectedFile()}
            >
              {state === "rotating" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCw className="h-4 w-4" />
              )}
              Rotate image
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
            Images are decoded, rotated, and exported locally in your browser.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <RotateCw className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Rotation result</h2>
              <p className="text-sm text-muted-foreground">
                Output preview, dimensions, format, and download.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "selected" ? (
              <StatusMessage
                icon={<RotateCw className="h-5 w-5" />}
                title="Ready to rotate"
                text={`Create a ${angle} degree rotated ${
                  selectedFormat?.label ?? "image"
                } output.`}
              />
            ) : null}

            {state === "rotating" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Rotating image"
                text="Drawing the image to a browser canvas with the selected rotation transform."
              />
            ) : null}

            {state === "ready" && result ? (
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
                title="Could not rotate this image"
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
        The tool rotates browser-decodable still images and exports a new JPEG,
        PNG, or WebP file. Animated images are treated as a single decoded frame
        by browser image decoding.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
        {rotateImageSupportedFileTypes.map((fileType) => (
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
  result: RotateResult;
  resultStats: { label: string; value: string }[];
}) {
  return (
    <div className="space-y-5">
      <StatusMessage
        icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
        title="Image rotated"
        text={`${result.inputFileName} was rotated ${result.outputInfo.angle} degrees and exported as ${result.outputInfo.outputFormat.label}.`}
      />

      <img
        src={result.previewUrl}
        alt={`Rotated preview for ${result.inputFileName}`}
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
            Original pixels
          </div>
          <div className="mt-1 text-sm font-medium">
            {result.originalWidth} x {result.originalHeight}
          </div>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Output pixels
          </div>
          <div className="mt-1 text-sm font-medium">
            {result.outputWidth} x {result.outputHeight}
          </div>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Metadata
          </div>
          <div className="mt-1 text-sm font-medium">Fresh export</div>
          <div className="mt-1 text-xs text-muted-foreground">
            Canvas output may remove original metadata.
          </div>
        </div>
      </div>

      <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">
        <div className="font-medium">Download ready</div>
        <p className="mt-1">
          The rotated output is {formatBytes(result.outputSize)} and uses the{" "}
          {result.outputInfo.outputFormat.label} format.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <a href={result.fileUrl} download={result.outputInfo.outputFileName}>
            <Download className="h-4 w-4" />
            Download rotated image
          </a>
        </Button>
        <Button type="button" variant="outline" onClick={onCopySummary}>
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy rotation summary"}
        </Button>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select an image, choose 90, 180, or 270 degrees, then download the rotated
      output.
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

async function rotateImageFile(
  file: File,
  outputInfo: RotateImageOutputInfo
): Promise<RotateResult> {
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
        "This image is too large to rotate safely in the browser."
      );
    }

    const outputDimensions = getRotatedImageDimensions({
      angle: outputInfo.angle,
      height: originalHeight,
      width: originalWidth,
    });
    const canvas = document.createElement("canvas");
    canvas.width = outputDimensions.width;
    canvas.height = outputDimensions.height;
    const context = canvas.getContext("2d", {
      alpha: outputInfo.outputMimeType !== "image/jpeg",
    });

    if (!context) {
      throw new Error("This browser could not create an image export canvas.");
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    if (outputInfo.outputMimeType === "image/jpeg") {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (outputInfo.angle === 90) {
      context.translate(canvas.width, 0);
      context.rotate(Math.PI / 2);
    } else if (outputInfo.angle === 180) {
      context.translate(canvas.width, canvas.height);
      context.rotate(Math.PI);
    } else {
      context.translate(0, canvas.height);
      context.rotate(-Math.PI / 2);
    }

    context.drawImage(bitmap, 0, 0, originalWidth, originalHeight);

    const blob = await canvasToImageBlob(
      canvas,
      outputInfo.outputMimeType,
      lossyExportQuality
    );
    const fileUrl = URL.createObjectURL(blob);

    return {
      blob,
      fileUrl,
      inputFileName: file.name,
      inputSize: file.size,
      originalHeight,
      originalWidth,
      outputHeight: outputDimensions.height,
      outputInfo,
      outputSize: blob.size,
      outputWidth: outputDimensions.width,
      previewUrl: fileUrl,
    };
  } finally {
    bitmap.close();
  }
}

async function canvasToImageBlob(
  canvas: HTMLCanvasElement,
  mimeType: RotateImageOutputFormat["mimeType"],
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

function revokeResultUrls(result: RotateResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.fileUrl);
  if (result.previewUrl !== result.fileUrl) {
    URL.revokeObjectURL(result.previewUrl);
  }
}

function formatMimeType(mimeType: RotateImageOutputFormat["mimeType"]) {
  if (mimeType === "image/png") return "PNG";
  if (mimeType === "image/webp") return "WebP";
  return "JPEG";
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
