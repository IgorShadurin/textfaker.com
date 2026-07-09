"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  comparePixelImageDimensions,
  comparePixelImages,
  createPixelDiffDownloadName,
  detectPixelDiffFileSupport,
  formatPixelDiffCount,
  formatPixelDiffPercent,
  getPixelDiffAcceptValue,
  normalizePixelTolerance,
  pixelDiffSupportedFileTypes,
  type PixelDimensionComparison,
  type PixelDiffResult,
} from "@/lib/pixel-by-pixel-image-diff";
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
  type RefObject,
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
  | "processing"
  | "ready"
  | "dimension-mismatch"
  | "error"
  | "locked";

type ImageSlot = "baseline" | "changed";

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

type DiffImageInput = {
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  pixels: Uint8ClampedArray;
  previewUrl: string;
  width: number;
};

type DiffReadyResult = {
  baseline: DiffImageInput;
  changed: DiffImageInput;
  diffDownloadName: string;
  diffUrl: string;
  outputSize: number;
  result: PixelDiffResult;
};

const acceptValue = getPixelDiffAcceptValue();
const maxFileSize = 60 * 1024 * 1024;
const maxExactPixels = 24_000_000;
const toolSlug = "pixel-by-pixel-image-diff";

export function PixelByPixelImageDiffTool() {
  const baselineInputRef = useRef<HTMLInputElement>(null);
  const changedInputRef = useRef<HTMLInputElement>(null);
  const accessConsumedRef = useRef(false);
  const diffUrlRef = useRef<string | null>(null);
  const previewUrlsRef = useRef<string[]>([]);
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
  const [baselineImage, setBaselineImage] = useState<DiffImageInput | null>(
    null
  );
  const [changedImage, setChangedImage] = useState<DiffImageInput | null>(null);
  const [copied, setCopied] = useState(false);
  const [dimensionMismatch, setDimensionMismatch] =
    useState<PixelDimensionComparison | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [readyResult, setReadyResult] = useState<DiffReadyResult | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [tolerance, setTolerance] = useState(0);
  const [viewMode, setViewMode] = useState<"diff" | "side-by-side">("diff");

  const revokeDiffUrl = useCallback(() => {
    if (diffUrlRef.current) URL.revokeObjectURL(diffUrlRef.current);
    diffUrlRef.current = null;
  }, []);

  const resetComparisonOnly = useCallback(() => {
    revokeDiffUrl();
    setReadyResult(null);
    setDimensionMismatch(null);
    setCopied(false);
  }, [revokeDiffUrl]);

  const resetTool = useCallback(() => {
    resetComparisonOnly();
    accessConsumedRef.current = false;
    setState("idle");
    setMessage(null);
    setBaselineImage((current) => {
      if (current) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    setChangedImage((current) => {
      if (current) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    if (baselineInputRef.current) baselineInputRef.current.value = "";
    if (changedInputRef.current) changedInputRef.current.value = "";
  }, [resetComparisonOnly]);

  useEffect(() => {
    return () => {
      revokeDiffUrl();
      for (const previewUrl of previewUrlsRef.current) {
        URL.revokeObjectURL(previewUrl);
      }
      previewUrlsRef.current = [];
    };
  }, [revokeDiffUrl]);

  const setImage = useCallback(
    (slot: ImageSlot, image: DiffImageInput) => {
      resetComparisonOnly();
      accessConsumedRef.current = false;
      setMessage(null);
      setState("selected");

      if (slot === "baseline") {
        setBaselineImage((current) => {
          if (current) URL.revokeObjectURL(current.previewUrl);
          return image;
        });
      } else {
        setChangedImage((current) => {
          if (current) URL.revokeObjectURL(current.previewUrl);
          return image;
        });
      }
    },
    [resetComparisonOnly]
  );

  const loadFile = useCallback(
    async (slot: ImageSlot, file: File) => {
      setPaymentNotice(null);
      setMessage(null);
      setCopied(false);

      if (!detectPixelDiffFileSupport(file)) {
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 60 MB.");
        return;
      }

      setState("processing");

      try {
        const decoded = await decodeImage(file);
        const totalPixels = decoded.width * decoded.height;

        if (totalPixels > maxExactPixels) {
          decoded.close?.();
          setState("error");
          setMessage(
            "This image is too large for exact browser-local pixel comparison. Choose images up to 24 megapixels."
          );
          return;
        }

        const pixels = readImagePixels(decoded);
        decoded.close?.();

        const previewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.push(previewUrl);

        setImage(slot, {
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || "Unknown image type",
          height: decoded.height,
          pixels: new Uint8ClampedArray(pixels),
          previewUrl,
          width: decoded.width,
        });
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for pixel comparison."
        );
      }
    },
    [setImage, setPaymentNotice]
  );

  const compareImages = useCallback(
    async (
      options: { consumeAccess: boolean; toleranceOverride?: number } = {
        consumeAccess: true,
      }
    ) => {
      if (!baselineImage || !changedImage) {
        setState("error");
        setMessage("Choose both a baseline image and a changed image.");
        return;
      }

      setState("processing");
      setMessage(null);
      setCopied(false);
      resetComparisonOnly();

      const dimensions = comparePixelImageDimensions(
        baselineImage,
        changedImage
      );

      if (!dimensions.matches) {
        setDimensionMismatch(dimensions);
        setState("dimension-mismatch");
        return;
      }

      try {
        const nextTolerance = options.toleranceOverride ?? tolerance;
        const result = comparePixelImages({
          baselinePixels: baselineImage.pixels,
          changedPixels: changedImage.pixels,
          height: baselineImage.height,
          tolerance: nextTolerance,
          width: baselineImage.width,
        });

        if (options.consumeAccess && !accessConsumedRef.current) {
          const accessSnapshot = await fetchToolAccessStatus();

          if (!accessSnapshot) {
            setState("error");
            setMessage("Failed to check tool access. Please try again.");
            return;
          }

          if (accessSnapshot.access === "needs_login") {
            setState("locked");
            setMessage("Image comparison is ready. Sign in to view it.");
            setShowLoginRequiredModal(true);
            return;
          }

          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage("Image comparison is ready. Upgrade to keep comparing.");
            setShowPaymentRequiredModal(true);
            return;
          }
        }

        const blob = await createDiffBlob(result);
        const diffUrl = URL.createObjectURL(blob);
        diffUrlRef.current = diffUrl;

        if (options.consumeAccess && !accessConsumedRef.current) {
          const recordedUse = await recordToolUse();

          if (!recordedUse) {
            URL.revokeObjectURL(diffUrl);
            diffUrlRef.current = null;
            setState("error");
            setMessage("Failed to record this tool use. Please try again.");
            return;
          }

          accessConsumedRef.current = true;
        }

        setReadyResult({
          baseline: baselineImage,
          changed: changedImage,
          diffDownloadName: createPixelDiffDownloadName(
            baselineImage.fileName,
            changedImage.fileName
          ),
          diffUrl,
          outputSize: blob.size,
          result,
        });
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "The image diff could not be generated."
        );
      }
    },
    [
      baselineImage,
      changedImage,
      fetchToolAccessStatus,
      recordToolUse,
      resetComparisonOnly,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
      tolerance,
    ]
  );

  const updateTolerance = (value: number) => {
    const normalized = normalizePixelTolerance(value);
    setTolerance(normalized);
    if (baselineImage && changedImage && accessConsumedRef.current) {
      void compareImages({
        consumeAccess: false,
        toleranceOverride: normalized,
      });
    }
  };

  const copyText = useMemo(() => {
    if (readyResult) return buildCopyText(readyResult);
    if (dimensionMismatch)
      return buildDimensionMismatchCopyText(dimensionMismatch);
    return "";
  }, [dimensionMismatch, readyResult]);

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

  const canCompare = Boolean(baselineImage && changedImage);

  return (
    <>
      <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(340px,1.05fr)]">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <ImageDropZone
                inputRef={baselineInputRef}
                image={baselineImage}
                label="Baseline image"
                loading={state === "processing"}
                onFiles={(files) => {
                  const file = files?.[0];
                  if (file) void loadFile("baseline", file);
                }}
              />
              <ImageDropZone
                inputRef={changedInputRef}
                image={changedImage}
                label="Changed image"
                loading={state === "processing"}
                onFiles={(files) => {
                  const file = files?.[0];
                  if (file) void loadFile("changed", file);
                }}
              />
            </div>

            <section className="rounded-lg border bg-background p-4">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                <h2 className="text-lg font-semibold">Diff settings</h2>
              </div>
              <div className="mt-4 grid gap-4">
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">
                    Tolerance: {tolerance} channel levels
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="255"
                    step="1"
                    value={tolerance}
                    onChange={(event) =>
                      updateTolerance(Number(event.target.value))
                    }
                  />
                  <span className="text-xs text-muted-foreground">
                    Tolerance ignores pixels whose maximum RGBA channel delta is
                    at or below this value.
                  </span>
                </label>
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Result view</span>
                  <select
                    value={viewMode}
                    className="h-10 rounded-md border bg-background px-3"
                    onChange={(event) =>
                      setViewMode(event.target.value as typeof viewMode)
                    }
                  >
                    <option value="diff">Diff heatmap</option>
                    <option value="side-by-side">Side by side</option>
                  </select>
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={!canCompare || state === "processing"}
                    onClick={() => void compareImages({ consumeAccess: true })}
                  >
                    {state === "processing" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ImageIcon className="mr-2 h-4 w-4" />
                    )}
                    Compare images
                  </Button>
                  <Button type="button" variant="outline" onClick={resetTool}>
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Reset
                  </Button>
                </div>
              </div>
            </section>

            <SupportedFileTypes />

            {paymentNotice ? (
              <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
                {paymentNotice.text}
              </StatusNote>
            ) : null}

            {message && state !== "ready" && state !== "dimension-mismatch" ? (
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
            {state === "idle" || state === "selected" ? <EmptyState /> : null}
            {state === "processing" ? <ProcessingState /> : null}
            {state === "error" ? (
              <ResultShell
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not compare images"
                text={message || "Try two supported image files."}
              />
            ) : null}
            {state === "locked" ? (
              <ResultShell
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this result."}
              />
            ) : null}
            {state === "dimension-mismatch" && dimensionMismatch ? (
              <DimensionMismatchView
                copied={copied}
                mismatch={dimensionMismatch}
                onCopyAll={copyAllResults}
              />
            ) : null}
            {state === "ready" && readyResult ? (
              <ReadyResultView
                copied={copied}
                result={readyResult}
                viewMode={viewMode}
                onCopyAll={copyAllResults}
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

function ImageDropZone({
  image,
  inputRef,
  label,
  loading,
  onFiles,
}: {
  image: DiffImageInput | null;
  inputRef: RefObject<HTMLInputElement | null>;
  label: string;
  loading: boolean;
  onFiles: (files: FileList | null) => void;
}) {
  return (
    <ToolUploadDropZone
      inputRef={inputRef}
      accept={acceptValue}
      ariaLabel={`Select ${label.toLowerCase()}`}
      className="min-h-72 rounded-lg p-5"
      onFiles={onFiles}
    >
      <div className="flex w-full flex-col items-center gap-3 text-center">
        <div className="rounded-full bg-primary/10 p-3 text-primary">
          {loading ? (
            <Loader2 className="h-7 w-7 animate-spin" />
          ) : (
            <UploadCloud className="h-7 w-7" />
          )}
        </div>
        <div>
          <p className="font-semibold text-foreground">{label}</p>
          <p className="text-sm text-muted-foreground">
            Drop or choose a JPG, PNG, WebP, GIF, BMP, or AVIF.
          </p>
        </div>
        {image ? (
          <div className="w-full overflow-hidden rounded-lg border bg-background">
            <div className="checkerboard flex h-36 items-center justify-center p-2">
              <img
                src={image.previewUrl}
                alt={`${label} preview for ${image.fileName}`}
                className="max-h-full max-w-full object-contain"
                data-upload-no-click
              />
            </div>
            <div className="border-t px-3 py-2 text-left text-xs text-muted-foreground">
              <div className="truncate font-medium text-foreground">
                {image.fileName}
              </div>
              <div>
                {image.width} x {image.height} px ·{" "}
                {formatBytes(image.fileSize)}
              </div>
            </div>
          </div>
        ) : null}
        <Button type="button" onClick={() => inputRef.current?.click()}>
          <FileImage className="mr-2 h-4 w-4" />
          Choose image
        </Button>
      </div>
    </ToolUploadDropZone>
  );
}

function ReadyResultView({
  copied,
  onCopyAll,
  result,
  viewMode,
}: {
  copied: boolean;
  onCopyAll: () => void;
  result: DiffReadyResult;
  viewMode: "diff" | "side-by-side";
}) {
  const metrics = [
    {
      label: "Diff pixels",
      value: `${formatPixelDiffCount(
        result.result.toleranceDifferentPixels
      )} (${formatPixelDiffPercent(result.result.toleranceDifferencePercent)})`,
    },
    {
      label: "Exact changed",
      value: `${formatPixelDiffCount(
        result.result.exactDifferentPixels
      )} (${formatPixelDiffPercent(result.result.exactDifferencePercent)})`,
    },
    {
      label: "Max delta",
      value: String(result.result.maxChannelDelta),
    },
    {
      label: "RMSE",
      value: result.result.rmse.toFixed(4),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Pixel diff ready
            </div>
            <p className="mt-2 text-sm">
              Compared {formatPixelDiffCount(result.result.totalPixels)} pixels
              with tolerance {result.result.tolerance}.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full pixel diff result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
        <Button asChild className="mt-4">
          <a href={result.diffUrl} download={result.diffDownloadName}>
            <Download className="mr-2 h-4 w-4" />
            Download diff PNG
          </a>
        </Button>
      </div>

      {viewMode === "diff" ? (
        <PreviewPanel
          caption="Diff heatmap. Red and orange pixels exceeded tolerance."
          imageAlt={`Pixel diff heatmap for ${result.baseline.fileName} and ${result.changed.fileName}`}
          imageUrl={result.diffUrl}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <PreviewPanel
            caption="Baseline image"
            imageAlt={`Baseline preview for ${result.baseline.fileName}`}
            imageUrl={result.baseline.previewUrl}
            useCheckerboard
          />
          <PreviewPanel
            caption="Changed image"
            imageAlt={`Changed preview for ${result.changed.fileName}`}
            imageUrl={result.changed.previewUrl}
            useCheckerboard
          />
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {metrics.map((metric) => (
          <Metric
            key={metric.label}
            label={metric.label}
            value={metric.value}
          />
        ))}
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Pixel comparison details</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="Baseline" value={result.baseline.fileName} />
          <DetailRow label="Changed" value={result.changed.fileName} />
          <DetailRow
            label="Dimensions"
            value={`${result.result.width} x ${result.result.height} px`}
          />
          <DetailRow
            label="Identical after tolerance"
            value={formatPixelDiffCount(result.result.toleranceIdenticalPixels)}
          />
          <DetailRow
            label="Average channel delta"
            value={result.result.averageChannelDelta.toFixed(4)}
          />
          <DetailRow
            label="Mean absolute error"
            value={result.result.meanAbsoluteError.toFixed(4)}
          />
          <DetailRow label="Output file" value={result.diffDownloadName} />
          <DetailRow
            label="Output size"
            value={formatBytes(result.outputSize)}
          />
        </dl>
      </div>
    </div>
  );
}

function DimensionMismatchView({
  copied,
  mismatch,
  onCopyAll,
}: {
  copied: boolean;
  mismatch: PixelDimensionComparison;
  onCopyAll: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-5 w-5" />
              Image dimensions do not match
            </div>
            <p className="mt-2 text-sm">
              Exact pixel-by-pixel diff needs both images to have the same width
              and height. This dimension-only result did not consume a free tool
              use.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy dimension mismatch result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes both image dimensions."}
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Metric
          label="Baseline size"
          value={`${mismatch.baseline.width} x ${mismatch.baseline.height} px`}
        />
        <Metric
          label="Changed size"
          value={`${mismatch.changed.width} x ${mismatch.changed.height} px`}
        />
        <Metric label="Width delta" value={`${mismatch.widthDelta} px`} />
        <Metric label="Height delta" value={`${mismatch.heightDelta} px`} />
      </div>
    </div>
  );
}

function SupportedFileTypes() {
  return (
    <section className="rounded-lg border bg-background p-4">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Supported image types</h2>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        The tool decodes both images locally, reads RGBA pixels, and compares
        same-size image pairs without uploading them.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {pixelDiffSupportedFileTypes.map((fileType) => (
          <div key={fileType.extension} className="rounded-md border p-3">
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

function PreviewPanel({
  caption,
  imageAlt,
  imageUrl,
  useCheckerboard = false,
}: {
  caption: string;
  imageAlt: string;
  imageUrl: string;
  useCheckerboard?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div
        className={`flex min-h-64 items-center justify-center p-4 ${
          useCheckerboard ? "checkerboard" : "bg-muted/20"
        }`}
      >
        <img
          src={imageUrl}
          alt={imageAlt}
          className="max-h-[320px] max-w-full object-contain shadow-sm"
          data-upload-no-click
        />
      </div>
      <div className="border-t bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
        {caption}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<ImageIcon className="h-5 w-5" />}
      title="Pixel diff appears here"
      text="Choose a baseline image and a changed image, then compare same-size pixels locally in your browser."
    />
  );
}

function ProcessingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Preparing pixel diff"
      text="Decoding images, reading RGBA pixels, and building the diff preview."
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
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
        {icon}
      </div>
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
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

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[170px_minmax(0,1fr)]">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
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
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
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

async function decodeImage(file: File): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    return {
      close: () => bitmap.close(),
      height: bitmap.height,
      source: bitmap,
      width: bitmap.width,
    };
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => {
      URL.revokeObjectURL(url);
      resolve(element);
    };
    element.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be decoded in the browser."));
    };
    element.src = url;
  });

  return {
    height: image.naturalHeight,
    source: image,
    width: image.naturalWidth,
  };
}

function readImagePixels(image: DecodedImage) {
  if (!image.width || !image.height) {
    throw new Error("This image decoded with no readable pixel size.");
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) {
    throw new Error("Canvas pixel analysis is not available in this browser.");
  }

  canvas.width = image.width;
  canvas.height = image.height;
  ctx.clearRect(0, 0, image.width, image.height);
  ctx.drawImage(image.source, 0, 0);

  return ctx.getImageData(0, 0, image.width, image.height).data;
}

async function createDiffBlob(result: PixelDiffResult) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas export is not available in this browser.");
  }

  canvas.width = result.width;
  canvas.height = result.height;
  const imageData = ctx.createImageData(result.width, result.height);
  imageData.data.set(result.diffImageData);
  ctx.putImageData(imageData, 0, 0);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Diff PNG export failed in this browser."));
      }
    }, "image/png");
  });
}

function buildCopyText(result: DiffReadyResult) {
  return [
    `Baseline: ${result.baseline.fileName}`,
    `Changed: ${result.changed.fileName}`,
    `Dimensions: ${result.result.width} x ${result.result.height} px`,
    `Tolerance: ${result.result.tolerance}`,
    `Total pixels: ${formatPixelDiffCount(result.result.totalPixels)}`,
    `Exact different pixels: ${formatPixelDiffCount(
      result.result.exactDifferentPixels
    )} (${formatPixelDiffPercent(result.result.exactDifferencePercent)})`,
    `Different pixels after tolerance: ${formatPixelDiffCount(
      result.result.toleranceDifferentPixels
    )} (${formatPixelDiffPercent(result.result.toleranceDifferencePercent)})`,
    `Identical pixels after tolerance: ${formatPixelDiffCount(
      result.result.toleranceIdenticalPixels
    )}`,
    `Average channel delta: ${result.result.averageChannelDelta.toFixed(4)}`,
    `Maximum channel delta: ${result.result.maxChannelDelta}`,
    `Mean absolute error: ${result.result.meanAbsoluteError.toFixed(4)}`,
    `RMSE: ${result.result.rmse.toFixed(4)}`,
    `Diff PNG: ${result.diffDownloadName}`,
    `Diff PNG size: ${formatBytes(result.outputSize)}`,
  ].join("\n");
}

function buildDimensionMismatchCopyText(mismatch: PixelDimensionComparison) {
  return [
    "Pixel-by-pixel image diff: dimension mismatch",
    `Baseline dimensions: ${mismatch.baseline.width} x ${mismatch.baseline.height} px`,
    `Changed dimensions: ${mismatch.changed.width} x ${mismatch.changed.height} px`,
    `Width delta: ${mismatch.widthDelta} px`,
    `Height delta: ${mismatch.heightDelta} px`,
    "Exact pixel-by-pixel comparison requires matching width and height.",
  ].join("\n");
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) return `${kilobytes.toFixed(1)} KB`;
  return `${(kilobytes / 1024).toFixed(1)} MB`;
}
