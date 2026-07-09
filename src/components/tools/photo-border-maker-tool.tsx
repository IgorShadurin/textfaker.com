"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildPhotoBorderCopyText,
  buildPhotoBorderFileName,
  createPhotoBorderLayout,
  formatPhotoBorderBytes,
  getPhotoBorderOutputFormat,
  photoBorderOutputFormats,
  type PhotoBorderExportMimeType,
  type PhotoBorderLayout,
  type PhotoBorderSideInput,
  type PhotoBorderUnit,
} from "@/lib/photo-border-maker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Lock,
  Palette,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type LoadedPhoto = {
  file: File;
  height: number;
  previewUrl: string;
  source: CanvasImageSource;
  width: number;
};

type BorderResult = {
  blob: Blob;
  copyText: string;
  downloadUrl: string;
  fileName: string;
  layout: PhotoBorderLayout;
  outputSize: number;
  previewUrl: string;
  warnings: string[];
};

type ToolState = "idle" | "ready" | "rendering" | "done" | "error" | "locked";

const toolSlug = "photo-border-maker";
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 64_000_000;
const acceptedImageTypes =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp";

export function PhotoBorderMakerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<LoadedPhoto | null>(null);
  const resultRef = useRef<BorderResult | null>(null);
  const {
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCreatingCheckoutSession,
    isProcessingPayment,
    paymentNotice,
    recordToolUse,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  } = useToolAccess(toolSlug);
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [linkedSides, setLinkedSides] = useState(true);
  const [borders, setBorders] = useState<PhotoBorderSideInput>({
    top: 40,
    right: 40,
    bottom: 40,
    left: 40,
  });
  const [unit, setUnit] = useState<PhotoBorderUnit>("px");
  const [dpi, setDpi] = useState(300);
  const [borderColor, setBorderColor] = useState("#ffffff");
  const [outputMimeType, setOutputMimeType] =
    useState<PhotoBorderExportMimeType>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [result, setResult] = useState<BorderResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    photoRef.current = photo;
  }, [photo]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      revokePhoto(photoRef.current);
      revokeResult(resultRef.current);
    };
  }, []);

  const selectedFormat = getPhotoBorderOutputFormat(outputMimeType);
  const layoutPreview = useMemo(() => {
    if (!photo) return null;
    return createPhotoBorderLayout({
      borderColor,
      borders,
      dpi,
      outputMimeType,
      sourceHeight: photo.height,
      sourceWidth: photo.width,
      unit,
    });
  }, [borderColor, borders, dpi, outputMimeType, photo, unit]);

  const clearResult = useCallback(() => {
    setCopied(false);
    setResult((current) => {
      revokeResult(current);
      return null;
    });
  }, []);

  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      const file = fileList?.[0];
      if (!file) return;

      setMessage(null);
      clearResult();

      if (
        !file.type.startsWith("image/") &&
        !hasSupportedExtension(file.name)
      ) {
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, AVIF, GIF, or BMP image.");
        return;
      }
      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image at or below 50 MB.");
        return;
      }

      try {
        const decoded = await decodePhoto(file);
        const nextPhoto: LoadedPhoto = {
          file,
          height: decoded.height,
          previewUrl: URL.createObjectURL(file),
          source: decoded.source,
          width: decoded.width,
        };
        setPhoto((current) => {
          revokePhoto(current);
          return nextPhoto;
        });
        setState("ready");
      } catch (error) {
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "The browser could not decode this image."
        );
      } finally {
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [clearResult]
  );

  const updateBorder = (side: keyof PhotoBorderSideInput, value: number) => {
    const safeValue = Math.max(0, Number.isFinite(value) ? value : 0);
    setBorders((current) =>
      linkedSides
        ? {
            top: safeValue,
            right: safeValue,
            bottom: safeValue,
            left: safeValue,
          }
        : { ...current, [side]: safeValue }
    );
    clearResult();
  };

  const applyPreset = (nextValue: number, nextUnit: PhotoBorderUnit) => {
    setUnit(nextUnit);
    setBorders({
      top: nextValue,
      right: nextValue,
      bottom: nextValue,
      left: nextValue,
    });
    setLinkedSides(true);
    clearResult();
  };

  const resetTool = () => {
    setPhoto((current) => {
      revokePhoto(current);
      return null;
    });
    clearResult();
    setMessage(null);
    setState("idle");
    if (inputRef.current) inputRef.current.value = "";
  };

  const renderBorder = async () => {
    setCopied(false);
    setMessage(null);

    if (!photo) {
      setState("error");
      setMessage("Choose an image before adding a border.");
      return;
    }

    const layout = createPhotoBorderLayout({
      borderColor,
      borders,
      dpi,
      outputMimeType,
      sourceHeight: photo.height,
      sourceWidth: photo.width,
      unit,
    });

    if (layout.outputWidth * layout.outputHeight > maxCanvasPixels) {
      setState("error");
      setMessage(
        "Choose settings at or below 64 megapixels for local rendering."
      );
      return;
    }

    const snapshot = await fetchToolAccessStatus();
    if (snapshot?.access === "needs_login") {
      setState("locked");
      setMessage("Sign in to unlock one more free border render.");
      setShowLoginRequiredModal(true);
      return;
    }
    if (snapshot?.access === "needs_payment") {
      setState("locked");
      setMessage("Upgrade to keep rendering bordered photos.");
      setShowPaymentRequiredModal(true);
      return;
    }

    setState("rendering");
    clearResult();

    try {
      const nextResult = await createBorderResult({
        borderColor,
        layout,
        outputMimeType,
        photo,
        quality,
      });
      setResult(nextResult);
      setState("done");
      await recordToolUse();
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The browser could not render this bordered photo."
      );
    }
  };

  const copyAll = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.copyText);
    setCopied(true);
  };

  return (
    <>
      {paymentNotice ? (
        <div className="mb-4 rounded-md border bg-muted/40 p-3 text-sm">
          {paymentNotice.text}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Choose a photo</h2>
              <p className="text-sm text-muted-foreground">
                JPG, PNG, WebP, AVIF, GIF, or BMP up to 50 MB.
              </p>
            </div>
          </div>

          <ToolUploadDropZone
            accept={acceptedImageTypes}
            ariaLabel="Select an image for Photo Border Maker"
            className="mt-5 min-h-0 items-stretch justify-start p-4 text-left"
            inputRef={inputRef}
            onFiles={handleFiles}
          >
            {photo ? (
              <div className="w-full" data-upload-no-click>
                <img
                  src={photo.previewUrl}
                  alt={`${photo.file.name || "Selected image"} preview`}
                  className="h-56 w-full rounded border bg-muted object-contain"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {photo.file.name || "Selected image"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {photo.width} x {photo.height}px
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={resetTool}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Clear
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex min-h-52 w-full flex-col items-center justify-center text-center">
                <UploadCloud className="h-10 w-10 text-muted-foreground" />
                <p className="mt-3 font-medium">
                  Drop a photo here or click to choose
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The image stays local while the bordered file is rendered.
                </p>
              </div>
            )}
          </ToolUploadDropZone>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ControlLabel label="Quick border">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                defaultValue=""
                onChange={(event) => {
                  const [nextValue, nextUnit] = event.target.value.split(":");
                  if (!nextValue || !nextUnit) return;
                  applyPreset(Number(nextValue), nextUnit as PhotoBorderUnit);
                  event.target.value = "";
                }}
              >
                <option value="">Choose a preset</option>
                <option value="24:px">24 px clean edge</option>
                <option value="80:px">80 px white frame</option>
                <option value="5:percent">5% social padding</option>
                <option value="0.125:in">1/8 inch print border</option>
                <option value="0.25:in">1/4 inch print border</option>
                <option value="0.5:in">1/2 inch print border</option>
              </select>
            </ControlLabel>
            <ControlLabel label="Input unit">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={unit}
                onChange={(event) => {
                  setUnit(event.target.value as PhotoBorderUnit);
                  clearResult();
                }}
              >
                <option value="px">Pixels</option>
                <option value="percent">Percent of width</option>
                <option value="in">Inches</option>
                <option value="mm">Millimeters</option>
                <option value="cm">Centimeters</option>
              </select>
            </ControlLabel>
            <ControlLabel label="Border sides">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={linkedSides ? "linked" : "custom"}
                onChange={(event) => {
                  const linked = event.target.value === "linked";
                  setLinkedSides(linked);
                  if (linked) {
                    updateBorder("top", borders.top);
                  }
                }}
              >
                <option value="linked">Equal on all sides</option>
                <option value="custom">Custom per side</option>
              </select>
            </ControlLabel>
            <NumberControl
              label="DPI for print math"
              max={1200}
              min={1}
              value={dpi}
              onChange={setDpi}
            />
            <NumberControl
              label="Top border"
              max={5000}
              min={0}
              step={unit === "px" ? 1 : 0.01}
              value={borders.top}
              onChange={(value) => updateBorder("top", value)}
            />
            <NumberControl
              label="Right border"
              max={5000}
              min={0}
              step={unit === "px" ? 1 : 0.01}
              value={borders.right}
              onChange={(value) => updateBorder("right", value)}
              disabled={linkedSides}
            />
            <NumberControl
              label="Bottom border"
              max={5000}
              min={0}
              step={unit === "px" ? 1 : 0.01}
              value={borders.bottom}
              onChange={(value) => updateBorder("bottom", value)}
              disabled={linkedSides}
            />
            <NumberControl
              label="Left border"
              max={5000}
              min={0}
              step={unit === "px" ? 1 : 0.01}
              value={borders.left}
              onChange={(value) => updateBorder("left", value)}
              disabled={linkedSides}
            />
            <ControlLabel label="Border color">
              <div className="flex gap-2">
                <input
                  className="h-10 w-14 rounded-md border bg-background px-1"
                  type="color"
                  value={borderColor}
                  onChange={(event) => {
                    setBorderColor(event.target.value);
                    clearResult();
                  }}
                />
                <input
                  className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm"
                  value={borderColor}
                  onChange={(event) => {
                    setBorderColor(event.target.value);
                    clearResult();
                  }}
                />
              </div>
            </ControlLabel>
            <ControlLabel label="Export format">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={outputMimeType}
                onChange={(event) => {
                  setOutputMimeType(
                    event.target.value as PhotoBorderExportMimeType
                  );
                  clearResult();
                }}
              >
                {photoBorderOutputFormats.map((format) => (
                  <option key={format.mimeType} value={format.mimeType}>
                    {format.label}
                  </option>
                ))}
              </select>
            </ControlLabel>
            {selectedFormat.supportsQuality ? (
              <ControlLabel label={`Quality ${Math.round(quality * 100)}%`}>
                <input
                  type="range"
                  min="0.5"
                  max="1"
                  step="0.01"
                  value={quality}
                  onChange={(event) => {
                    setQuality(Number(event.target.value));
                    clearResult();
                  }}
                  className="w-full"
                />
              </ControlLabel>
            ) : null}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={renderBorder}
              disabled={state === "rendering"}
            >
              {state === "rendering" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Palette className="h-4 w-4" />
              )}
              Render border
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>
        </section>

        <section className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Border result</h2>
              <p className="text-sm text-muted-foreground">
                Output dimensions, image rectangle, file type, size, and
                download.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <StatusMessage
                icon={<UploadCloud className="h-5 w-5" />}
                title="No photo selected"
                text="Choose a photo to calculate border dimensions and render a new file."
              />
            ) : null}
            {state === "ready" && layoutPreview ? (
              <LayoutPreview layout={layoutPreview} />
            ) : null}
            {state === "rendering" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Rendering border"
                text="Drawing the source photo onto a larger canvas and exporting a Blob."
              />
            ) : null}
            {state === "done" && result ? (
              <ResultView copied={copied} result={result} onCopyAll={copyAll} />
            ) : null}
            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not render this border"
                text={
                  message ?? "Check the selected image and border settings."
                }
              />
            ) : null}
            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={
                  message ?? "Sign in or upgrade to keep rendering borders."
                }
              />
            ) : null}
          </div>
        </section>
      </div>

      <div className="mt-6 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-600" />
          <div>
            <p className="font-medium">Local photo border rendering</p>
            <p className="mt-1 text-sm text-muted-foreground">
              The selected image is decoded, bordered, previewed, and downloaded
              in this browser. Unsupported files, missing input, and failed
              renders do not consume a free use.
            </p>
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

