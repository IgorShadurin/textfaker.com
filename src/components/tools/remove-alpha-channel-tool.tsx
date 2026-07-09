"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createRemoveAlphaDownloadName,
  detectRemoveAlphaFileSupport,
  formatRemoveAlphaCount,
  formatRemoveAlphaOutputFormat,
  formatRemoveAlphaPercent,
  getRemoveAlphaAcceptValue,
  parseRemoveAlphaMatteColor,
  removeAlphaChannel,
  removeAlphaSupportedFileTypes,
  type RemoveAlphaOutputFormat,
  type RemoveAlphaResult,
} from "@/lib/remove-alpha-channel";
import type { ImageTransparencyContainerInfo } from "@/lib/image-transparency-checker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Image as ImageIcon,
  Info,
  Loader2,
  Lock,
  PaintBucket,
  RotateCcw,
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

type ToolState = "idle" | "reading" | "ready" | "info" | "error" | "locked";

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

type SourceImage = {
  accessConsumed: boolean;
  buffer: ArrayBuffer;
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  originalPreviewUrl: string;
  pixels: Uint8ClampedArray;
  width: number;
};

type RemoveAlphaToolResult = {
  downloadName: string | null;
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  originalPreviewUrl: string;
  outputFormat: RemoveAlphaOutputFormat;
  outputSize: number | null;
  outputUrl: string | null;
  removeAlphaResult: RemoveAlphaResult;
  width: number;
};

const acceptValue = getRemoveAlphaAcceptValue();
const defaultMatteColor = "#ffffff";
const maxFileSize = 50 * 1024 * 1024;
const maxExactPixels = 24_000_000;
const matteSwatches = ["#ffffff", "#000000", "#f3f4f6", "#dbeafe", "#fde68a"];
const toolSlug = "remove-alpha-channel";

