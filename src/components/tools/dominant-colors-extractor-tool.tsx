"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  detectDominantColorsFileSupport,
  dominantColorsExtractorSupportedFileTypes,
  extractDominantColorsFromPixels,
  getDominantColorsAcceptValue,
  type DominantColorSwatch,
} from "@/lib/dominant-colors-extractor";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  FileSearch,
  Loader2,
  Lock,
  Palette,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
} from "lucide-react";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "reading" | "found" | "empty" | "error" | "locked";

type DominantColorResult = {
  fileName: string;
  fileSize: number;
  height: number;
  previewUrl: string;
  sampledHeight: number;
  sampledPixels: number;
  sampledWidth: number;
  swatches: DominantColorSwatch[];
  width: number;
};

const acceptValue = getDominantColorsAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxAnalysisDimension = 360;
const toolSlug = "dominant-colors-extractor";

export function DominantColorsExtractorTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previousPreviewUrlRef = useRef<string | null>(null);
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
  const [result, setResult] = useState<DominantColorResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const [maxColors, setMaxColors] = useState(8);

  const revokePreviousPreview = useCallback(() => {
    if (previousPreviewUrlRef.current) {
      URL.revokeObjectURL(previousPreviewUrlRef.current);
      previousPreviewUrlRef.current = null;
    }
  }, []);

  const resetTool = useCallback(() => {
    revokePreviousPreview();
    setState("idle");
    setResult(null);
    setMessage(null);
    setCopiedValue(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, [revokePreviousPreview]);

  const analyzeFile = useCallback(
    async (file: File) => {
      setCopiedValue(null);
      setPaymentNotice(null);

      if (!detectDominantColorsFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      setState("reading");
      setResult(null);
      setMessage(null);

      try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(
          1,
          maxAnalysisDimension / Math.max(bitmap.width, bitmap.height)
        );
        const sampledWidth = Math.max(1, Math.round(bitmap.width * scale));
        const sampledHeight = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = sampledWidth;
        canvas.height = sampledHeight;
        const context = canvas.getContext("2d", {
          willReadFrequently: true,
        });

        if (!context) {
          bitmap.close();
          throw new Error("This browser could not create an image canvas.");
        }

        context.clearRect(0, 0, sampledWidth, sampledHeight);
        context.drawImage(bitmap, 0, 0, sampledWidth, sampledHeight);
        const imageData = context.getImageData(
          0,
          0,
          sampledWidth,
          sampledHeight
        );
        const swatches = extractDominantColorsFromPixels(imageData.data, {
          maxColors,
          minAlpha: 1,
          quantizationBits: 4,
        });
        const width = bitmap.width;
        const height = bitmap.height;
        bitmap.close();

        if (swatches.length === 0) {
          setState("empty");
          setMessage(
            "The image decoded successfully, but every sampled pixel was fully transparent."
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
          setMessage("Color swatches were extracted. Sign in to view them.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage("Color swatches were extracted. Upgrade to view more.");
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        revokePreviousPreview();
        const previewUrl = URL.createObjectURL(file);
        previousPreviewUrlRef.current = previewUrl;
        setResult({
          fileName: file.name,
          fileSize: file.size,
          height,
          previewUrl,
          sampledHeight,
          sampledPixels: sampledWidth * sampledHeight,
          sampledWidth,
          swatches,
          width,
        });
        setState("found");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for color extraction."
        );
      }
    },
    [
      fetchToolAccessStatus,
      maxColors,
      recordToolUse,
      resetTool,
      revokePreviousPreview,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void analyzeFile(file);
  };

  const copyText = async (value: string, copiedKey: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedValue(copiedKey);
    window.setTimeout(() => setCopiedValue(null), 1600);
  };

  const paletteText = useMemo(() => {
    if (!result) return "";

    return result.swatches
      .map(
        (swatch, index) =>
          `${index + 1}. ${swatch.hex} | ${swatch.cssRgb} | ${
            swatch.cssHsl
          } | ${swatch.percentage}%`
      )
      .join("\n");
  }, [result]);

  const resultStats = useMemo(() => {
    if (!result) return [];

    return [
      { label: "Image size", value: `${result.width} x ${result.height} px` },
      {
        label: "Sample",
        value: `${result.sampledWidth} x ${result.sampledHeight} px`,
      },
      { label: "Swatches", value: String(result.swatches.length) },
      { label: "File size", value: formatBytes(result.fileSize) },
    ];
  }, [result]);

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

      <SupportedFileTypes />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(360px,1.1fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel="Select an image for dominant color extraction"
          onFiles={handleFiles}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
            {state === "reading" ? (
              <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
            ) : (
              <UploadCloud className="h-9 w-9 text-muted-foreground" />
            )}
          </div>

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">Choose an image</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              JPG, PNG, WebP, GIF, BMP, and AVIF files up to 50 MB.
            </p>
          </div>

          <label
            data-upload-no-click
            className="mt-5 flex w-full max-w-sm flex-col gap-2 text-left text-sm"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <SlidersHorizontal className="h-4 w-4" />
              Swatches: {maxColors}
            </span>
            <input
              type="range"
              min="3"
              max="12"
              step="1"
              value={maxColors}
              className="w-full"
              onChange={(event) => setMaxColors(Number(event.target.value))}
            />
          </label>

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
            Images are decoded and sampled locally in your browser.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Dominant colors</h2>
              <p className="text-sm text-muted-foreground">
                Ranked swatches with HEX, RGB, HSL, and percentages.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Extracting colors"
                text="Decoding the image, downsampling large dimensions, ignoring fully transparent pixels, and ranking sampled color groups."
              />
            ) : null}

            {state === "found" && result ? (
              <ResultView
                copiedValue={copiedValue}
                paletteText={paletteText}
                result={result}
                resultStats={resultStats}
                onCopy={copyText}
              />
            ) : null}

            {state === "empty" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-amber-600" />}
                title="No visible colors found"
                text={message || "Try an image with opaque or visible pixels."}
              />
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not extract colors"
                text={message || "Try another supported image file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view these swatches."}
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

function SupportedFileTypes() {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <FileImage className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Supported image types</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        Color extraction uses browser image decoding and canvas pixels. Files
        stay local; support for AVIF, WebP, and animated formats depends on the
        current browser.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3 md:grid-cols-6">
        {dominantColorsExtractorSupportedFileTypes.map((fileType) => (
          <div
            key={fileType.extension}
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
  copiedValue,
  onCopy,
  paletteText,
  result,
  resultStats,
}: {
  copiedValue: string | null;
  onCopy: (value: string, copiedKey: string) => Promise<void>;
  paletteText: string;
  result: DominantColorResult;
  resultStats: { label: string; value: string }[];
}) {
  return (
    <div className="space-y-5">
      <StatusMessage
        icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
        title="Palette extracted"
        text={`${result.fileName} produced ${
          result.swatches.length
        } ranked swatches from ${result.sampledPixels.toLocaleString()} sampled pixels.`}
      />

      <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
        <img
          src={result.previewUrl}
          alt=""
          className="aspect-square w-full rounded-md border object-cover"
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
      </div>

      <div className="space-y-3">
        {result.swatches.map((swatch, index) => (
          <div
            key={`${swatch.hex}-${index}`}
            className="overflow-hidden rounded-md border"
          >
            <div className="flex min-h-20 flex-col sm:flex-row">
              <div
                className="flex min-h-20 w-full items-center justify-center p-4 text-lg font-semibold sm:w-40"
                style={{
                  backgroundColor: swatch.hex,
                  color: swatch.textColor,
                }}
              >
                {swatch.percentage}%
              </div>
              <div className="min-w-0 flex-1 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">
                      #{index + 1} {swatch.hex}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {swatch.count.toLocaleString()} sampled pixels
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onCopy(swatch.hex, `${index}-hex`)}
                  >
                    <Copy className="h-4 w-4" />
                    {copiedValue === `${index}-hex` ? "Copied" : "Copy HEX"}
                  </Button>
                </div>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <ColorValue label="RGB" value={swatch.cssRgb} />
                  <ColorValue label="HSL" value={swatch.cssHsl} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Button type="button" onClick={() => onCopy(paletteText, "palette")}>
        <Download className="h-4 w-4" />
        {copiedValue === "palette" ? "Copied" : "Copy full palette"}
      </Button>
    </div>
  );
}

function ColorValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/40 px-2 py-1.5">
      <span className="font-medium text-muted-foreground">{label}</span>{" "}
      <span className="font-mono">{value}</span>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select an image to extract a ranked local palette with copyable HEX, RGB,
      HSL, and approximate percentage values.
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

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${
    value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1)
  } ${units[unitIndex]}`;
}