function LayoutPreview({ layout }: { layout: PhotoBorderLayout }) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-600 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
          <div>
            <p className="font-semibold">
              Output will be {layout.outputWidth} x {layout.outputHeight}px
            </p>
            <p className="mt-1 text-sm">
              The source image is placed at {layout.imageRectangle.x},{" "}
              {layout.imageRectangle.y} with {layout.borders.top}/
              {layout.borders.right}/{layout.borders.bottom}/
              {layout.borders.left}px borders.
            </p>
          </div>
        </div>
      </div>
      <ResultGrid
        rows={[
          ["Source", `${layout.sourceWidth} x ${layout.sourceHeight}px`],
          ["Canvas", `${layout.outputWidth} x ${layout.outputHeight}px`],
          [
            "Print estimate",
            `${layout.printSize.widthInches} x ${layout.printSize.heightInches} in at ${layout.dpi} DPI`,
          ],
          [
            "Image rectangle",
            `${layout.imageRectangle.x},${layout.imageRectangle.y},${layout.imageRectangle.width}x${layout.imageRectangle.height}`,
          ],
          ["Output MIME", layout.outputMimeType],
          [
            "Validation",
            layout.warnings.length ? layout.warnings.join("; ") : "ready",
          ],
        ]}
      />
    </div>
  );
}

