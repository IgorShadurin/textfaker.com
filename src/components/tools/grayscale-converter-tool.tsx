"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  getDefaultGrayscaleOutputMimeType,
  getGrayscaleAcceptValue,
  getGrayscaleModeLabel,
  getGrayscaleOutputInfo,
  grayscaleConversionModes,
  grayscaleImageData,
  grayscaleOutputFormats,
  grayscaleSupportedFileTypes,
  type GrayscaleConversionMode,
  type GrayscaleOutputFormat,
  type GrayscaleOutputInfo,
} from "@/lib/grayscale-converter";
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
  | "converting"
  | "ready"
  | "error"
  | "locked";

type GrayscaleResult = {
  blob: Blob;
  fileUrl: string;
  inputFileName: string;
  inputSize: number;
  originalHeight: number;
  originalWidth: number;
  outputInfo: GrayscaleOutputInfo;
  outputSize: number;
  previewUrl: string;
};

const toolName = "Grayscale Converter";
const toolSlug = "grayscale-converter";
const acceptValue = getGrayscaleAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 48_000_000;
const lossyExportQuality = 0.92;

export function GrayscaleConverterTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedPreviewUrlRef = useRef<string | null>(null);
  const resultRef = useRef<GrayscaleResult | null>(null);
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
  const [mode, setMode] = useState<GrayscaleConversionMode>("luminance");
  const [outputMimeType, setOutputMimeType] =
    useState<GrayscaleOutputFormat["mimeType"]>("image/png");
  const [result, setResult] = useState<GrayscaleResult | null>(null);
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

      const defaultOutputMimeType = getDefaultGrayscaleOutputMimeType(file);
      const outputInfo = getGrayscaleOutputInfo({
        file,
        mode,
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
    [clearResult, mode, resetTool, setPaymentNotice]
  );

  const convertSelectedFile = useCallback(async () => {
    if (!selectedFile) return;

    setCopied(false);
    setPaymentNotice(null);
    clearResult();

    const outputInfo = getGrayscaleOutputInfo({
      file: selectedFile,
      mode,
      outputMimeType,
    });

    if (!outputInfo) {
      setState("error");
      setMessage("Choose a supported image file, mode, and output format.");
      return;
    }

    setState("converting");
    setMessage(null);

    try {
      const converted = await convertImageToGrayscale(selectedFile, outputInfo);
      const accessSnapshot = await fetchToolAccessStatus();

      if (!accessSnapshot) {
        revokeResultUrls(converted);
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        revokeResultUrls(converted);
        setState("locked");
        setMessage(`${toolName} result is ready. Sign in to download it.`);
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        revokeResultUrls(converted);
        setState("locked");
        setMessage(`${toolName} result is ready. Upgrade to continue.`);
        setShowPaymentRequiredModal(true);
        return;
      }

      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        revokeResultUrls(converted);
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      setResult(converted);
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be converted in the browser."
      );
    }
  }, [
    clearResult,
    fetchToolAccessStatus,
    mode,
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
      { label: "Mode", value: getGrayscaleModeLabel(result.outputInfo.mode) },
      { label: "Original", value: formatBytes(result.inputSize) },
      { label: "Output", value: formatBytes(result.outputSize) },
      { label: "Format", value: result.outputInfo.outputFormat.label },
    ];
  }, [result]);

  const copySummary = async () => {
    if (!result) return;

    await navigator.clipboard.writeText(
      [
        `Tool: ${toolName}`,
        `File: ${result.inputFileName}`,
        `Mode: ${getGrayscaleModeLabel(result.outputInfo.mode)}`,
        `Pixels: ${result.originalWidth} x ${result.originalHeight}`,
        `Output format: ${result.outputInfo.outputFormat.label}`,
        `Output size: ${formatBytes(result.outputSize)}`,
      ].join("\n")
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const selectedFormat = grayscaleOutputFormats.find(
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

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(340px,1.08fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel="Select an image to convert to grayscale"
          onFiles={handleFiles}
        >
          {selectedPreviewUrl ? (
            <img
              src={selectedPreviewUrl}
              alt={`Selected image preview for ${
                selectedFile?.name ?? "grayscale conversion"
              }`}
              className="max-h-56 w-full max-w-md rounded-md border bg-background object-contain"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
              {state === "converting" ? (
                <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
              ) : (
                <UploadCloud className="h-9 w-9 text-muted-foreground" />
              )}
            </div>
          )}

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">
              Choose an image and grayscale mode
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
              <SlidersHorizontal className="h-4 w-4" />
              Grayscale method
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {grayscaleConversionModes.map((option) => (
                <button
                  key={option.mode}
                  type="button"
                  title={option.description}
                  className={`rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                    mode === option.mode
                      ? "border-foreground bg-foreground text-background"
                      : "bg-background text-foreground hover:bg-muted"
                  }`}
                  onClick={() => {
                    setMode(option.mode);
                    if (result) {
                      clearResult();
                      setState(selectedFile ? "selected" : "idle");
                    }
                  }}
                >
                  <span className="block font-medium">{option.label}</span>
                  <span className="mt-1 block text-xs opacity-80">
                    {option.description}
                  </span>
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
              {grayscaleOutputFormats.map((format) => (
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
              disabled={!selectedFile || state === "converting"}
              onClick={() => void convertSelectedFile()}
            >
              {state === "converting" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SlidersHorizontal className="h-4 w-4" />
              )}
              Convert to grayscale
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
            Images are decoded, converted, previewed, and exported locally in
            your browser.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Grayscale result</h2>
              <p className="text-sm text-muted-foreground">
                Before/after preview, dimensions, format, and download.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "selected" ? (
              <StatusMessage
                icon={<SlidersHorizontal className="h-5 w-5" />}
                title="Ready to convert"
                text={`Create a ${getGrayscaleModeLabel(
                  mode
                ).toLowerCase()} grayscale ${
                  selectedFormat?.label ?? "image"
                } output.`}
              />
            ) : null}

            {state === "converting" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Converting image"
                text="Reading pixels with browser canvas APIs and applying the selected grayscale formula."
              />
            ) : null}

            {state === "ready" && result ? (
              <ResultView
                copied={copied}
                originalPreviewUrl={selectedPreviewUrl}
                result={result}
                resultStats={resultStats}
                onCopySummary={copySummary}
              />
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not convert this image"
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

      <div className="mt-6">
        <SupportedFormats />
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
        The tool converts browser-decodable still images and exports a new JPEG,
        PNG, or WebP file. Animated images are treated as a single decoded frame
        by browser image decoding.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
        {grayscaleSupportedFileTypes.map((fileType) => (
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
  originalPreviewUrl,
  result,
  resultStats,
}: {
  copied: boolean;
  onCopySummary: () => void;
  originalPreviewUrl: string | null;
  result: GrayscaleResult;
  resultStats: { label: string; value: string }[];
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div className="flex gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <h3 className="font-semibold">Grayscale image ready</h3>
              <p className="mt-1 text-sm">
                {result.inputFileName} was converted with the{" "}
                {getGrayscaleModeLabel(result.outputInfo.mode).toLowerCase()}{" "}
                method.
              </p>
            </div>
          </div>
          <button
            type="button"
            title="Copy all visible result details"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-emerald-200 bg-white text-emerald-950 transition-colors hover:bg-emerald-100"
            onClick={onCopySummary}
          >
            <Copy className="h-4 w-4" />
            <span className="sr-only">
              {copied ? "Copied result details" : "Copy result details"}
            </span>
          </button>
        </div>
        {copied ? <p className="mt-2 text-xs font-medium">Copied.</p> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {originalPreviewUrl ? (
          <PreviewPanel
            label="Before"
            src={originalPreviewUrl}
            alt={`Original preview for ${result.inputFileName}`}
          />
        ) : null}
        <PreviewPanel
          label="After"
          src={result.previewUrl}
          alt={`Grayscale preview for ${result.inputFileName}`}
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {resultStats.map((stat) => (
          <div key={stat.label} className="rounded-md border bg-muted/20 p-3">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">
              {stat.label}
            </div>
            <div className="mt-1 font-medium">{stat.value}</div>
          </div>
        ))}
      </div>

      <Button asChild className="w-full">
        <a href={result.fileUrl} download={result.outputInfo.outputFileName}>
          <Download className="h-4 w-4" />
          Download {result.outputInfo.outputFileName}
        </a>
      </Button>
    </div>
  );
}

function PreviewPanel({
  alt,
  label,
  src,
}: {
  alt: string;
  label: string;
  src: string;
}) {
  return (
    <figure className="overflow-hidden rounded-md border bg-muted">
      <div className="border-b bg-background px-3 py-2 text-sm font-medium">
        {label}
      </div>
      <img src={src} alt={alt} className="h-56 w-full object-contain" />
    </figure>
  );
}

function EmptyState() {
  return (
    <StatusMessage
      icon={<ImageIcon className="h-5 w-5" />}
      title="No image selected"
      text="Upload an image to preview the original and create a grayscale output."
    />
  );
}

function StatusMessage({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="flex gap-3">
        <div className="mt-0.5 text-muted-foreground">{icon}</div>
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}

async function convertImageToGrayscale(
  file: File,
  outputInfo: GrayscaleOutputInfo
): Promise<GrayscaleResult> {
  const bitmap = await createImageBitmap(file);

  try {
    if (bitmap.width * bitmap.height > maxCanvasPixels) {
      throw new Error(
        "This image is too large to convert safely in the browser. Try an image under 48 megapixels."
      );
    }

    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("This browser could not create an image canvas.");
    }

    if (outputInfo.outputMimeType === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.drawImage(bitmap, 0, 0);
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    grayscaleImageData(imageData.data, outputInfo.mode);
    context.putImageData(imageData, 0, 0);

    const blob = await canvasToBlob(
      canvas,
      outputInfo.outputMimeType,
      outputInfo.outputMimeType === "image/png" ? undefined : lossyExportQuality
    );
    const fileUrl = URL.createObjectURL(blob);
    const previewUrl = URL.createObjectURL(blob);

    return {
      blob,
      fileUrl,
      inputFileName: file.name,
      inputSize: file.size,
      originalHeight: bitmap.height,
      originalWidth: bitmap.width,
      outputInfo,
      outputSize: blob.size,
      previewUrl,
    };
  } finally {
    bitmap.close();
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: GrayscaleOutputFormat["mimeType"],
  quality?: number
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(
            new Error("This browser could not export the grayscale image.")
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

function revokeResultUrls(result: GrayscaleResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.fileUrl);
  URL.revokeObjectURL(result.previewUrl);
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unknown";
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  const precision = value >= 10 || exponent === 0 ? 0 : 1;

  return `${value.toFixed(precision)} ${units[exponent]}`;
}
