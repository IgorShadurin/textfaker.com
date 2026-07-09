"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createTransparentMarginJsonReport,
  createTransparentMarginResult,
  defaultTransparentMarginSettings,
  formatDimensions,
  formatTransparentMarginStatus,
  getTransparentMarginAcceptValue,
  isSupportedTransparentMarginFile,
  type TransparentMarginResult,
  type TransparentMarginSettings,
  type TransparentMarginStatus,
} from "@/lib/transparent-margin-trimmer";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Loader2,
  Lock,
  RotateCcw,
  Scissors,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

type ToolState = "error" | "idle" | "locked" | "reading" | "ready";

type DecodedImage = {
  canvas: HTMLCanvasElement;
  height: number;
  width: number;
};

const toolSlug = "transparent-margin-trimmer";
const acceptValue = getTransparentMarginAcceptValue();
const maxFileSize = 100 * 1024 * 1024;
const maxPixels = 50_000_000;

export function TransparentMarginTrimmerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const outputUrlRef = useRef<string | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [settings, setSettings] = useState<TransparentMarginSettings>(
    defaultTransparentMarginSettings
  );
  const [result, setResult] = useState<TransparentMarginResult | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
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

  const resetResult = useCallback(() => {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }
    setOutputUrl(null);
    setResult(null);
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const updateSettings = (next: Partial<TransparentMarginSettings>) => {
    setSettings((current) => ({ ...current, ...next }));
  };

  const trimFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);

      if (!isSupportedTransparentMarginFile(file)) {
        setState("error");
        setMessage(
          file.size <= 0
            ? "Choose a non-empty transparent-capable image file."
            : "Choose a PNG, WebP, GIF, BMP, or AVIF image."
        );
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 100 MB.");
        return;
      }

      try {
        const decoded = await decodeImage(file);
        if (decoded.width * decoded.height > maxPixels) {
          setState("error");
          setMessage(
            "Choose an image up to 50 megapixels for browser-local trimming."
          );
          return;
        }

        const imageData = decoded.canvas
          .getContext("2d", { willReadFrequently: true })
          ?.getImageData(0, 0, decoded.width, decoded.height);
        if (!imageData) {
          setState("error");
          setMessage("This image decoded without readable pixel data.");
          return;
        }

        const nextResult = createTransparentMarginResult({
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          imageData,
          settings,
        });
        if (!nextResult) {
          setState("error");
          setMessage("This image decoded without usable dimensions.");
          return;
        }

        if (nextResult.status === "trimmed") {
          const accessSnapshot = await fetchToolAccessStatus();
          if (!accessSnapshot) {
            setState("error");
            setMessage("Failed to check tool access. Please try again.");
            return;
          }
          if (accessSnapshot.access === "needs_login") {
            setState("locked");
            setMessage("Trim result is ready. Sign in to view it.");
            setShowLoginRequiredModal(true);
            return;
          }
          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage(
              "Trim result is ready. Upgrade to keep trimming images."
            );
            setShowPaymentRequiredModal(true);
            return;
          }
          const recordedUse = await recordToolUse();
          if (!recordedUse) {
            setState("error");
            setMessage("Failed to record this tool use. Please try again.");
            return;
          }

          const outputBlob = await createTrimmedImageBlob(
            decoded.canvas,
            nextResult
          );
          const nextOutputUrl = URL.createObjectURL(outputBlob);
          outputUrlRef.current = nextOutputUrl;
          setOutputUrl(nextOutputUrl);
        }

        setResult(nextResult);
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for transparent margin trimming."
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
      settings,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void trimFile(file);
  };

  const copyText = useMemo(() => result?.copyText ?? "", [result]);

  const copyAllResults = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  const downloadJson = () => {
    if (!result) return;
    downloadBlob(
      new Blob([createTransparentMarginJsonReport(result)], {
        type: "application/json",
      }),
      result.outputFileName.replace(/\.png$/, "-report.json")
    );
  };

  return (
    <>
      <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(340px,1.05fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select an image with transparent margins"
              className="min-h-72 rounded-lg p-5"
              disabled={state === "reading"}
              onFiles={handleFiles}
            >
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="rounded-full bg-primary/10 p-3 text-primary">
                  {state === "reading" ? (
                    <Loader2 className="h-7 w-7 animate-spin" />
                  ) : (
                    <UploadCloud className="h-7 w-7" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    Drop one transparent image here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PNG, WebP, GIF, BMP, or AVIF up to 100 MB.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={state === "reading"}
                  >
                    <FileImage className="mr-2 h-4 w-4" />
                    Choose image
                  </Button>
                  {state !== "idle" ? (
                    <Button type="button" variant="outline" onClick={resetTool}>
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Reset
                    </Button>
                  ) : null}
                </div>
              </div>
            </ToolUploadDropZone>

            <SettingsPanel
              settings={settings}
              onSettingsChange={updateSettings}
            />

            {paymentNotice ? (
              <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
                {paymentNotice.text}
              </StatusNote>
            ) : null}

            {message && state !== "ready" ? (
              <StatusNote
                tone={
                  state === "error" || state === "locked" ? "error" : "info"
                }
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

          <div className="rounded-lg border bg-background p-4">
            {state === "idle" ? <EmptyState /> : null}
            {state === "reading" ? <ReadingState /> : null}
            {state === "error" ? (
              <ResultShell
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not trim this image"
                text={message || "Try another supported image file."}
              />
            ) : null}
            {state === "locked" ? (
              <ResultShell
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this trim."}
              />
            ) : null}
            {state === "ready" && result ? (
              <ResultView
                copied={copied}
                outputUrl={outputUrl}
                result={result}
                onCopyAll={copyAllResults}
                onDownloadJson={downloadJson}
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

function SettingsPanel({
  onSettingsChange,
  settings,
}: {
  onSettingsChange: (settings: Partial<TransparentMarginSettings>) => void;
  settings: TransparentMarginSettings;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4" />
        <p className="font-medium">Trim settings</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <NumberField
          label="Visible alpha threshold"
          min={1}
          max={255}
          step={1}
          value={settings.alphaThreshold}
          onChange={(alphaThreshold) =>
            onSettingsChange({ alphaThreshold: Math.round(alphaThreshold) })
          }
        />
        <NumberField
          label="Keep padding"
          min={0}
          max={500}
          step={1}
          value={settings.paddingPx}
          onChange={(paddingPx) =>
            onSettingsChange({ paddingPx: Math.round(paddingPx) })
          }
        />
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Threshold 1 trims only fully transparent pixels. Raise it when exported
        artwork has faint semi-transparent halos that should be treated as empty
        margin.
      </p>
    </div>
  );
}

function NumberField({
  label,
  max,
  min,
  onChange,
  step,
  value,
}: {
  label: string;
  max?: number;
  min: number;
  onChange: (value: number) => void;
  step: number;
  value: number;
}) {
  return (
    <label className="space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        className="h-10 w-full rounded-md border bg-background px-3"
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </label>
  );
}

function ResultView({
  copied,
  onCopyAll,
  onDownloadJson,
  outputUrl,
  result,
}: {
  copied: boolean;
  onCopyAll: () => void;
  onDownloadJson: () => void;
  outputUrl: string | null;
  result: TransparentMarginResult;
}) {
  const success = result.status === "trimmed";

  return (
    <div className="space-y-5">
      <div
        className={`rounded-lg border p-4 ${
          success
            ? "border-emerald-200 bg-emerald-50 text-emerald-950"
            : "border-amber-200 bg-amber-50 text-amber-950"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              {success ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
              {success
                ? "Transparent margins trimmed"
                : formatTransparentMarginStatus(result.status)}
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-normal">
              {formatDimensions(result.outputWidth, result.outputHeight)}
            </p>
            <p className="mt-1 text-sm">
              {formatTransparentMarginStatus(result.status)} from{" "}
              {formatDimensions(result.originalWidth, result.originalHeight)}.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full transparent margin result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
      </div>

      {outputUrl ? (
        <div className="overflow-hidden rounded-lg border bg-[linear-gradient(45deg,#f3f4f6_25%,transparent_25%),linear-gradient(-45deg,#f3f4f6_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f3f4f6_75%),linear-gradient(-45deg,transparent_75%,#f3f4f6_75%)] bg-[length:18px_18px] bg-[position:0_0,0_9px,9px_-9px,-9px_0px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- Blob URLs from canvas exports cannot be optimized by next/image. */}
          <img
            src={outputUrl}
            alt="Trimmed transparent image output preview"
            className="max-h-80 w-full object-contain"
          />
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-3">
        <Metric
          label="Trim status"
          value={formatTransparentMarginStatus(result.status)}
          status={result.status}
        />
        <Metric
          label="Removed"
          value={`${result.removedPixels.toLocaleString("en-US")} px`}
          status={result.status}
        />
        <Metric
          label="Alpha"
          value={result.hasAlphaChannel ? "Detected" : "Not detected"}
          status={result.status}
        />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Measured transparent area</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow
            label="Crop box"
            value={`x ${result.cropBox.x.toLocaleString(
              "en-US"
            )}, y ${result.cropBox.y.toLocaleString(
              "en-US"
            )}, ${formatDimensions(
              result.cropBox.width,
              result.cropBox.height
            )}`}
          />
          <DetailRow
            label="Margins removed"
            value={`top ${result.transparentEdges.top}px, right ${result.transparentEdges.right}px, bottom ${result.transparentEdges.bottom}px, left ${result.transparentEdges.left}px`}
          />
          <DetailRow
            label="Visible pixels"
            value={`${result.visiblePixelPercent.toFixed(2)}%`}
          />
          <DetailRow
            label="Transparent pixels"
            value={`${result.transparentPixelPercent.toFixed(2)}%`}
          />
          <DetailRow
            label="Alpha threshold"
            value={`${result.settings.alphaThreshold}`}
          />
          <DetailRow label="Output file" value={result.outputFileName} />
        </dl>
      </div>

      <div className="flex flex-wrap gap-2">
        {outputUrl ? (
          <Button
            type="button"
            onClick={() => downloadUrl(outputUrl, result.outputFileName)}
          >
            <Download className="mr-2 h-4 w-4" />
            Download trimmed PNG
          </Button>
        ) : null}
        <Button type="button" variant="outline" onClick={onDownloadJson}>
          <Download className="mr-2 h-4 w-4" />
          Download JSON
        </Button>
      </div>
    </div>
  );
}

function Metric({
  label,
  status,
  value,
}: {
  label: string;
  status: TransparentMarginStatus;
  value: string;
}) {
  const tone =
    status === "trimmed"
      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
      : status === "all-transparent"
      ? "border-red-200 bg-red-50 text-red-950"
      : "border-amber-200 bg-amber-50 text-amber-950";

  return (
    <div className={`rounded-lg border p-3 ${tone}`}>
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[160px_1fr]">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words text-foreground">{value}</dd>
    </div>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<Scissors className="h-5 w-5" />}
      title="No transparent image selected"
      text="Choose an image to detect transparent padding, trim bounds, output dimensions, and preserved PNG transparency."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Reading alpha pixels locally"
      text="The image is decoded in your browser and scanned for transparent edges before any download is created."
    />
  );
}

function ResultShell({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="rounded-full border bg-background p-3">{icon}</div>
      <p className="mt-4 font-semibold">{title}</p>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
        {text}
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
  tone?: "error" | "info";
}) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
        tone === "error"
          ? "border-red-200 bg-red-50 text-red-950"
          : "border-border bg-muted/20"
      }`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function decodeImage(file: File): Promise<DecodedImage> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = imageUrl;
    await image.decode();

    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (!width || !height) {
      throw new Error("This image has no readable width or height.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("This browser could not create an image canvas.");
    }
    context.clearRect(0, 0, width, height);
    context.drawImage(image, 0, 0);
    return { canvas, height, width };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function createTrimmedImageBlob(
  sourceCanvas: HTMLCanvasElement,
  result: TransparentMarginResult
) {
  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = result.cropBox.width;
  outputCanvas.height = result.cropBox.height;
  const context = outputCanvas.getContext("2d");
  if (!context) {
    throw new Error("This browser could not create an output canvas.");
  }
  context.clearRect(0, 0, outputCanvas.width, outputCanvas.height);
  context.drawImage(
    sourceCanvas,
    result.cropBox.x,
    result.cropBox.y,
    result.cropBox.width,
    result.cropBox.height,
    0,
    0,
    result.cropBox.width,
    result.cropBox.height
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    outputCanvas.toBlob(resolve, "image/png")
  );
  if (!blob) {
    throw new Error("This browser could not encode the trimmed PNG.");
  }
  return blob;
}

function downloadUrl(url: string, fileName: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "nofollow noopener noreferrer";
  link.click();
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  try {
    downloadUrl(url, fileName);
  } finally {
    URL.revokeObjectURL(url);
  }
}