function ResultView({
  copied,
  onCopyAll,
  result,
}: {
  copied: boolean;
  onCopyAll: () => void;
  result: BorderResult;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-600 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
            <div>
              <p className="font-semibold">Bordered photo ready</p>
              <p className="mt-1 text-sm">
                {result.layout.outputWidth} x {result.layout.outputHeight}px,{" "}
                {result.layout.outputMimeType},{" "}
                {formatPhotoBorderBytes(result.outputSize)}
              </p>
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={onCopyAll}>
            <Copy className="h-4 w-4" />
            {copied ? "Copied" : "Copy all"}
          </Button>
        </div>
      </div>

      <img
        src={result.previewUrl}
        alt="Bordered photo preview"
        className="max-h-[26rem] w-full rounded-lg border bg-muted object-contain"
      />

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <a href={result.downloadUrl} download={result.fileName}>
            <Download className="h-4 w-4" />
            Download {result.fileName}
          </a>
        </Button>
      </div>

      {result.warnings.length ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          {result.warnings.join(" ")}
        </div>
      ) : null}

      <ResultGrid
        rows={[
          ["File name", result.fileName],
          [
            "Source",
            `${result.layout.sourceWidth} x ${result.layout.sourceHeight}px`,
          ],
          [
            "Canvas",
            `${result.layout.outputWidth} x ${result.layout.outputHeight}px`,
          ],
          ["Border top", `${result.layout.borders.top}px`],
          ["Border right", `${result.layout.borders.right}px`],
          ["Border bottom", `${result.layout.borders.bottom}px`],
          ["Border left", `${result.layout.borders.left}px`],
          [
            "Image rectangle",
            `${result.layout.imageRectangle.x},${result.layout.imageRectangle.y},${result.layout.imageRectangle.width}x${result.layout.imageRectangle.height}`,
          ],
          ["Output MIME", result.layout.outputMimeType],
          ["Output size", formatPhotoBorderBytes(result.outputSize)],
        ]}
      />
    </div>
  );
}