export function RemoveAlphaChannelTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const sourceRef = useRef<SourceImage | null>(null);
  const outputUrlRef = useRef<string | null>(null);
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
  const [copied, setCopied] = useState(false);
  const [jpegQuality, setJpegQuality] = useState(0.92);
  const [matteColor, setMatteColor] = useState(defaultMatteColor);
  const [message, setMessage] = useState<string | null>(null);
  const [outputFormat, setOutputFormat] =
    useState<RemoveAlphaOutputFormat>("image/png");
  const [result, setResult] = useState<RemoveAlphaToolResult | null>(null);
  const [state, setState] = useState<ToolState>("idle");

  const revokeOutputUrl = useCallback(() => {
    if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    outputUrlRef.current = null;
  }, []);

  const resetSource = useCallback(() => {
    revokeOutputUrl();
    if (sourceRef.current?.originalPreviewUrl) {
      URL.revokeObjectURL(sourceRef.current.originalPreviewUrl);
    }
    sourceRef.current = null;
  }, [revokeOutputUrl]);

  useEffect(() => resetSource, [resetSource]);

  const resetResult = useCallback(() => {
    resetSource();
    setResult(null);
    setCopied(false);
  }, [resetSource]);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const buildResultForSource = useCallback(
    async (
      source: SourceImage,
      options: {
        consumeAccess: boolean;
        jpegQualityValue: number;
        matteColorValue: string;
        outputFormatValue: RemoveAlphaOutputFormat;
      }
    ) => {
      const removeAlphaResult = removeAlphaChannel({
        buffer: source.buffer,
        fileName: source.fileName,
        fileType: source.fileType,
        matteColor: options.matteColorValue,
        pixels: source.pixels,
        totalPixels: source.width * source.height,
      });
      const hasUsefulAlpha = removeAlphaResult.flattened.hasUsefulAlpha;

      if (hasUsefulAlpha && options.consumeAccess && !source.accessConsumed) {
        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage("Opaque output is ready. Sign in to download it.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage("Opaque output is ready. Upgrade to keep exporting.");
          setShowPaymentRequiredModal(true);
          return;
        }
      }

      revokeOutputUrl();
      let outputUrl: string | null = null;
      let outputSize: number | null = null;
      let downloadName: string | null = null;

      if (hasUsefulAlpha) {
        const blob = await createOpaqueImageBlob({
          format: options.outputFormatValue,
          height: source.height,
          jpegQuality: options.jpegQualityValue,
          pixels: removeAlphaResult.flattened.data,
          width: source.width,
        });
        outputUrl = URL.createObjectURL(blob);
        outputUrlRef.current = outputUrl;
        outputSize = blob.size;
        downloadName = createRemoveAlphaDownloadName(
          source.fileName,
          options.outputFormatValue
        );

        if (options.consumeAccess && !source.accessConsumed) {
          const recordedUse = await recordToolUse();

          if (!recordedUse) {
            URL.revokeObjectURL(outputUrl);
            outputUrlRef.current = null;
            setState("error");
            setMessage("Failed to record this tool use. Please try again.");
            return;
          }

          source.accessConsumed = true;
        }
      }

      setResult({
        downloadName,
        fileName: source.fileName,
        fileSize: source.fileSize,
        fileType: source.fileType || "Unknown image type",
        height: source.height,
        originalPreviewUrl: source.originalPreviewUrl,
        outputFormat: options.outputFormatValue,
        outputSize,
        outputUrl,
        removeAlphaResult,
        width: source.width,
      });
      setState(hasUsefulAlpha ? "ready" : "info");
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      revokeOutputUrl,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const processFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);
      setCopied(false);

      if (!detectRemoveAlphaFileSupport(file)) {
        setState("error");
        setMessage("Choose a PNG, WebP, AVIF, GIF, JPG, JPEG, or BMP image.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      try {
        parseRemoveAlphaMatteColor(matteColor);
        const buffer = await file.arrayBuffer();
        const decoded = await decodeImageFile(file);
        const imageWidth = decoded.width;
        const imageHeight = decoded.height;
        const totalPixels = imageWidth * imageHeight;

        if (totalPixels > maxExactPixels) {
          decoded.close?.();
          setState("error");
          setMessage(
            "This image is too large for exact browser-local alpha removal. Choose an image up to 24 megapixels."
          );
          return;
        }

        const pixels = readExactImagePixels(decoded);
        decoded.close?.();
        const originalPreviewUrl = URL.createObjectURL(file);
        const source: SourceImage = {
          accessConsumed: false,
          buffer,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          height: imageHeight,
          originalPreviewUrl,
          pixels: new Uint8ClampedArray(pixels),
          width: imageWidth,
        };
        sourceRef.current = source;

        await buildResultForSource(source, {
          consumeAccess: true,
          jpegQualityValue: jpegQuality,
          matteColorValue: matteColor,
          outputFormatValue: outputFormat,
        });
      } catch (error) {
        console.error(error);
        resetSource();
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be flattened in the browser."
        );
      }
    },
    [
      buildResultForSource,
      jpegQuality,
      matteColor,
      outputFormat,
      resetResult,
      resetSource,
      setPaymentNotice,
    ]
  );

  const rebuildCurrentResult = useCallback(
    async (next: {
      jpegQualityValue?: number;
      matteColorValue?: string;
      outputFormatValue?: RemoveAlphaOutputFormat;
    }) => {
      const source = sourceRef.current;
      if (!source || state !== "ready") return;

      setState("reading");
      setMessage(null);

      try {
        await buildResultForSource(source, {
          consumeAccess: false,
          jpegQualityValue: next.jpegQualityValue ?? jpegQuality,
          matteColorValue: next.matteColorValue ?? matteColor,
          outputFormatValue: next.outputFormatValue ?? outputFormat,
        });
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "The opaque output could not be rebuilt."
        );
      }
    },
    [buildResultForSource, jpegQuality, matteColor, outputFormat, state]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void processFile(file);
  };

  const copyText = useMemo(() => {
    if (!result) return "";
    return buildCopyText(result);
  }, [result]);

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

  const updateMatteColor = (nextColor: string) => {
    setMatteColor(nextColor);
    void rebuildCurrentResult({ matteColorValue: nextColor });
  };

  const updateOutputFormat = (nextFormat: RemoveAlphaOutputFormat) => {
    setOutputFormat(nextFormat);
    void rebuildCurrentResult({ outputFormatValue: nextFormat });
  };

  const updateJpegQuality = (nextQuality: number) => {
    setJpegQuality(nextQuality);
    void rebuildCurrentResult({ jpegQualityValue: nextQuality });
  };

  return (
    <>
      <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(340px,1.1fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select an image to remove its alpha channel"
              className="min-h-72 rounded-lg p-5"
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
                    Drop an image here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PNG, WebP, AVIF, GIF, JPG, JPEG, or BMP up to 50 MB.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    onClick={() => inputRef.current?.click()}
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

            <OutputControls
              jpegQuality={jpegQuality}
              matteColor={matteColor}
              outputFormat={outputFormat}
              onJpegQualityChange={updateJpegQuality}
              onMatteColorChange={updateMatteColor}
              onOutputFormatChange={updateOutputFormat}
            />

            <SupportedFileTypes />

            {paymentNotice ? (
              <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
                {paymentNotice.text}
              </StatusNote>
            ) : null}

            {message && state !== "ready" && state !== "info" ? (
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
                title="Could not remove alpha"
                text={message || "Try another supported image file."}
              />
            ) : null}
            {state === "locked" ? (
              <ResultShell
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to export this result."}
              />
            ) : null}
            {(state === "ready" || state === "info") && result ? (
              <ResultView
                copied={copied}
                result={result}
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

function OutputControls({
  jpegQuality,
  matteColor,
  onJpegQualityChange,
  onMatteColorChange,
  onOutputFormatChange,
  outputFormat,
}: {
  jpegQuality: number;
  matteColor: string;
  onJpegQualityChange: (value: number) => void;
  onMatteColorChange: (value: string) => void;
  onOutputFormatChange: (value: RemoveAlphaOutputFormat) => void;
  outputFormat: RemoveAlphaOutputFormat;
}) {
  return (
    <section className="rounded-lg border bg-background p-4">
      <div className="flex items-center gap-2">
        <PaintBucket className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Opaque output settings</h2>
      </div>
      <div className="mt-4 grid gap-4">
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Matte color</span>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="color"
              value={matteColor}
              className="h-10 w-12 rounded border bg-background"
              onChange={(event) => onMatteColorChange(event.target.value)}
            />
            <input
              type="text"
              value={matteColor}
              className="h-10 w-32 rounded-md border bg-background px-3 font-mono text-sm"
              onChange={(event) => onMatteColorChange(event.target.value)}
            />
            {matteSwatches.map((swatch) => (
              <button
                key={swatch}
                type="button"
                className="h-8 w-8 rounded-full border shadow-sm"
                style={{ backgroundColor: swatch }}
                onClick={() => onMatteColorChange(swatch)}
                aria-label={`Use ${swatch} matte color`}
                title={swatch}
              />
            ))}
          </div>
        </label>
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Output format</span>
          <select
            value={outputFormat}
            className="h-10 rounded-md border bg-background px-3"
            onChange={(event) =>
              onOutputFormatChange(
                event.target.value as RemoveAlphaOutputFormat
              )
            }
          >
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPEG</option>
          </select>
        </label>
        {outputFormat === "image/jpeg" ? (
          <label className="grid gap-2 text-sm">
            <span className="font-medium">
              JPEG quality: {Math.round(jpegQuality * 100)}%
            </span>
            <input
              type="range"
              min="0.5"
              max="1"
              step="0.01"
              value={jpegQuality}
              onChange={(event) =>
                onJpegQualityChange(Number(event.target.value))
              }
            />
          </label>
        ) : null}
      </div>
    </section>
  );
}

function ResultView({
  copied,
  onCopyAll,
  result,
}: {
  copied: boolean;
  onCopyAll: () => void;
  result: RemoveAlphaToolResult;
}) {
  const hasUsefulAlpha = result.removeAlphaResult.flattened.hasUsefulAlpha;
  const transparentPixels =
    result.removeAlphaResult.analysis.fullyTransparentPixels +
    result.removeAlphaResult.analysis.semiTransparentPixels;
  const fullyTransparentPercent =
    (result.removeAlphaResult.analysis.fullyTransparentPixels /
      result.removeAlphaResult.analysis.totalPixels) *
    100;
  const keyStats = [
    {
      label: "Image size",
      value: `${result.width} x ${result.height} px`,
    },
    {
      label: "Alpha pixels",
      value: `${formatRemoveAlphaCount(
        transparentPixels
      )} (${formatRemoveAlphaPercent(
        result.removeAlphaResult.analysis.transparentPercent
      )})`,
    },
    {
      label: "Matte color",
      value: result.removeAlphaResult.flattened.matte.hex,
    },
    {
      label: "Output",
      value: hasUsefulAlpha
        ? `${formatRemoveAlphaOutputFormat(result.outputFormat)} ${
            result.outputSize ? formatBytes(result.outputSize) : ""
          }`.trim()
        : "No export needed",
    },
  ];

  return (
    <div className="space-y-5">
      <div
        className={
          hasUsefulAlpha
            ? "rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950"
            : "rounded-lg border bg-muted/25 p-4 text-foreground"
        }
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              {hasUsefulAlpha ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <Info className="h-5 w-5" />
              )}
              {hasUsefulAlpha ? "Opaque image ready" : "No alpha to remove"}
            </div>
            <p className="mt-2 text-sm">
              {hasUsefulAlpha
                ? `Transparent pixels were composited over ${result.removeAlphaResult.flattened.matte.hex} and the output alpha is fully opaque.`
                : "Every decoded pixel is already opaque, so this informational result did not consume a free tool use."}
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full remove alpha channel result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
        {hasUsefulAlpha && result.outputUrl && result.downloadName ? (
          <Button asChild className="mt-4">
            <a href={result.outputUrl} download={result.downloadName}>
              <Download className="mr-2 h-4 w-4" />
              Download opaque{" "}
              {formatRemoveAlphaOutputFormat(result.outputFormat)}
            </a>
          </Button>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <PreviewPanel
          caption="Original image over checkerboard"
          imageAlt={`Preview of ${result.fileName} before alpha removal`}
          imageUrl={result.originalPreviewUrl}
          useCheckerboard
        />
        {result.outputUrl ? (
          <PreviewPanel
            caption={`Opaque result over ${result.removeAlphaResult.flattened.matte.hex}`}
            imageAlt={`Opaque output preview for ${result.fileName}`}
            imageUrl={result.outputUrl}
          />
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-5 text-center">
            <Info className="h-5 w-5 text-muted-foreground" />
            <p className="mt-2 font-medium">Output not needed</p>
            <p className="mt-1 text-sm text-muted-foreground">
              The source image is already fully opaque.
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {keyStats.map((stat) => (
          <Metric key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Alpha removal details</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="File" value={result.fileName} />
          <DetailRow label="File type" value={result.fileType} />
          <DetailRow label="File size" value={formatBytes(result.fileSize)} />
          <DetailRow
            label="Alpha channel"
            value={formatAlphaChannel(result.removeAlphaResult.containerInfo)}
          />
          <DetailRow
            label="Fully transparent"
            value={`${formatRemoveAlphaCount(
              result.removeAlphaResult.analysis.fullyTransparentPixels
            )} (${formatRemoveAlphaPercent(fullyTransparentPercent)})`}
          />
          <DetailRow
            label="Semi-transparent"
            value={`${formatRemoveAlphaCount(
              result.removeAlphaResult.analysis.semiTransparentPixels
            )} (${formatRemoveAlphaPercent(
              result.removeAlphaResult.analysis.semiTransparentPercent
            )})`}
          />
          <DetailRow
            label="Opaque source pixels"
            value={`${formatRemoveAlphaCount(
              result.removeAlphaResult.analysis.opaquePixels
            )} (${formatRemoveAlphaPercent(
              result.removeAlphaResult.analysis.opaquePercent
            )})`}
          />
          <DetailRow
            label="Output alpha"
            value={
              hasUsefulAlpha
                ? "Every exported pixel is fully opaque."
                : "Source was already fully opaque."
            }
          />
          <DetailRow
            label="Output file"
            value={result.downloadName || "Not generated."}
          />
        </dl>
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Container evidence</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          {result.removeAlphaResult.containerInfo.evidence.map((item) => (
            <DetailRow
              key={`${item.label}-${item.value}`}
              label={item.label}
              value={item.value}
            />
          ))}
        </dl>
        {result.removeAlphaResult.containerInfo.notes.length > 0 ? (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {result.removeAlphaResult.containerInfo.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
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
        The tool decodes local image pixels in the browser, checks the alpha
        bytes, and flattens real transparency over the selected matte color.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {removeAlphaSupportedFileTypes.map((fileType) => (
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
      title="Opaque image preview appears here"
      text="Upload a transparent image to flatten it over a matte color, compare before and after, and download an opaque PNG or JPEG."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Removing alpha"
      text="Decoding the image, counting alpha pixels, and compositing transparent areas over the matte color."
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

async function decodeImageFile(file: File): Promise<DecodedImage> {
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

function readExactImagePixels(image: DecodedImage) {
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

async function createOpaqueImageBlob(input: {
  format: RemoveAlphaOutputFormat;
  height: number;
  jpegQuality: number;
  pixels: Uint8ClampedArray;
  width: number;
}) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas export is not available in this browser.");
  }

  canvas.width = input.width;
  canvas.height = input.height;
  const imageData = ctx.createImageData(input.width, input.height);
  imageData.data.set(input.pixels);
  ctx.putImageData(imageData, 0, 0);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Opaque image export failed in this browser."));
        }
      },
      input.format,
      input.format === "image/jpeg" ? input.jpegQuality : undefined
    );
  });
}

function buildCopyText(result: RemoveAlphaToolResult) {
  const analysis = result.removeAlphaResult.analysis;
  const fullyTransparentPercent =
    (analysis.fullyTransparentPixels / analysis.totalPixels) * 100;
  const transparentPixels =
    analysis.fullyTransparentPixels + analysis.semiTransparentPixels;

  return [
    `File: ${result.fileName}`,
    `File type: ${result.fileType}`,
    `File size: ${formatBytes(result.fileSize)}`,
    `Image size: ${result.width} x ${result.height} px`,
    `Alpha channel: ${formatAlphaChannel(
      result.removeAlphaResult.containerInfo
    )}`,
    `Matte color: ${result.removeAlphaResult.flattened.matte.hex}`,
    `Output format: ${formatRemoveAlphaOutputFormat(result.outputFormat)}`,
    `Output file: ${result.downloadName || "Not generated"}`,
    `Output size: ${
      result.outputSize ? formatBytes(result.outputSize) : "Not generated"
    }`,
    `Useful alpha removed: ${
      result.removeAlphaResult.flattened.hasUsefulAlpha ? "Yes" : "No"
    }`,
    `Summary: ${analysis.transparencySummary}`,
    `Alpha pixels: ${formatRemoveAlphaCount(
      transparentPixels
    )} (${formatRemoveAlphaPercent(analysis.transparentPercent)})`,
    `Fully transparent pixels: ${formatRemoveAlphaCount(
      analysis.fullyTransparentPixels
    )} (${formatRemoveAlphaPercent(fullyTransparentPercent)})`,
    `Semi-transparent pixels: ${formatRemoveAlphaCount(
      analysis.semiTransparentPixels
    )} (${formatRemoveAlphaPercent(analysis.semiTransparentPercent)})`,
    `Opaque source pixels: ${formatRemoveAlphaCount(
      analysis.opaquePixels
    )} (${formatRemoveAlphaPercent(analysis.opaquePercent)})`,
  ].join("\n");
}

function formatAlphaChannel(containerInfo: ImageTransparencyContainerInfo) {
  if (containerInfo.hasAlphaChannel === true) return "Alpha evidence found";
  if (containerInfo.hasAlphaChannel === false) return "No alpha evidence found";
  return "Inferred from decoded pixels";
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) return `${kilobytes.toFixed(1)} KB`;
  return `${(kilobytes / 1024).toFixed(1)} MB`;
}
