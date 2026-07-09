"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createScanBorderJsonReport,
  createScanBorderResult,
  defaultScanBorderSettings,
  formatDimensions,
  formatScanBorderStatus,
  getScanBorderAcceptValue,
  isSupportedScanBorderFile,
  type ScanBorderMode,
  type ScanBorderOutputFormat,
  type ScanBorderResult,
  type ScanBorderSettings,
  type ScanBorderStatus,
} from "@/lib/scan-border-cropper";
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

const toolSlug = "scan-border-cropper";
const acceptValue = getScanBorderAcceptValue();
const maxFileSize = 100 * 1024 * 1024;
const maxPixels = 50_000_000;

export function ScanBorderCropperTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const outputUrlRef = useRef<string | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [settings, setSettings] = useState<ScanBorderSettings>(
    defaultScanBorderSettings
  );
  const [result, setResult] = useState<ScanBorderResult | null>(null);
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

  const updateSettings = (next: Partial<ScanBorderSettings>) => {
    setSettings((current) => ({ ...current, ...next }));
  };

  const cropFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);

      if (!isSupportedScanBorderFile(file)) {
        setState("error");
        setMessage(
          file.size <= 0
            ? "Choose a non-empty image file."
            : "Choose a PNG, JPG, JPEG, WebP, GIF, BMP, or AVIF image."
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
            "Choose an image up to 50 megapixels for browser-local cropping."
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

        const nextResult = createScanBorderResult({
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

        const accessSnapshot = await fetchToolAccessStatus();
        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }
        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage("Crop result is ready. Sign in to view it.");
          setShowLoginRequiredModal(true);
          return;
        }
        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage("Crop result is ready. Upgrade to keep cropping scans.");
          setShowPaymentRequiredModal(true);
          return;
        }
        const recordedUse = await recordToolUse();
        if (!recordedUse) {
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        const outputBlob = await createCroppedImageBlob(
          decoded.canvas,
          nextResult
        );
        const nextOutputUrl = URL.createObjectURL(outputBlob);
        outputUrlRef.current = nextOutputUrl;
        setOutputUrl(nextOutputUrl);
        setResult(nextResult);
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for scan border cropping."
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
    if (file) void cropFile(file);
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
      new Blob([createScanBorderJsonReport(result)], {
        type: "application/json",
      }),
      result.outputFileName.replace(/\.[^.]+$/, "-crop-report.json")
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
              ariaLabel="Select a scanned image for border cropping"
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
                    Drop one scanned image here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PNG, JPG, WebP, GIF, BMP, or AVIF up to 100 MB.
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
                title="Could not crop this image"
                text={message || "Try another supported image file."}
              />
            ) : null}
            {state === "locked" ? (
              <ResultShell
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this crop."}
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
  onSettingsChange: (settings: Partial<ScanBorderSettings>) => void;
  settings: ScanBorderSettings;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4" />
        <p className="font-medium">Detection settings</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Border mode</span>
          <select
            className="h-10 w-full rounded-md border bg-background px-3"
            value={settings.mode}
            onChange={(event) =>
              onSettingsChange({ mode: event.target.value as ScanBorderMode })
            }
          >
            <option value="auto">Auto detect</option>
            <option value="light">White or light border</option>
            <option value="dark">Black or dark border</option>
            <option value="sampled">Sample corners</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Output</span>
          <select
            className="h-10 w-full rounded-md border bg-background px-3"
            value={settings.outputFormat}
            onChange={(event) =>
              onSettingsChange({
                outputFormat: event.target.value as ScanBorderOutputFormat,
              })
            }
          >
            <option value="png">PNG</option>
            <option value="jpeg">JPEG</option>
          </select>
        </label>
        <NumberField
          label="Tolerance"
          min={1}
          max={120}
          step={1}
          value={settings.tolerance}
          onChange={(tolerance) =>
            onSettingsChange({ tolerance: Math.round(tolerance) })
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
        <NumberField
          label="Minimum content %"
          min={0}
          max={95}
          step={1}
          value={settings.minimumContentPercent}
          onChange={(minimumContentPercent) =>
            onSettingsChange({
              minimumContentPercent: Math.round(minimumContentPercent),
            })
          }
        />
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Auto mode samples the corners, then chooses light, dark, or sampled
        detection. Increase tolerance when scanner borders have shadows or paper
        texture.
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
  result: ScanBorderResult;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              {result.status === "cropped"
                ? "Scan border cropped"
                : "Scan border check ready"}
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-normal">
              {formatDimensions(result.outputWidth, result.outputHeight)}
            </p>
            <p className="mt-1 text-sm">
              {formatScanBorderStatus(result.status)} from{" "}
              {formatDimensions(result.originalWidth, result.originalHeight)}.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full scan crop result"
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
        <div className="overflow-hidden rounded-lg border bg-muted/20">
          {/* eslint-disable-next-line @next/next/no-img-element -- Blob URLs from canvas exports cannot be optimized by next/image. */}
          <img
            src={outputUrl}
            alt="Cropped scan output preview"
            className="max-h-80 w-full object-contain"
          />
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-3">
        <Metric
          label="Crop status"
          value={formatScanBorderStatus(result.status)}
          status={result.status}
        />
        <Metric
          label="Removed"
          value={`${result.removedPixels.toLocaleString("en-US")} px`}
          status={result.status}
        />
        <Metric
          label="Mode"
          value={result.detectedMode}
          status={result.status}
        />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Measured crop</p>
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
            label="Borders removed"
            value={`top ${result.borderEdges.top}px, right ${result.borderEdges.right}px, bottom ${result.borderEdges.bottom}px, left ${result.borderEdges.left}px`}
          />
          <DetailRow label="Background sample" value={result.backgroundColor} />
          <DetailRow
            label="Content coverage"
            value={`${result.contentPercent.toFixed(2)}%`}
          />
          <DetailRow label="Tolerance" value={`${result.settings.tolerance}`} />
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
            Download cropped image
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
  status: ScanBorderStatus;
  value: string;
}) {
  const tone =
    status === "cropped"
      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
      : status === "low-content" || status === "empty"
      ? "border-amber-200 bg-amber-50 text-amber-950"
      : "border-slate-200 bg-slate-50 text-slate-950";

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
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[150px_1fr]">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words text-foreground">{value}</dd>
    </div>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<Scissors className="h-5 w-5" />}
      title="No scan selected"
      text="Choose an image to detect scanner borders, crop box, removed edges, and output dimensions."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Reading pixels locally"
      text="The image is decoded in your browser and checked for light, dark, or sampled border areas."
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
    context.drawImage(image, 0, 0);
    return { canvas, height, width };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function createCroppedImageBlob(
  sourceCanvas: HTMLCanvasElement,
  result: ScanBorderResult
) {
  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = result.cropBox.width;
  outputCanvas.height = result.cropBox.height;
  const context = outputCanvas.getContext("2d");
  if (!context) {
    throw new Error("This browser could not create an output canvas.");
  }
  if (result.outputFormat === "jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, outputCanvas.width, outputCanvas.height);
  }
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

  const type = result.outputFormat === "jpeg" ? "image/jpeg" : "image/png";
  const blob = await new Promise<Blob | null>((resolve) =>
    outputCanvas.toBlob(resolve, type, 0.92)
  );
  if (!blob) {
    throw new Error("This browser could not encode the cropped image.");
  }
  return blob;
}

function downloadUrl(url: string, fileName: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  try {
    downloadUrl(url, fileName);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
  }
}