function ResultGrid({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid gap-2 rounded-lg border bg-muted/20 p-4 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            {label}
          </dt>
          <dd className="mt-1 break-words font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function StatusMessage({
  icon,
  text,
  title,
}: {
  icon: React.ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-5">
      <div className="flex items-start gap-3">
        {icon}
        <div>
          <p className="font-medium">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}

function ControlLabel({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <label className="block text-sm font-medium">
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

function NumberControl({
  disabled = false,
  label,
  max,
  min,
  onChange,
  step = 1,
  value,
}: {
  disabled?: boolean;
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
}) {
  return (
    <ControlLabel label={label}>
      <input
        className="h-10 w-full rounded-md border bg-background px-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
        disabled={disabled}
        max={max}
        min={min}
        step={step}
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </ControlLabel>
  );
}

async function createBorderResult({
  borderColor,
  layout,
  outputMimeType,
  photo,
  quality,
}: {
  borderColor: string;
  layout: PhotoBorderLayout;
  outputMimeType: PhotoBorderExportMimeType;
  photo: LoadedPhoto;
  quality: number;
}) {
  const canvas = document.createElement("canvas");
  canvas.width = layout.outputWidth;
  canvas.height = layout.outputHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas rendering is not available in this browser.");
  }

  context.fillStyle = borderColor;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    photo.source,
    layout.imageRectangle.x,
    layout.imageRectangle.y,
    layout.imageRectangle.width,
    layout.imageRectangle.height
  );

  const blob = await canvasToBlob(canvas, outputMimeType, quality);
  const actualMimeType =
    blob.type === outputMimeType
      ? outputMimeType
      : (blob.type as PhotoBorderExportMimeType) || "image/png";
  const fileName = buildPhotoBorderFileName(photo.file.name, actualMimeType);
  const downloadUrl = URL.createObjectURL(blob);
  const previewUrl = URL.createObjectURL(blob);
  const warnings = [...layout.warnings];

  if (blob.type && blob.type !== outputMimeType) {
    warnings.push(
      `Browser exported ${blob.type} instead of ${outputMimeType}.`
    );
  }

  const copyText = buildPhotoBorderCopyText({
    blobGenerated: true,
    borderColor: layout.borderColor,
    borders: layout.borders,
    dpi: layout.dpi,
    fileName,
    imageRectangle: layout.imageRectangle,
    outputHeight: layout.outputHeight,
    outputMimeType: actualMimeType,
    outputSize: blob.size,
    outputWidth: layout.outputWidth,
    sourceHeight: layout.sourceHeight,
    sourceWidth: layout.sourceWidth,
    toolName: "Photo Border Maker",
    unit: layout.unit,
    warnings,
  });

  return {
    blob,
    copyText,
    downloadUrl,
    fileName,
    layout: {
      ...layout,
      outputMimeType: actualMimeType,
      warnings,
    },
    outputSize: blob.size,
    previewUrl,
    warnings,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: PhotoBorderExportMimeType,
  quality: number
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The browser returned an empty image Blob."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

async function decodePhoto(file: File) {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        height: bitmap.height,
        source: bitmap,
        width: bitmap.width,
      };
    } catch {
      // Fall back to HTMLImageElement decoding below.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("The browser could not decode this image."));
      element.src = url;
    });
    return {
      height: image.naturalHeight,
      source: image,
      width: image.naturalWidth,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function hasSupportedExtension(fileName: string) {
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(fileName);
}

function revokePhoto(photo: LoadedPhoto | null) {
  if (!photo) return;
  URL.revokeObjectURL(photo.previewUrl);
  if ("close" in photo.source && typeof photo.source.close === "function") {
    photo.source.close();
  }
}

function revokeResult(result: BorderResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.downloadUrl);
  URL.revokeObjectURL(result.previewUrl);
}
