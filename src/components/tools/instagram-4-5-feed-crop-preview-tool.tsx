"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildInstagram45CopyText,
  createInstagram45CropResult,
  getInstagram45OutputFormat,
  instagram45OutputFormats,
  type Instagram45CropMode,
  type Instagram45CropResult,
  type Instagram45OutputMimeType,
} from "@/lib/instagram-4-5-feed-crop-preview";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Lock,
  Move,
  RotateCcw,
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

type LoadedImage = {
  close?: () => void;
  file: File;
  height: number;
  previewUrl: string;
  source: CanvasImageSource;
  width: number;
};

type PreviewResult = {
  copyText: string;
  downloadUrl: string;
  result: Instagram45CropResult;
  size: number;
};

type ToolState = "idle" | "selected" | "processing" | "ready" | "error" | "locked";

const toolSlug = "instagram-4-5-feed-crop-preview";
const acceptedImageTypes =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp";
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 48_000_000;

export function Instagram45FeedCropPreviewTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const loadedImageRef = useRef<LoadedImage | null>(null);
  const previewResultRef = useRef<PreviewResult | null>(null);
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
  const [loadedImage, setLoadedImage] = useState<LoadedImage | null>(null);
  const [mode, setMode] = useState<Instagram45CropMode>("crop");
  const [focalX, setFocalX] = useState(0.5);
  const [focalY, setFocalY] = useState(0.5);
  const [outputWidth, setOutputWidth] = useState(1080);
  const [outputMimeType, setOutputMimeType] =
    useState<Instagram45OutputMimeType>("image/jpeg");
  const [quality, setQuality] = useState(0.92);
  const [message, setMessage] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<PreviewResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadedImageRef.current = loadedImage;
  }, [loadedImage]);

  useEffect(() => {
    previewResultRef.current = previewResult;
  }, [previewResult]);

  useEffect(() => {
    return () => {
      revokeLoadedImage(loadedImageRef.current);
      revokePreviewResult(previewResultRef.current);
    };
  }, []);

  const draftResult = useMemo(() => {
    if (!loadedImage) return null;
    return createInstagram45CropResult({
      fileName: loadedImage.file.name,
      focalX,
      focalY,
      mode,
      outputMimeType,
      outputWidth,
      sourceHeight: loadedImage.height,
      sourceWidth: loadedImage.width,
    });
  }, [focalX, focalY, loadedImage, mode, outputMimeType, outputWidth]);

  const clearResult = useCallback(() => {
    setCopied(false);
    setPreviewResult((current) => {
      revokePreviewResult(current);
      return null;
    });
  }, []);

  const resetTool = useCallback(() => {
    setState("idle");
    setMessage(null);
    setPaymentNotice(null);
    setLoadedImage((current) => {
      revokeLoadedImage(current);
      return null;
    });
    clearResult();
    if (inputRef.current) inputRef.current.value = "";
  }, [clearResult, setPaymentNotice]);

  const markChanged = () => {
    clearResult();
    if (loadedImage) setState("selected");
  };

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;

      setPaymentNotice(null);
      setMessage(null);
      clearResult();

      if (!file.type.startsWith("image/") && !hasSupportedExtension(file.name)) {
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, AVIF, GIF, or BMP image file.");
        return;
      }
      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      try {
        setState("selected");
        const decoded = await decodeImage(file);
        if (decoded.width * decoded.height > maxCanvasPixels) {
          decoded.close?.();
          throw new Error("Choose an image at or below 48 megapixels for local canvas export.");
        }
        setLoadedImage((current) => {
          revokeLoadedImage(current);
          return {
            close: decoded.close,
            file,
            height: decoded.height,
            previewUrl: URL.createObjectURL(file),
            source: decoded.source,
            width: decoded.width,
          };
        });
        if (inputRef.current) inputRef.current.value = "";
      } catch (error) {
        setLoadedImage((current) => {
          revokeLoadedImage(current);
          return null;
        });
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded in the browser."
        );
      }
    },
    [clearResult, setPaymentNotice]
  );

  const generatePreview = async () => {
    if (!loadedImage || !draftResult) {
      setState("error");
      setMessage("Choose an image before generating the 4:5 preview.");
      return;
    }

    setState("processing");
    setMessage(null);
    clearResult();

    const accessSnapshot = await fetchToolAccessStatus();
    if (!accessSnapshot) {
      setState("error");
      setMessage("Failed to check tool access. Please try again.");
      return;
    }
    if (accessSnapshot.access === "needs_login") {
      setState("locked");
      setMessage("Sign in to unlock one more free crop preview.");
      setShowLoginRequiredModal(true);
      return;
    }
    if (accessSnapshot.access === "needs_payment") {
      setState("locked");
      setMessage("Upgrade to keep generating crop previews.");
      setShowPaymentRequiredModal(true);
      return;
    }

    try {
      const nextResult = await createPreviewResult(loadedImage, draftResult, quality);
      const recordedUse = await recordToolUse();
      if (!recordedUse) {
        revokePreviewResult(nextResult);
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }
      setPreviewResult(nextResult);
      setState("ready");
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The browser could not export the 4:5 preview image."
      );
    }
  };

  const copyAll = async () => {
    const copyText =
      previewResult?.copyText ?? (draftResult ? buildInstagram45CopyText(draftResult) : "");
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  const resultForDisplay = previewResult?.result ?? draftResult;
  const selectedFormat = getInstagram45OutputFormat(outputMimeType);

  return (
    <>
      {paymentNotice ? (
        <div className="mb-4 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
          {paymentNotice.text}
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className="self-start rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Choose one image</h2>
              <p className="text-sm text-muted-foreground">
                JPG, PNG, WebP, AVIF, GIF, or BMP images up to 50 MB.
              </p>
            </div>
          </div>

          <ToolUploadDropZone
            accept={acceptedImageTypes}
            ariaLabel="Select an image for Instagram 4:5 crop preview"
            className="mt-5 min-h-0 p-4"
            inputRef={inputRef}
            onFiles={handleFiles}
          >
            {loadedImage ? (
              <div className="w-full" data-upload-no-click>
                <img
                  src={loadedImage.previewUrl}
                  alt={`Selected preview for ${loadedImage.file.name || "Instagram crop image"}`}
                  className="max-h-72 w-full rounded-md border bg-muted object-contain"
                />
                <div className="mt-3 text-left">
                  <p className="truncate text-sm font-medium">
                    {loadedImage.file.name || "Selected image"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {loadedImage.width} x {loadedImage.height}px,{" "}
                    {formatBytes(loadedImage.file.size)}
                  </p>
                </div>
                <p className="mt-3 text-center text-sm text-muted-foreground">
                  Drop another image here or click the open area to replace it.
                </p>
              </div>
            ) : (
              <div className="flex min-h-52 w-full flex-col items-center justify-center text-center">
                <UploadCloud className="h-10 w-10 text-muted-foreground" />
                <p className="mt-3 font-medium">Drop an image here or click to choose</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The crop preview and export stay in this browser.
                </p>
              </div>
            )}
          </ToolUploadDropZone>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ControlLabel label="Preview mode">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={mode}
                onChange={(event) => {
                  setMode(event.target.value as Instagram45CropMode);
                  markChanged();
                }}
              >
                <option value="crop">Crop to fill 4:5</option>
                <option value="pad">Pad to preserve full image</option>
              </select>
            </ControlLabel>
            <ControlLabel label="Export format">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={outputMimeType}
                onChange={(event) => {
                  setOutputMimeType(event.target.value as Instagram45OutputMimeType);
                  markChanged();
                }}
              >
                {instagram45OutputFormats.map((format) => (
                  <option key={format.mimeType} value={format.mimeType}>
                    {format.label}
                  </option>
                ))}
              </select>
            </ControlLabel>
            <ControlLabel label="Output width">
              <input
                type="number"
                min={320}
                max={4096}
                step={1}
                inputMode="numeric"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={outputWidth}
                onChange={(event) => {
                  setOutputWidth(Number(event.target.value));
                  markChanged();
                }}
              />
            </ControlLabel>
            {selectedFormat.supportsQuality ? (
              <ControlLabel label="Export quality">
                <input
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.01}
                  value={quality}
                  onChange={(event) => {
                    setQuality(Number(event.target.value));
                    markChanged();
                  }}
                  className="h-10 w-full"
                />
              </ControlLabel>
            ) : null}
          </div>

          <div className="mt-5 rounded-lg border bg-muted/20 p-4">
            <div className="flex items-center gap-2">
              <Move className="h-5 w-5" />
              <h2 className="text-lg font-semibold">Crop position</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Move the focal point before generating the export. Wider images use
              horizontal position; taller images use vertical position.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <ControlLabel label={`Horizontal ${Math.round(focalX * 100)}%`}>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={focalX}
                  onChange={(event) => {
                    setFocalX(Number(event.target.value));
                    markChanged();
                  }}
                  className="h-10 w-full"
                />
              </ControlLabel>
              <ControlLabel label={`Vertical ${Math.round(focalY * 100)}%`}>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={focalY}
                  onChange={(event) => {
                    setFocalY(Number(event.target.value));
                    markChanged();
                  }}
                  className="h-10 w-full"
                />
              </ControlLabel>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                ["Center", 0.5, 0.5],
                ["Left", 0, 0.5],
                ["Right", 1, 0.5],
                ["Top", 0.5, 0],
                ["Bottom", 0.5, 1],
              ] as const
              ).map(([label, nextX, nextY]) => (
                <Button
                  key={label}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFocalX(nextX);
                    setFocalY(nextY);
                    markChanged();
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              type="button"
              disabled={!loadedImage || state === "processing"}
              onClick={generatePreview}
            >
              {state === "processing" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ImageIcon className="mr-2 h-4 w-4" />
              )}
              Generate 4:5 preview
            </Button>
            {state !== "idle" ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>

          {message && state !== "ready" ? (
            <StatusNote
              tone={state === "error" || state === "locked" ? "error" : "info"}
              icon={state === "locked" ? <Lock className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            >
              {message}
            </StatusNote>
          ) : null}
        </section>

        <section className="rounded-lg border bg-background p-4">
          {state === "idle" ? <EmptyState /> : null}
          {state === "processing" ? <ProcessingState /> : null}
          {(state === "selected" || state === "ready") && resultForDisplay && loadedImage ? (
            <ResultView
              copied={copied}
              loadedImage={loadedImage}
              onCopyAll={copyAll}
              previewResult={previewResult}
              result={resultForDisplay}
            />
          ) : null}
          {state === "error" ? (
            <ResultShell
              icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
              title="Could not create a preview"
              text={message || "Try another supported image or smaller export size."}
            />
          ) : null}
          {state === "locked" ? (
            <ResultShell
              icon={<Lock className="h-5 w-5" />}
              title="Access required"
              text={message || "Sign in or upgrade to generate this result."}
            />
          ) : null}
        </section>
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

function ResultView({
  copied,
  loadedImage,
  onCopyAll,
  previewResult,
  result,
}: {
  copied: boolean;
  loadedImage: LoadedImage;
  onCopyAll: () => void;
  previewResult: PreviewResult | null;
  result: Instagram45CropResult;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              {previewResult ? "4:5 preview ready" : "4:5 crop plan"}
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-normal">
              {result.outputWidth} x {result.outputHeight}px
            </p>
            <p className="mt-1 text-sm">
              Crop box {result.crop.x},{result.crop.y},{result.crop.width} x{" "}
              {result.crop.height}; {result.cropLossPercent}% removed.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full Instagram 4:5 crop preview result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
      </div>

      <CropOverlay loadedImage={loadedImage} result={result} />

      {previewResult ? (
        <div className="rounded-lg border bg-muted/20 p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">Download export</p>
              <p className="text-sm text-muted-foreground">
                {previewResult.result.fileName}, {formatBytes(previewResult.size)}
              </p>
            </div>
            <Button asChild>
              <a href={previewResult.downloadUrl} download={previewResult.result.fileName}>
                <Download className="mr-2 h-4 w-4" />
                Download image
              </a>
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <Metric label="Original" value={`${result.sourceWidth} x ${result.sourceHeight}px`} />
        <Metric label="Source ratio" value={`${result.sourceAspectRatio}`} />
        <Metric label="Output" value={`${result.outputWidth} x ${result.outputHeight}px`} />
        <Metric label="Mode" value={result.mode === "crop" ? "Crop to fill" : "Pad to fit"} />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Visible result data</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="Crop x" value={`${result.crop.x}px`} />
          <DetailRow label="Crop y" value={`${result.crop.y}px`} />
          <DetailRow label="Crop width" value={`${result.crop.width}px`} />
          <DetailRow label="Crop height" value={`${result.crop.height}px`} />
          <DetailRow label="Removed top" value={`${result.removed.top}px`} />
          <DetailRow label="Removed right" value={`${result.removed.right}px`} />
          <DetailRow label="Removed bottom" value={`${result.removed.bottom}px`} />
          <DetailRow label="Removed left" value={`${result.removed.left}px`} />
          <DetailRow label="Crop loss" value={`${result.cropLossPercent}%`} />
          <DetailRow label="Output MIME type" value={result.outputMimeType} />
          <DetailRow label="Download filename" value={result.fileName} />
        </dl>
      </div>

      <div className="rounded-lg border bg-background p-3">
        <p className="font-medium">Validation</p>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {result.validationMessages.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CropOverlay({
  loadedImage,
  result,
}: {
  loadedImage: LoadedImage;
  result: Instagram45CropResult;
}) {
  const cropLeft = (result.crop.x / loadedImage.width) * 100;
  const cropTop = (result.crop.y / loadedImage.height) * 100;
  const cropWidth = (result.crop.width / loadedImage.width) * 100;
  const cropHeight = (result.crop.height / loadedImage.height) * 100;

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="relative flex min-h-64 items-center justify-center bg-muted/25 p-4">
        <div className="relative max-h-[440px] max-w-full">
          <img
            src={loadedImage.previewUrl}
            alt={`4:5 crop overlay for ${loadedImage.file.name || "selected image"}`}
            className="max-h-[440px] max-w-full object-contain"
          />
          {result.mode === "crop" ? (
            <div
              className="absolute border-2 border-emerald-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]"
              style={{
                height: `${cropHeight}%`,
                left: `${cropLeft}%`,
                top: `${cropTop}%`,
                width: `${cropWidth}%`,
              }}
            >
              <div className="absolute left-1/2 top-0 h-full w-px bg-emerald-300/80" />
              <div className="absolute left-0 top-1/2 h-px w-full bg-emerald-300/80" />
            </div>
          ) : (
            <div className="absolute inset-0 border-2 border-emerald-400" />
          )}
        </div>
      </div>
      <div className="border-t bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
        Preview overlay uses source pixels. Export uses canvas at the selected
        4:5 output size.
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<ImageIcon className="h-5 w-5" />}
      title="No crop preview yet"
      text="Choose one image to see the exact 4:5 crop box, hidden edges, output dimensions, and browser-local download."
    />
  );
}

function ProcessingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Generating crop preview"
      text="The selected image is being rendered locally with canvas. No source pixels are uploaded."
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
      <div className="rounded-full bg-background p-3 text-muted-foreground">
        {icon}
      </div>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {text}
      </p>
    </div>
  );
}

function ControlLabel({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <label className="space-y-1 text-sm font-medium">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-background p-3">
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words font-semibold">{value}</dd>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[160px_minmax(0,1fr)]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words font-medium">{value}</dd>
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
      className={
        tone === "error"
          ? "mt-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
          : "mt-4 flex gap-2 rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground"
      }
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function createPreviewResult(
  loadedImage: LoadedImage,
  result: Instagram45CropResult,
  quality: number
) {
  const canvas = document.createElement("canvas");
  canvas.width = result.outputWidth;
  canvas.height = result.outputHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas export is not available in this browser.");

  context.clearRect(0, 0, canvas.width, canvas.height);

  if (result.mode === "pad") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(
      canvas.width / loadedImage.width,
      canvas.height / loadedImage.height
    );
    const drawWidth = Math.round(loadedImage.width * scale);
    const drawHeight = Math.round(loadedImage.height * scale);
    context.drawImage(
      loadedImage.source,
      Math.floor((canvas.width - drawWidth) / 2),
      Math.floor((canvas.height - drawHeight) / 2),
      drawWidth,
      drawHeight
    );
  } else {
    context.drawImage(
      loadedImage.source,
      result.crop.x,
      result.crop.y,
      result.crop.width,
      result.crop.height,
      0,
      0,
      canvas.width,
      canvas.height
    );
  }

  const blob = await canvasToBlob(canvas, result.outputMimeType, quality);
  return {
    copyText: buildInstagram45CopyText(result),
    downloadUrl: URL.createObjectURL(blob),
    result,
    size: blob.size,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: Instagram45OutputMimeType,
  quality: number
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error(`The browser could not export ${mimeType}.`));
      },
      mimeType,
      quality
    );
  });
}

async function decodeImage(file: File): Promise<{
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
}> {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        close: () => bitmap.close(),
        height: bitmap.height,
        source: bitmap,
        width: bitmap.width,
      };
    } catch {
      // Fall back to HTMLImageElement for browser-displayable formats.
    }
  }

  return decodeImageElement(file);
}

function decodeImageElement(file: File) {
  return new Promise<{
    height: number;
    source: CanvasImageSource;
    width: number;
  }>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new window.Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      if (image.naturalWidth > 0 && image.naturalHeight > 0) {
        resolve({
          height: image.naturalHeight,
          source: image,
          width: image.naturalWidth,
        });
        return;
      }
      reject(new Error("This image loaded without readable dimensions."));
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          "This image could not be decoded by the browser. Try a supported still image file."
        )
      );
    };

    image.src = url;
  });
}

function revokeLoadedImage(image: LoadedImage | null) {
  if (!image) return;
  URL.revokeObjectURL(image.previewUrl);
  image.close?.();
}

function revokePreviewResult(result: PreviewResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.downloadUrl);
}

function hasSupportedExtension(fileName: string) {
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(fileName);
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${
    units[exponent]
  }`;
}
